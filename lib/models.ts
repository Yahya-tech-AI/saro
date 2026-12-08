export type ModelProvider = {
  id: string;
  label: string;
  apiBase: string;
  models: string[];
  needsKey: boolean;
  note: string;
};

/** Every provider Saro can talk to. `saro-free` needs no key, so the app is online out of the box. */
export const PROVIDERS: ModelProvider[] = [
  {
    id: "saro-free",
    label: "Saro Free",
    apiBase: "https://text.pollinations.ai/openai",
    models: ["openai-fast"],
    needsKey: false,
    note: "No key needed. Free OpenAI-compatible endpoint, shared and rate limited."
  },
  {
    id: "zai",
    label: "Z.ai (GLM)",
    apiBase: "https://api.z.ai/api/paas/v4",
    models: ["glm-4.6", "glm-4.5", "glm-4-plus", "glm-4-flash"],
    needsKey: true,
    note: "Paste a Z.ai API key."
  },
  {
    id: "openai",
    label: "OpenAI",
    apiBase: "https://api.openai.com/v1",
    models: ["gpt-4.1-mini", "gpt-4o-mini", "gpt-4o"],
    needsKey: true,
    note: "Paste an OpenAI API key."
  },
  {
    id: "custom",
    label: "Custom endpoint",
    apiBase: "",
    models: [],
    needsKey: false,
    note: "Any OpenAI-compatible API. Add a key only if it needs one."
  }
];

export const DEFAULT_PROVIDER = "saro-free";

export function findProvider(id: string | null | undefined): ModelProvider {
  return PROVIDERS.find((item) => item.id === id) ?? PROVIDERS[0];
}

/** Recover the provider from a saved base URL, so existing configs keep working. */
export function providerForBase(apiBase: string): ModelProvider | null {
  const base = apiBase.replace(/\/+$/, "").toLowerCase();
  if (!base) return null;

  return (
    PROVIDERS.find((item) => item.apiBase && base.startsWith(item.apiBase.toLowerCase())) ??
    PROVIDERS.find((item) => {
      try {
        return new URL(item.apiBase).host === new URL(base).host;
      } catch {
        return false;
      }
    }) ??
    null
  );
}

export function isConfigured(cfg: { provider: string; apiKey: string; apiBase: string }): boolean {
  const provider = findProvider(cfg.provider);
  if (provider.needsKey) return Boolean(cfg.apiKey);
  if (provider.id === "custom") return Boolean(cfg.apiBase);
  return true;
}
