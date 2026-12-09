"""Gemini Interactions API client for PDF reading and tool-backed review."""

from __future__ import annotations

import json
import logging
import os
import time
from typing import Callable, TypeVar
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from pydantic import BaseModel, ValidationError

log = logging.getLogger("resync.ai")
DEFAULT_MODEL = "gemini-4-hydrogen"
DEFAULT_FALLBACK_MODELS = ("gemini-3.8-flash", "gemini-4-neon")
MAX_MODEL_ATTEMPTS = 3
MAX_REQUEST_SECONDS = 180
MAX_INTERACTION_SECONDS = 90
RETRYABLE_CODES = {"ai_model_unavailable", "ai_permission", "ai_rate_limited", "ai_unreachable", "ai_unavailable"}
INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
T = TypeVar("T", bound=BaseModel)


class AIError(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def model_name() -> str:
    return os.environ.get("RESYNC_AI_MODEL", "").strip() or DEFAULT_MODEL

def model_candidates() -> tuple[str, ...]:
    configured = os.environ.get("RESYNC_AI_FALLBACK_MODELS")
    alternatives = DEFAULT_FALLBACK_MODELS if configured is None else (
        name.strip() for name in configured.split(",") if name.strip()
    )
    return tuple(dict.fromkeys((model_name(), *alternatives)))[:MAX_MODEL_ATTEMPTS]



def ai_available() -> bool:
    return os.environ.get("RESYNC_AI_DISABLED") != "1" and bool(os.environ.get("GEMINI_API_KEY", "").strip())


def _interaction(key: str, payload: dict, deadline: float) -> dict:
    started = time.monotonic()
    remaining = deadline - started
    if remaining <= 0:
        raise AIError("ai_unreachable", "Could not reach Gemini in time. Please try again.")
    request = Request(
        INTERACTIONS_URL,
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "x-goog-api-key": key},
        method="POST",
    )
    try:
        with urlopen(request, timeout=min(MAX_INTERACTION_SECONDS, remaining)) as response:
            log.info("Gemini response received: model=%r elapsed_ms=%d",
                     payload["model"], (time.monotonic() - started) * 1000)
            result = json.load(response)
    except HTTPError as exc:
        log.warning("Gemini HTTP error: model=%r status=%d elapsed_ms=%d",
                    payload["model"], exc.code, (time.monotonic() - started) * 1000)
        if exc.code == 401:
            raise AIError("ai_auth", "Gemini rejected the request. Check GEMINI_API_KEY.") from None
        if exc.code == 403:
            raise AIError("ai_permission", "Gemini denied access. Check the backend project's key and model access.") from None
        if exc.code == 429:
            raise AIError("ai_rate_limited", "Gemini is rate limiting requests. Check your quota or try again later.") from None
        if exc.code == 404:
            raise AIError("ai_model_unavailable", "The configured Gemini model is unavailable. Check RESYNC_AI_MODEL.") from None
        if exc.code == 408:
            raise AIError("ai_unreachable", "Could not reach Gemini in time. Please try again.") from None
        if exc.code >= 500:
            raise AIError("ai_unavailable", "Gemini returned an error. Please try again.") from None
        raise AIError("ai_bad_request", "Gemini could not accept the document or request settings.") from None
    except (URLError, TimeoutError, OSError):
        raise AIError("ai_unreachable", "Could not reach Gemini in time. Please try again.") from None
    except ValueError:
        raise AIError("ai_bad_output", "Gemini returned an unreadable response.") from None
    if not isinstance(result, dict):
        raise AIError("ai_bad_output", "Gemini returned an unexpected response.")
    return result


def _steps(interaction: dict) -> list[dict]:
    status = interaction.get("status")
    if status == "incomplete":
        raise AIError("ai_too_long", "Gemini's response was incomplete. Try a shorter estimate.")
    if status in {"failed", "cancelled"}:
        raise AIError("ai_incomplete", "Gemini could not finish this request.")
    steps = interaction.get("steps")
    if not isinstance(steps, list) or any(not isinstance(step, dict) for step in steps):
        raise AIError("ai_bad_output", "Gemini returned an unexpected response.")
    return steps


def call_structured(
    *,
    system: str,
    content: list[dict],
    schema: type[T],
    max_tokens: int = 32000,
    required_tool: tuple[dict, Callable[[], dict]] | None = None,
    on_model: Callable[[str], None] | None = None,
) -> T:
    """Try compatible models on transient errors. Publish only validated results."""
    if not ai_available():
        raise AIError("ai_not_configured", "Gemini is not configured. Set GEMINI_API_KEY on the backend.")

    key = os.environ["GEMINI_API_KEY"].strip()
    deadline = time.monotonic() + MAX_REQUEST_SECONDS
    models = model_candidates()
    for index, model in enumerate(models):
        log.info("Gemini attempt started: model=%r schema=%s attempt=%d/%d",
                 model, schema.__name__, index + 1, len(models))
        try:
            parsed = _call_model(key, model, system, content, schema, max_tokens, required_tool, deadline)
        except AIError as exc:
            retry = exc.code in RETRYABLE_CODES and index + 1 < len(models) and time.monotonic() < deadline
            log.warning("Gemini attempt failed: model=%r code=%s retry=%s", model, exc.code, retry)
            if not retry:
                raise
            continue
        log.info("Gemini response validated: model=%r schema=%s", model, schema.__name__)
        if on_model:
            on_model(model)
        return parsed
    raise AssertionError("Model chain must contain a primary model")


def _call_model(
    key: str,
    model: str,
    system: str,
    content: list[dict],
    schema: type[T],
    max_tokens: int,
    required_tool: tuple[dict, Callable[[], dict]] | None,
    deadline: float,
) -> T:
    # Restart the entire interaction when changing models. Tool signatures belong to their original model.
    history = [{"type": "user_input", "content": content}]
    config = {"max_output_tokens": max_tokens}
    settings = {"model": model, "system_instruction": system, "store": False}
    tools = {}
    if required_tool:
        spec, execute = required_tool
        tools = {"tools": [spec]}
        first = _interaction(key, {
            **settings, **tools, "input": history,
            "generation_config": {"tool_choice": "any", "max_output_tokens": 4096},
        }, deadline)
        steps = _steps(first)
        calls = [step for step in steps if step.get("type") == "function_call"]
        if (
            first.get("status") != "requires_action" or len(calls) != 1
            or calls[0].get("name") != spec["name"] or calls[0].get("arguments") not in ({}, None)
            or not isinstance(calls[0].get("id"), str) or not calls[0]["id"]
        ):
            raise AIError("ai_tool_required", "Gemini skipped the required estimate checks. Please retry the review.")
        history = [
            *history, *steps,
            {"type": "function_result", "name": spec["name"], "call_id": calls[0]["id"],
             "result": [{"type": "text", "text": json.dumps(execute())}]},
        ]
        config["tool_choice"] = "none"

    result = _interaction(key, {
        **settings, **tools, "input": history, "generation_config": config,
        "response_format": {"type": "text", "mime_type": "application/json", "schema": schema.model_json_schema()},
    }, deadline)
    steps = _steps(result)
    if result.get("status") != "completed" or any(step.get("type") == "function_call" for step in steps):
        raise AIError("ai_bad_output", "Gemini did not finish the structured response.")
    text = "".join(
        block["text"]
        for step in steps if step.get("type") == "model_output"
        for block in step.get("content", []) or []
        if isinstance(block, dict) and block.get("type") == "text" and isinstance(block.get("text"), str)
    )
    try:
        return schema.model_validate_json(text)
    except ValidationError:
        log.warning("Gemini output failed schema validation")
        raise AIError("ai_bad_output", "Gemini returned data in an unexpected format. Please try again.") from None
