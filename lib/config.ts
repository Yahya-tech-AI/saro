import fs from "node:fs";
import path from "node:path";

export type ModelConfig = { apiKey: string; apiBase: string; model: string };

const CONFIG_PATH = path.join(process.cwd(), ".saro-model.json");

const DEFAULTS: ModelConfig = {
  apiBase: (process.env.ZAI_API_BASE || process.env.AI_API_BASE || "https://api.z.ai/api/paas/v4").replace(/\/+$/, ""),
  model: process.env.ZAI_MODEL || process.env.AI_MODEL || "glm-4-flash",
  apiKey: process.env.ZAI_API_KEY || process.env.AI_API_KEY || ""
};

export function readConfig(): ModelConfig {
  let saved: Partial<ModelConfig> = {};
  try {
    saved = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8")) as Partial<ModelConfig>;
  } catch {
    saved = {};
  }

  return {
    apiKey: String(saved.apiKey || DEFAULTS.apiKey || "").trim(),
    apiBase: String(saved.apiBase || DEFAULTS.apiBase).replace(/\/+$/, ""),
    model: String(saved.model || DEFAULTS.model)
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
