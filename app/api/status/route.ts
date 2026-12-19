import { configForRequest, configReady, providerHost } from "@/lib/config";
import { PROVIDERS, findProvider } from "@/lib/models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cfg = configForRequest(request);
  const provider = findProvider(cfg.provider);

  return Response.json({
    configured: configReady(cfg),
    provider: provider.label,
    providerId: provider.id,
    providerHost: providerHost(cfg.apiBase),
    keyless: !provider.needsKey,
    model: cfg.model,
    apiBase: cfg.apiBase,
    models: provider.models,
    providers: PROVIDERS.map((item) => ({
      id: item.id,
      label: item.label,
      apiBase: item.apiBase,
      models: item.models,
      needsKey: item.needsKey,
      note: item.note
    }))
  });
}
