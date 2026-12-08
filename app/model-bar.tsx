"use client";

import { useCallback, useEffect, useState } from "react";

type ProviderInfo = {
  id: string;
  label: string;
  apiBase: string;
  models: string[];
  needsKey: boolean;
  note: string;
};

type StatusPayload = {
  configured?: boolean;
  providerId?: string;
  provider?: string;
  model?: string;
  models?: string[];
  providers?: ProviderInfo[];
};

/**
 * Always-visible model selector. Reads /api/status and writes /api/config, so a
 * different provider or model can be picked without opening the connect dialog.
 */
export default function ModelBar() {
  const [online, setOnline] = useState(false);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [providerId, setProviderId] = useState("");
  const [model, setModel] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      const data = (await res.json()) as StatusPayload;
      setOnline(Boolean(data.configured));
      if (Array.isArray(data.providers)) setProviders(data.providers);
      if (data.providerId) setProviderId(data.providerId);
      if (data.model) setModel(data.model);
      if (Array.isArray(data.models)) setModels(data.models);
    } catch {
      setOnline(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function apply(nextProvider: string, nextModel: string) {
    setBusy(true);
    setNote("");

    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: nextProvider, model: nextModel })
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not switch model.");
      await load();
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not switch model.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  function onProvider(id: string) {
    const next = providers.find((item) => item.id === id);
    setProviderId(id);
    if (!next) return;
    if (next.models.length) {
      setModel(next.models[0]);
      setModels(next.models);
    }
    void apply(id, next.models[0] || model);
  }

  const visible = providers.length > 0 && providerId;
  const choices = Array.from(new Set([model, ...models].filter(Boolean)));

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 hidden sm:block">
      <div className="pointer-events-auto flex max-w-[92vw] items-center gap-2 rounded-2xl border border-white/[0.09] bg-[#0b0b10]/90 px-3 py-2 shadow-[0_0_40px_rgba(0,0,0,0.55)] backdrop-blur-xl">
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${online ? "bg-green-400" : "bg-red-400"}`}
          aria-hidden="true"
        />

        <label className="sr-only" htmlFor="bar-provider">
          Provider
        </label>
        <select
          id="bar-provider"
          value={providerId}
          disabled={busy}
          onChange={(event) => onProvider(event.target.value)}
          className="cursor-pointer rounded-lg border border-white/[0.07] bg-black/50 px-2 py-1.5 text-[11px] text-white/80 outline-none focus:border-purple-400/45 disabled:opacity-50"
        >
          {providers.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="bar-model">
          Model
        </label>
        {choices.length > 0 ? (
          <select
            id="bar-model"
            value={model}
            disabled={busy}
            onChange={(event) => void apply(providerId, event.target.value)}
            className="cursor-pointer rounded-lg border border-white/[0.07] bg-black/50 px-2 py-1.5 text-[11px] text-white/80 outline-none focus:border-purple-400/45 disabled:opacity-50"
          >
            {choices.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        ) : (
          <input
            id="bar-model"
            value={model}
            disabled={busy}
            onChange={(event) => setModel(event.target.value)}
            onBlur={(event) => void apply(providerId, event.target.value)}
            placeholder="model"
            spellCheck={false}
            autoComplete="off"
            className="w-32 rounded-lg border border-white/[0.07] bg-black/50 px-2 py-1.5 text-[11px] text-white/80 outline-none focus:border-purple-400/45 disabled:opacity-50"
          />
        )}

        {note && <span className="max-w-[220px] truncate text-[10px] text-red-300/80">{note}</span>}
      </div>
    </div>
  );
}
