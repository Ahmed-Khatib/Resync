import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(_request, { params }) {
  const { source } = await params;
  const root = process.cwd();
  if (source === "contractor") {
    return new Response(await readFile(path.join(root, "backend/samples/sample_contractor_estimate.pdf")), { headers: { "Content-Type": "application/pdf" } });
  }
  if (source === "adjuster") {
    return new Response(await readFile(path.join(root, "backend/samples/sample_adjuster_estimate.pdf")), { headers: { "Content-Type": "application/pdf" } });
  }
  return new Response(null, { status: 404 });
}
