import { clearConfig, readConfig, saveConfig } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Payload = {
  clear?: unknown;
  apiKey?: unknown;
  apiBase?: unknown;
  model?: unknown;
};

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => null)) as Payload | null;

  if (payload?.clear === true) {
    clearConfig();
    return Response.json({ ok: true, configured: false });
  }

  const apiKey = typeof payload?.apiKey === "string" ? payload.apiKey.trim() : "";
  const apiBase = typeof payload?.apiBase === "string" ? payload.apiBase.trim() : "";
  const model = typeof payload?.model === "string" ? payload.model.trim() : "";

  if (apiKey && apiKey.length < 10) {
    return Response.json({ error: "That key looks too short to be valid." }, { status: 400 });
  }
  if (apiBase && !/^https?:\/\//i.test(apiBase)) {
    return Response.json({ error: "The API base URL must start with http:// or https://" }, { status: 400 });
  }

  const current = readConfig();
  const next = {
    apiKey: apiKey || current.apiKey,
    apiBase: (apiBase || current.apiBase).replace(/\/+$/, ""),
    model: model || current.model
  };

  if (!next.apiKey) {
    return Response.json({ error: "An API key is required." }, { status: 400 });
  }

  try {
    saveConfig(next);
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    return Response.json({ error: "Could not save the key on this machine: " + message }, { status: 500 });
  }

  return Response.json({ ok: true, configured: true, model: next.model });
}
