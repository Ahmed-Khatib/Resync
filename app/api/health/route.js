import { aiConfigured } from "../gemini";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok", ai_available: aiConfigured() });
}
