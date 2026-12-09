const endpoint = "https://generativelanguage.googleapis.com/v1beta/interactions";
const transient = new Set([403, 404, 408, 429, 500, 502, 503, 504]);

export class RequestError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function failure(error) {
  const { status = 500, code = "internal_error" } = error instanceof RequestError ? error : {};
  console.warn("Resync request failed", { status, code });
  return Response.json({ detail: { code, message: error instanceof RequestError ? error.message : "Resync could not complete this request." } }, { status });
}

export const aiConfigured = () => Boolean(process.env.GEMINI_API_KEY?.trim());

export function invalidOutput() {
  return new RequestError(502, "ai_bad_output", "The AI returned an unreadable result. Please try again.");
}

export async function askGemini(input, schema, operation, signal, validate) {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new RequestError(503, "ai_not_configured", "AI reading is unavailable. Please try again later.");

  const fallback = process.env.RESYNC_AI_FALLBACK_MODELS ?? "gemini-3.8-flash,gemini-4-neon";
  const models = [...new Set([process.env.RESYNC_AI_MODEL?.trim() || "gemini-4-hydrogen", ...fallback.split(",").map((name) => name.trim()).filter(Boolean)])].slice(0, 3);
  let rateLimited = false;
  for (const model of models) {
    const started = Date.now();
    console.info("Gemini attempt started", { operation, model });
    let response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        signal: AbortSignal.any([signal, AbortSignal.timeout(35_000)]),
        body: JSON.stringify({ model, input, store: false, response_format: { type: "text", mime_type: "application/json", schema } }),
      });
    } catch (error) {
      if (signal.aborted) throw error;
      console.warn("Gemini request unavailable", { operation, model, elapsed_ms: Date.now() - started });
      continue;
    }
    console.info("Gemini response received", { operation, model, status: response.status, elapsed_ms: Date.now() - started });
    if (!response.ok) {
      await response.body?.cancel();
      if (response.status === 429) rateLimited = true;
      if (transient.has(response.status)) continue;
      throw new RequestError(502, "ai_unavailable", "AI processing is temporarily unavailable.");
    }
    try {
      const result = await response.json();
      if (result.status === "incomplete") throw new RequestError(422, "ai_too_long", "AI could not finish this request. Try a shorter estimate.");
      if (result.status !== "completed") throw invalidOutput();
      const output = result.steps.filter((step) => step.type === "model_output")
        .flatMap((step) => step.content).filter((block) => block?.type === "text").map((block) => block.text).join("");
      const validated = validate(JSON.parse(output));
      console.info("Gemini response validated", { operation, model });
      return validated;
    } catch (error) {
      if (error instanceof RequestError) throw error;
      throw invalidOutput();
    }
  }
  if (rateLimited) throw new RequestError(429, "ai_rate_limited", "AI processing has reached its usage limit. Please try again later.");
  throw new RequestError(503, "ai_unavailable", "AI processing is temporarily unavailable.");
}
