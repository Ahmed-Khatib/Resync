"""AI features with the model call replaced by fakes (no network, no API key needed)."""

from __future__ import annotations

from decimal import Decimal
import io
import json
from urllib.error import HTTPError

import pytest
from fastapi.testclient import TestClient
from pypdf import PdfReader
import io

import resync.ai.client as ai_client
import resync.ai.extract as ai_extract
import resync.ai.review as ai_review
from resync.ai.client import AIError, call_structured
from resync.ai.extract import ExtractedChunk, ExtractedItem, extract_with_ai, split_pdf, to_document
from resync.ai.review import ReviewOut, RowNote, filter_review, strip_section_numbers
from resync.api import app
from resync.compare import compare_documents, read_document
from resync.extraction import ExtractionError
from resync.report_pdf import build_report_pdf

from .conftest import make_image_only_pdf, make_pdf


def ex(page=1, desc="Drywall 1/2in", qty="100", unit="SF", price="2.00", total="200.00", room=None, **kw):
    base = dict(page=page, line_number=None, code=None, description=desc, quantity=qty, unit=unit,
                unit_price=price, tax=None, overhead_profit=None, total=total, room=room,
                source_text=f"{desc} {qty} {unit} {price} {total}", uncertain=False, uncertainty_note=None)
    base.update(kw)
    return ExtractedItem(**base)


def chunk(items, stated=None, is_estimate=True):
    return ExtractedChunk(is_repair_estimate=is_estimate, items=items, stated_line_item_total=stated)


@pytest.fixture
def ai_on(monkeypatch):
    monkeypatch.delenv("RESYNC_AI_DISABLED", raising=False)
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-not-real")
    monkeypatch.delenv("RESYNC_AI_MODEL", raising=False)
    monkeypatch.delenv("RESYNC_AI_FALLBACK_MODELS", raising=False)
    ai_extract._cache.clear()


# --- conversion and code-side checks ------------------------------------------

def test_to_document_offsets_pages_and_carries_rooms():
    doc = to_document(
        [(7, chunk([ex(page=2, desc="Paint walls")])),
         (1, chunk([ex(page=1, room="Kitchen"), ex(page=3, desc="Baseboard", qty="20", unit="LF", price="3.00",
                                                  total="60.00")]))],
        "contractor", page_count=8,
    )
    assert doc.method == "ai"
    assert [i.id for i in doc.items] == ["C1", "C2", "C3"]
    assert [i.page for i in doc.items] == [1, 3, 8]
    assert [i.room for i in doc.items] == ["Kitchen", "Kitchen", "Kitchen"]
    assert doc.items_total == Decimal("460.00")
    assert any("read by AI" in w for w in doc.warnings)


def test_missing_values_stay_missing_not_zero():
    doc = to_document([(1, chunk([ex(price=None, total="150.00")]))], "adjuster", 1)
    item = doc.items[0]
    assert item.unit_price is None and item.total == Decimal("150.00")
    assert "Unit price not listed on the estimate." in item.notes


def test_arithmetic_is_rechecked_in_code_including_tax_and_op():
    ok = ex(qty="10", price="5.00", tax="2.50", overhead_profit="10.00", total="62.50")
    bad = ex(desc="Insulation", qty="10", price="5.00", total="70.00")
    doc = to_document([(1, chunk([ok, bad]))], "contractor", 1)
    assert not any("does not equal" in n for n in doc.items[0].notes)
    assert any("includes tax $2.50 and O&P $10.00" in n for n in doc.items[0].notes)
    assert any("does not equal quantity x unit price ($50.00)" in n for n in doc.items[1].notes)


def test_stated_total_cross_check_and_uncertain_lines():
    doc = to_document(
        [(1, chunk([ex(uncertain=True, uncertainty_note="smudged quantity")], stated="999.00"))], "contractor", 1)
    assert any("differs from the sum of the lines read" in w for w in doc.warnings)
    assert any("hard to read: smudged quantity" in n for n in doc.items[0].notes)
    assert any("1 line(s) were hard to read" in w for w in doc.warnings)


def test_garbage_numbers_are_not_trusted():
    doc = to_document([(1, chunk([ex(qty="about ten", total="200.00")]))], "contractor", 1)
    assert doc.items[0].quantity is None
    assert any("unreadable quantity" in n for n in doc.items[0].notes)


def test_non_priced_rows_are_dropped():
    doc = to_document([(1, chunk([ex(desc="KITCHEN", qty=None, unit=None, price=None, total=None), ex()]))],
                      "contractor", 1)
    assert len(doc.items) == 1


# --- PDF chunking and the extraction call -------------------------------------

def test_split_pdf_chunks_of_six_pages():
    pdf = make_pdf([[f"page {i}"] for i in range(14)])
    chunks, n = split_pdf(pdf, "Contractor Estimate")
    assert n == 14
    assert [first for first, _ in chunks] == [1, 7, 13]
    assert [len(PdfReader(io.BytesIO(b)).pages) for _, b in chunks] == [6, 6, 2]


def test_extract_with_ai_sends_each_chunk_and_caches(ai_on, monkeypatch):
    calls = []

    def fake(*, system, content, schema, max_tokens=32000):
        calls.append(content)
        assert content[0]["type"] == "document" and content[0]["mime_type"] == "application/pdf"
        assert "Never calculate" in system
        return chunk([ex(page=1)], stated="200.00" if len(calls) == 1 else None)

    monkeypatch.setattr(ai_extract, "call_structured", fake)
    pdf = make_pdf([[f"page {i}"] for i in range(8)])
    doc = extract_with_ai(pdf, "contractor")
    assert len(calls) == 2
    assert [i.page for i in doc.items] == [1, 7]
    again = extract_with_ai(pdf, "contractor")
    assert len(calls) == 2  # served from cache
    assert len(again.items) == 2


def test_extract_with_ai_no_items_is_an_error(ai_on, monkeypatch):
    monkeypatch.setattr(ai_extract, "call_structured", lambda **_: chunk([], is_estimate=False))
    with pytest.raises(ExtractionError) as e:
        extract_with_ai(make_image_only_pdf(), "adjuster")
    assert e.value.code == "no_line_items"


# --- reading-mode routing --------------------------------------------------------

def test_auto_uses_standard_parser_when_totals_reconcile(ai_on, monkeypatch, sample_bytes):
    monkeypatch.setattr(ai_extract, "call_structured", lambda **_: pytest.fail("AI should not be called"))
    doc = read_document(sample_bytes[0], "contractor", "auto")
    assert doc.method == "standard"


def test_auto_reads_scans_with_ai(ai_on, monkeypatch):
    monkeypatch.setattr(ai_extract, "call_structured", lambda **_: chunk([ex()], stated="200.00"))
    doc = read_document(make_image_only_pdf(), "contractor", "auto")
    assert doc.method == "ai" and doc.items_total == Decimal("200.00")


def test_auto_without_ai_explains_scan_limit():
    with pytest.raises(ExtractionError) as e:
        read_document(make_image_only_pdf(), "contractor", "auto")
    assert e.value.code == "no_text" and "not configured" in e.value.message


def test_auto_falls_back_to_standard_when_ai_fails(ai_on, monkeypatch):
    def boom(**_):
        raise AIError("ai_unavailable", "The AI service returned an error.")

    monkeypatch.setattr(ai_extract, "call_structured", boom)
    pdf = make_pdf([["Drywall 100.00 SF 2.00 200.00", "Line Item Total 500.00"]])  # does not reconcile
    doc = read_document(pdf, "contractor", "auto")
    assert doc.method == "standard"
    assert any("AI reading was tried" in w for w in doc.warnings)


def test_ai_mode_without_key_raises_not_configured():
    with pytest.raises(AIError) as e:
        read_document(make_image_only_pdf(), "contractor", "ai")
    assert e.value.code == "ai_not_configured"


def test_full_comparison_from_ai_readings(ai_on, monkeypatch):
    def fake(*, system, content, schema, max_tokens=32000):
        if "contractor" in content[1]["text"]:
            return chunk([ex(), ex(desc="Paint walls", qty="100", price="1.00", total="100.00")], stated="300.00")
        return chunk([ex(price="1.50", total="150.00")], stated="150.00")

    monkeypatch.setattr(ai_extract, "call_structured", fake)
    pdf_c = make_image_only_pdf()
    pdf_a = make_image_only_pdf() + b"\n%adjuster"  # different bytes -> separate cache entry
    result = compare_documents(pdf_c, pdf_a, "ai")
    assert result.summary["net_difference"] == "150.00"
    assert result.contractor.method == result.adjuster.method == "ai"


# --- AI review guardrails ----------------------------------------------------------

@pytest.mark.parametrize("text", [
    "IRC R905.2.8.5 requires drip edge.",
    "Per Section 314.3 smoke alarms are needed.",
    "See § 1507.2 for underlayment.",
    "The 2021 IRC R302 may apply.",
    "NEC 210.8(A) may require GFCI.",
])
def test_section_numbers_are_removed(text):
    cleaned, n = strip_section_numbers(text)
    assert n >= 1
    assert not any(ch.isdigit() for ch in cleaned), cleaned


def test_filter_review_drops_unknown_rows_and_payment_claims():
    out = ReviewOut(summary="Check drip edge per IRC R905.2.8.5.", notes=[
        RowNote(row_id="R1", kind="code_consideration", text="Drip edge may be required locally.", verify_with=""),
        RowNote(row_id="R99", kind="documentation", text="Take photos.", verify_with="photos"),
        RowNote(row_id="R2", kind="scope_check", text="The insurer must pay for this line.", verify_with="adjuster"),
        RowNote(row_id="R2", kind="code_consideration", text="The code mandates replacement.", verify_with="estimate"),
    ])
    review = filter_review(out, {"R1", "R2"}, "Riverside, CA")
    assert [n["row_id"] for n in review["notes"]] == ["R1"]
    assert review["notes"][0]["verify_with"] == "local building department"
    assert review["notes_dropped"] == 3
    assert "R905" not in review["summary"] and review["section_references_removed"] == 1
    assert "verify" in review["disclaimer"].lower()


def test_review_sends_only_line_data_and_location(ai_on, monkeypatch, sample_result):
    seen = {}

    def fake(*, system, content, schema, max_tokens=32000, required_tool, on_model):
        seen["text"] = content[0]["text"]
        tool, inspect = required_tool
        assert tool["name"] == "inspect_comparison"
        seen["inspection"] = inspect()
        return ReviewOut(summary="Verify roofing items.", notes=[])

    monkeypatch.setattr(ai_review, "call_structured", fake)
    ai_review.review_rows(sample_result.rows, "  Riverside,\n CA ")
    assert '"property_location": "Riverside, CA"' in seen["text"]
    assert "SYNTHETIC" not in seen["text"]  # document headers/claim fields are not sent
    inspected = seen["inspection"]
    assert inspected["code_applicability"] == "not verified"
    assert all(row["category"] != "no_difference" for row in inspected["rows"])
    assert any(row["contractor_line"] and row["contractor_line"]["normalized_description"] for row in inspected["rows"])
    assert "raw_text" not in str(inspected)


# --- client error handling -----------------------------------------------------------

def _model_response(text='{"summary": "ok", "notes": []}', status="completed"):
    return {"status": status, "steps": [{"type": "model_output", "content": [{"type": "text", "text": text}]}]}


def _fake_http(monkeypatch, responses):
    responses = iter(responses)
    captured = []

    def send(request, *, timeout):
        captured.append((request, json.loads(request.data)))
        response = next(responses)
        if isinstance(response, Exception):
            raise response
        return io.BytesIO(json.dumps(response).encode())

    monkeypatch.setattr(ai_client, "urlopen", send)
    return captured


def test_call_structured_parses_and_uses_configured_model(ai_on, monkeypatch):
    captured = _fake_http(monkeypatch, [_model_response()])
    monkeypatch.setenv("RESYNC_AI_MODEL", "gemini-test-model")
    out = call_structured(system="s", content=[{"type": "document", "mime_type": "application/pdf", "data": "UERG"}], schema=ReviewOut)
    assert out.summary == "ok"
    request, payload = captured[0]
    assert request.full_url == ai_client.INTERACTIONS_URL
    assert request.get_header("X-goog-api-key") == "test-key-not-real"
    assert payload["model"] == "gemini-test-model"
    assert payload["store"] is False
    assert payload["input"][0]["content"][0]["mime_type"] == "application/pdf"
    assert payload["response_format"]["schema"]["title"] == "ReviewOut"


def test_review_tool_result_is_required_and_passed_to_the_model(ai_on, monkeypatch):
    proof = {"type": "thought", "signature": "signed-reasoning"}
    call = {"type": "function_call", "id": "tool_1", "name": "inspect_comparison", "arguments": {}}
    first = {"status": "requires_action", "steps": [proof, call]}
    captured = _fake_http(monkeypatch, [first, _model_response()])
    out = call_structured(system="s", content=[], schema=ReviewOut,
                          required_tool=(ai_review.INSPECTION_TOOL, lambda: {"code_applicability": "not verified"}))
    assert out.summary == "ok"
    before, after = [payload for _, payload in captured]
    assert before["generation_config"]["tool_choice"] == "any"
    assert after["generation_config"]["tool_choice"] == "none"
    assert after["store"] is False
    assert after["input"][1:3] == [proof, call]
    assert after["input"][-1]["call_id"] == "tool_1"
    assert "not verified" in after["input"][-1]["result"][0]["text"]


def test_review_rejects_model_output_that_skips_the_tool(ai_on, monkeypatch):
    _fake_http(monkeypatch, [_model_response()])
    with pytest.raises(AIError) as exc:
        call_structured(system="s", content=[], schema=ReviewOut,
                        required_tool=(ai_review.INSPECTION_TOOL, lambda: pytest.fail("Tool was not requested")))
    assert exc.value.code == "ai_tool_required"


@pytest.mark.parametrize("status,text,code", [
    ("failed", "", "ai_incomplete"),
    ("incomplete", '{"summary": "o', "ai_too_long"),
    ("completed", "not json", "ai_bad_output"),
])
def test_call_structured_errors(ai_on, monkeypatch, status, text, code):
    _fake_http(monkeypatch, [_model_response(text, status)])
    with pytest.raises(AIError) as e:
        call_structured(system="s", content=[], schema=ReviewOut)
    assert e.value.code == code


def test_provider_rate_limit_hides_response_contents(ai_on, monkeypatch):
    def send(request, *, timeout):
        raise HTTPError(request.full_url, 429, "private data", {}, None)

    monkeypatch.setattr(ai_client, "urlopen", send)
    with pytest.raises(AIError) as exc:
        call_structured(system="s", content=[], schema=ReviewOut)
    assert exc.value.code == "ai_rate_limited"
    assert "private data" not in str(exc.value)


def test_model_fallback_returns_only_a_successful_response(ai_on, monkeypatch):
    errors = [HTTPError(ai_client.INTERACTIONS_URL, status, "", {}, None) for status in (429, 503)]
    captured = _fake_http(monkeypatch, [*errors, _model_response()])
    chosen = []
    result = call_structured(system="s", content=[], schema=ReviewOut, on_model=chosen.append)
    assert result.summary == "ok"
    assert [payload["model"] for _, payload in captured] == ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-4-neon"]
    assert chosen == ["gemini-4-neon"]


def test_model_fallback_restarts_required_tool_handshake(ai_on, monkeypatch):
    def tool_request(call_id):
        return {"status": "requires_action", "steps": [
            {"type": "function_call", "id": call_id, "name": "inspect_comparison", "arguments": {}}
        ]}

    failure = HTTPError(ai_client.INTERACTIONS_URL, 503, "", {}, None)
    captured = _fake_http(monkeypatch, [tool_request("first"), failure, tool_request("second"), _model_response()])
    result = call_structured(system="s", content=[], schema=ReviewOut,
                             required_tool=(ai_review.INSPECTION_TOOL, lambda: {"status": "unverified"}))
    assert result.summary == "ok"
    payloads = [payload for _, payload in captured]
    assert len(payloads[2]["input"]) == 1
    assert payloads[2]["generation_config"]["tool_choice"] == "any"
    assert payloads[3]["input"][-1]["call_id"] == "second"


def test_model_fallback_does_not_retry_shared_auth_error(ai_on, monkeypatch):
    failure = HTTPError(ai_client.INTERACTIONS_URL, 401, "", {}, None)
    captured = _fake_http(monkeypatch, [failure])
    with pytest.raises(AIError) as exc:
        call_structured(system="s", content=[], schema=ReviewOut)
    assert exc.value.code == "ai_auth"
    assert len(captured) == 1


def test_model_candidates_use_configured_order_and_ignore_duplicates(ai_on, monkeypatch):
    monkeypatch.setenv("RESYNC_AI_MODEL", "primary")
    monkeypatch.setenv("RESYNC_AI_FALLBACK_MODELS", " primary, ,second,second,third,fourth ")
    assert ai_client.model_candidates() == ("primary", "second", "third")
    monkeypatch.setenv("RESYNC_AI_FALLBACK_MODELS", "")
    assert ai_client.model_candidates() == ("primary",)


# --- API -----------------------------------------------------------------------------

@pytest.fixture
def api():
    return TestClient(app)


def _files(c: bytes, a: bytes):
    return {"contractor_pdf": ("c.pdf", c, "application/pdf"), "adjuster_pdf": ("a.pdf", a, "application/pdf")}


def test_health_reports_ai_status(api, monkeypatch):
    assert api.get("/api/health").json()["ai_available"] is False
    monkeypatch.delenv("RESYNC_AI_DISABLED")
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-not-real")
    body = api.get("/api/health").json()
    assert body["ai_available"] is True and body["ai_model"] == "gemini-4-hydrogen"
    assert "test-key" not in str(body)


def test_api_ai_mode_without_key_is_503(api, sample_bytes):
    r = api.post("/api/compare", files=_files(*sample_bytes), data={"mode": "ai"})
    assert r.status_code == 503
    assert r.json()["detail"]["code"] == "ai_not_configured"


def test_api_rejects_unknown_mode(api, sample_bytes):
    r = api.post("/api/compare", files=_files(*sample_bytes), data={"mode": "magic"})
    assert r.status_code == 422 and r.json()["detail"]["code"] == "invalid_mode"


def test_api_ai_review_is_stored_and_in_report(api, ai_on, monkeypatch, sample_bytes):
    comp = api.post("/api/compare", files=_files(*sample_bytes)).json()
    row_id = next(r["id"] for r in comp["rows"] if r["category"] == "contractor_higher")

    monkeypatch.setattr(ai_review, "call_structured", lambda **_: ReviewOut(summary="Verify the roof lines.", notes=[
        RowNote(row_id=row_id, kind="code_consideration", text="Drip edge may be required (IRC R905.2.8.5).",
                verify_with="local building department")]))
    r = api.post(f"/api/comparisons/{comp['comparison_id']}/ai-review", json={"location": "Riverside, CA"})
    assert r.status_code == 200, r.text
    review = r.json()
    assert review["notes"][0]["row_id"] == row_id and "R905" not in review["notes"][0]["text"]
    stored = api.get(f"/api/comparisons/{comp['comparison_id']}").json()
    assert stored["ai_review"]["summary"] == "Verify the roof lines."
    pdf = api.get(f"/api/comparisons/{comp['comparison_id']}/report.pdf")
    assert pdf.status_code == 200 and pdf.content.startswith(b"%PDF")


def test_report_pdf_renders_ai_notes(sample_result):
    from dataclasses import replace

    row = next(r for r in sample_result.rows if r.category == "contractor_higher")
    result = replace(sample_result, ai_review={
        "location": "Riverside, CA", "summary": "s", "disclaimer": "verify", "notes": [
            {"row_id": row.id, "kind": "documentation", "text": "Photos <help>.", "verify_with": "records"}]})
    text = "".join(p.extract_text() for p in PdfReader(io.BytesIO(build_report_pdf(result))).pages)
    assert "AI considerations to verify for Riverside, CA" in text
    assert "AI suggestion (verify)" in text and "Photos <help>." in text


def test_env_file_loader_does_not_override(tmp_path, monkeypatch):
    from resync.envfile import load_env_file

    f = tmp_path / ".env"
    f.write_text('# comment\nRESYNC_TEST_A="one"\nexport RESYNC_TEST_B=two\nRESYNC_TEST_C=file\n', encoding="utf-8")
    monkeypatch.setenv("RESYNC_TEST_C", "shell")
    for k in ("RESYNC_TEST_A", "RESYNC_TEST_B"):
        monkeypatch.delenv(k, raising=False)
    assert sorted(load_env_file(f)) == ["RESYNC_TEST_A", "RESYNC_TEST_B"]
    import os
    assert os.environ["RESYNC_TEST_A"] == "one" and os.environ["RESYNC_TEST_C"] == "shell"
    monkeypatch.delenv("RESYNC_TEST_A")
    monkeypatch.delenv("RESYNC_TEST_B")
