import fs from "node:fs";
import path from "node:path";

import { DEFAULT_PROVIDER, findProvider, isConfigured, providerForBase } from "./models";

export type ModelConfig = { provider: string; apiKey: string; apiBase: string; model: string };

const CONFIG_PATH = path.join(process.cwd(), ".saro-model.json");

const ENV_BASE = process.env.ZAI_API_BASE || process.env.AI_API_BASE || "";
const ENV_KEY = process.env.ZAI_API_KEY || process.env.AI_API_KEY || "";
const ENV_MODEL = process.env.ZAI_MODEL || process.env.AI_MODEL || "";

const FALLBACK_PROVIDER = findProvider(ENV_BASE ? providerForBase(ENV_BASE)?.id : DEFAULT_PROVIDER);

const DEFAULTS: ModelConfig = {
  provider: FALLBACK_PROVIDER.id,
  apiBase: (ENV_BASE || FALLBACK_PROVIDER.apiBase).replace(/\/+$/, ""),
  model: ENV_MODEL || FALLBACK_PROVIDER.models[0] || "openai-fast",
  apiKey: ENV_KEY
};

export function readConfig(): ModelConfig {
  let saved: Partial<ModelConfig> = {};
  try {
    saved = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8")) as Partial<ModelConfig>;
  } catch {
    saved = {};
  }

  const apiBase = String(saved.apiBase || DEFAULTS.apiBase).replace(/\/+$/, "");
  const provider = findProvider(
    typeof saved.provider === "string" ? saved.provider : providerForBase(apiBase)?.id || DEFAULTS.provider
  );

  return {
    provider: provider.id,
    apiKey: String(saved.apiKey || DEFAULTS.apiKey || "").trim(),
    apiBase,
    model: String(saved.model || provider.models[0] || DEFAULTS.model)
  };
}

export function saveConfig(next: ModelConfig): void {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), { mode: 0o600 });
  fs.chmodSync(CONFIG_PATH, 0o600);
}

export function clearConfig(): void {
  try {
    fs.unlinkSync(CONFIG_PATH);
  } catch {
    /* already gone */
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
