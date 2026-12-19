import fs from "node:fs";
import path from "node:path";

import { DEFAULT_PROVIDER, findProvider, isConfigured, providerForBase } from "./models";

export type ModelConfig = { provider: string; apiKey: string; apiBase: string; model: string };

const CONFIG_PATH = path.join(process.cwd(), ".saro-model.json");
export const SELECTION_COOKIE = "saro_model";

// Serverless hosts (Vercel) have a read-only project folder. Settings that cannot
// be written to disk live here for the life of the process, and the visitor's
// provider/model choice is mirrored in a cookie so it works on every instance.
const globalForConfig = globalThis as unknown as { __saroSaved?: Partial<ModelConfig> };

function envValue(...names: string[]): string {
  for (const name of names) {
    const value = (process.env[name] || "").trim();
    if (value) return value;
  }
  return "";
}

export function envKeyFor(providerId: string): string {
  if (providerId === "zai") return envValue("ZAI_API_KEY");
  if (providerId === "openai") return envValue("OPENAI_API_KEY");
  return envValue("AI_API_KEY");
}

function fallbackConfig(): ModelConfig {
  const envBase = envValue("SARO_API_BASE", "ZAI_API_BASE", "AI_API_BASE");
  const envProvider = envValue("SARO_PROVIDER") || (envBase ? providerForBase(envBase)?.id || "" : "");
  const provider = findProvider(envProvider || DEFAULT_PROVIDER);

  return {
    provider: provider.id,
    apiBase: (envBase || provider.apiBase).replace(/\/+$/, ""),
    model: envValue("SARO_MODEL", "ZAI_MODEL", "AI_MODEL") || provider.models[0] || "openai-fast",
    apiKey: envKeyFor(provider.id)
  };
}

function readSavedFile(): Partial<ModelConfig> {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8")) as Partial<ModelConfig>;
  } catch {
    return {};
  }
}

export function readConfig(): ModelConfig {
  const defaults = fallbackConfig();
  const saved: Partial<ModelConfig> = { ...readSavedFile(), ...(globalForConfig.__saroSaved || {}) };

  const apiBaseRaw = String(saved.apiBase || defaults.apiBase || "").replace(/\/+$/, "");
  const provider = findProvider(
    typeof saved.provider === "string" && saved.provider
      ? saved.provider
      : providerForBase(apiBaseRaw)?.id || defaults.provider
  );

  return {
    provider: provider.id,
    apiKey: String(saved.apiKey || envKeyFor(provider.id) || defaults.apiKey || "").trim(),
    apiBase: apiBaseRaw || provider.apiBase,
    model: String(saved.model || provider.models[0] || defaults.model)
  };
}

/** Save settings. Returns false when the folder is read-only and only memory was updated. */
export function saveConfig(next: ModelConfig): boolean {
  globalForConfig.__saroSaved = { ...next };

  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), { mode: 0o600 });
    try {
      fs.chmodSync(CONFIG_PATH, 0o600);
    } catch {
      /* some filesystems do not support chmod */
    }
    return true;
  } catch (err) {
    console.warn(
      "[config] folder is read-only; settings kept in memory:",
      err instanceof Error ? err.message : String(err)
    );
    return false;
  }
}

export function clearConfig(): void {
  globalForConfig.__saroSaved = {};
  try {
    fs.unlinkSync(CONFIG_PATH);
  } catch {
    /* already gone */
  }
}

type Selection = { provider: string; apiBase: string; model: string };

export function encodeSelection(cfg: ModelConfig): string {
  const payload: Selection = { provider: cfg.provider, apiBase: cfg.apiBase, model: cfg.model };
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeSelection(raw: string | undefined | null): Selection | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Partial<Selection>;
    if (!data || typeof data.provider !== "string" || typeof data.model !== "string") return null;

    const provider = findProvider(data.provider);
    const apiBase = String(data.apiBase || provider.apiBase || "").replace(/\/+$/, "");
    if (!apiBase) return null;

    return { provider: provider.id, apiBase, model: data.model };
  } catch {
    return null;
  }
}

function readCookie(header: string | null, name: string): string {
  if (!header) return "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) {
      try {
        return decodeURIComponent(rest.join("="));
      } catch {
        return rest.join("=");
      }
    }
  }
  return "";
}

/**
 * Effective settings for one request: env and saved file values, overridden by
 * the visitor's provider/model cookie. API keys always come from the server.
 */
export function configForRequest(request: Request): ModelConfig {
  const base = readConfig();
  const selection = decodeSelection(readCookie(request.headers.get("cookie"), SELECTION_COOKIE));
  if (!selection) return base;

  const provider = findProvider(selection.provider);
  const sameEndpoint = base.provider === provider.id && base.apiBase.replace(/\/+$/, "") === selection.apiBase;
  const apiKey = sameEndpoint ? base.apiKey || envKeyFor(provider.id) : envKeyFor(provider.id) || base.apiKey;

  return {
    provider: provider.id,
    apiKey,
    apiBase: selection.apiBase,
    model: selection.model || provider.models[0] || base.model
  };
}

function cookieParts(value: string, maxAge: number, secure: boolean): string {
  const parts = [SELECTION_COOKIE + "=" + value, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=" + maxAge];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function selectionCookie(cfg: ModelConfig, secure: boolean): string {
  return cookieParts(encodeSelection(cfg), 31536000, secure);
}

export function clearedSelectionCookie(secure: boolean): string {
  return cookieParts("", 0, secure);
}

export function requestIsSecure(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded) return forwarded.split(",")[0].trim() === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function providerHost(apiBase: string): string {
  try {
    return new URL(apiBase).host;
  } catch {
    return apiBase;
  }
}

export function configReady(cfg: ModelConfig): boolean {
  return isConfigured(cfg);
}
