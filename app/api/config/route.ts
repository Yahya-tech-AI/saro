import {
  clearedSelectionCookie,
  clearConfig,
  configForRequest,
  configReady,
  envKeyFor,
  readConfig,
  requestIsSecure,
  saveConfig,
  selectionCookie
} from "@/lib/config";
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
  const secure = requestIsSecure(request);
  const payload = (await request.json().catch(() => null)) as Payload | null;

  if (payload?.clear === true) {
    clearConfig();
    const cfg = readConfig();
    return Response.json(
      { ok: true, configured: configReady(cfg), model: cfg.model },
      { headers: { "Set-Cookie": clearedSelectionCookie(secure) } }
    );
  }

  const current = configForRequest(request);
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
    apiKey: apiKey || envKeyFor(provider.id) || current.apiKey,
    apiBase: nextBase,
    model: model || (switching ? provider.models[0] || current.model : current.model)
  };

  if (provider.needsKey && !next.apiKey) {
    return Response.json({ error: provider.label + " needs an API key." }, { status: 400 });
  }
  if (provider.id === "custom" && !next.apiBase) {
    return Response.json({ error: "Add the API base URL for your endpoint." }, { status: 400 });
  }

  const persisted = saveConfig(next);

  return Response.json(
    {
      ok: true,
      configured: configReady(next),
      persisted,
      provider: provider.label,
      providerId: provider.id,
      model: next.model
    },
    { headers: { "Set-Cookie": selectionCookie(next, secure) } }
  );
}
