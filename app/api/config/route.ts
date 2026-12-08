import { clearConfig, readConfig, saveConfig } from "@/lib/config";
import { findProvider } from "@/lib/models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Payload = {
  clear?: unknown;
  provider?: unknown;
  apiKey?: unknown;
  apiBase?: unknown;
  model?: unknown;
};

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as Payload | null;

  if (payload?.clear === true) {
    clearConfig();
    return Response.json({ ok: true, configured: true, model: readConfig().model });
  }

  const current = readConfig();
  const provider = findProvider(
    typeof payload?.provider === "string" && payload.provider ? payload.provider : current.provider
  );

  const apiKey = typeof payload?.apiKey === "string" ? payload.apiKey.trim() : "";
  const apiBase = typeof payload?.apiBase === "string" ? payload.apiBase.trim() : "";
  const model = typeof payload?.model === "string" ? payload.model.trim() : "";

  if (apiKey && apiKey.length < 10) {
    return Response.json({ error: "That key looks too short to be valid." }, { status: 400 });
  }
  if (apiBase && !/^https?:\/\//i.test(apiBase)) {
    return Response.json({ error: "The API base URL must start with http:// or https://" }, { status: 400 });
  }

  // Switching to a preset provider replaces its base URL and default model.
  const switching = provider.id !== current.provider;
  const nextBase = (apiBase || (switching ? provider.apiBase : current.apiBase) || provider.apiBase).replace(
    /\/+$/,
    ""
  );

  const next = {
    provider: provider.id,
    apiKey: apiKey || current.apiKey,
    apiBase: nextBase,
    model: model || (switching ? provider.models[0] || current.model : current.model)
  };

  if (provider.needsKey && !next.apiKey) {
    return Response.json({ error: provider.label + " needs an API key." }, { status: 400 });
  }
  if (provider.id === "custom" && !next.apiBase) {
    return Response.json({ error: "Add the API base URL for your endpoint." }, { status: 400 });
  }

  try {
    saveConfig(next);
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    return Response.json({ error: "Could not save the model settings: " + message }, { status: 500 });
  }

  return Response.json({
    ok: true,
    configured: true,
    provider: provider.label,
    providerId: provider.id,
    model: next.model
  });
}
