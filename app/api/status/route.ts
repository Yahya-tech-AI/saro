import { providerHost, readConfig } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = readConfig();

  return Response.json({
    configured: Boolean(cfg.apiKey),
    model: cfg.model,
    apiBase: cfg.apiBase,
    provider: providerHost(cfg.apiBase)
  });
}
