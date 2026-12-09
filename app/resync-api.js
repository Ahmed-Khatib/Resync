const api = "/api";

async function request(path, options) {
  let response;
  try {
    response = await fetch(api + path, { ...options, cache: "no-store" });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Could not reach the Resync backend. Please try again.");
  }
  if (response.ok) return response;
  const body = await response.json().catch(() => null);
  const code = body?.detail?.code;
  if (code === "ai_rate_limited") throw new Error("AI processing has reached its usage limit. Please try again later.");
  if (code === "ai_too_long") throw new Error("AI could not finish this request. Try a shorter estimate.");
  if (typeof code === "string" && code.startsWith("ai_")) throw new Error("AI processing is temporarily unavailable. Please try again.");
  if (typeof body?.detail?.message === "string") throw new Error(body.detail.message);
  if (response.status >= 500) throw new Error("The Resync backend is unavailable. Please try again.");
  if (response.status === 413) throw new Error("The selected files are too large for this server.");
  throw new Error(Array.isArray(body?.detail) ? "Some required information is missing or invalid." : "Resync could not complete this request.");
}

function comparisonPath(id) {
  return `/comparisons/${encodeURIComponent(id)}`;
}

export function workflowPath(screen, id) {
  return id ? `/${screen}?id=${encodeURIComponent(id)}` : `/${screen}`;
}

export async function getHealth(signal) {
  return (await request("/health", { signal })).json();
}

export async function getSampleEstimate(source, signal) {
  const response = await request(`/samples/${source}`, { signal });
  return new File([await response.blob()], `sample_${source}_estimate.pdf`, { type: "application/pdf" });
}

export async function runComparison(contractor, adjuster, signal) {
  const form = new FormData();
  form.set("contractor_pdf", contractor);
  form.set("adjuster_pdf", adjuster);
  form.set("mode", "ai");
  return (await request("/compare", { method: "POST", body: form, signal })).json();
}

export async function getComparison(id, signal) {
  return (await request(comparisonPath(id), { signal })).json();
}

async function post(path, data) {
  return request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function runAIReview(id, location) {
  return (await post(comparisonPath(id) + "/ai-review", { location })).json();
}

export async function generateSupplement(id, payload) {
  return (await post(comparisonPath(id) + "/supplement", payload)).json();
}

async function saveDownload(response, filename) {
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadComparison(id) {
  await saveDownload(await request(comparisonPath(id) + "/report.pdf"), "resync-comparison-report.pdf");
}

export async function downloadSupplement(id, format, payload) {
  await saveDownload(await post(comparisonPath(id) + `/supplement.${format}`, payload), `resync-supplement-draft.${format}`);
}
