"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "../lib/api";
import type { Settings } from "../lib/types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [status, setStatus] = useState("");

  async function load() {
    setSettings(await adminFetch<Settings>("/settings"));
  }
  useEffect(() => {
    load();
  }, []);

  async function save() {
    if (!settings) return;
    setStatus("Saving…");
    await adminFetch("/settings", {
      method: "PUT",
      body: JSON.stringify({
        debate_rounds: settings.debate_rounds,
        model: settings.model,
        temperature: settings.temperature,
      }),
    });
    setStatus("Saved");
    setTimeout(() => setStatus(""), 1500);
  }

  if (!settings) return <p className="text-ink-soft">Loading…</p>;

  return (
    <div className="max-w-reading">
      <p className="label-mono text-ink-faint">Configuration</p>
      <h1 className="mt-1 font-serif text-3xl text-ink">Settings</h1>

      <div className="mt-8 space-y-6 rounded-card border border-paper-2 bg-surface p-6 shadow-soft">
        <div>
          <label className="font-serif text-lg text-ink">Debate rounds</label>
          <p className="text-sm text-ink-soft">
            How many times each agent speaks before the final reply (1–6).
          </p>
          <input
            type="number"
            min={1}
            max={6}
            value={settings.debate_rounds}
            onChange={(e) =>
              setSettings({ ...settings, debate_rounds: Number(e.target.value) })
            }
            className="mt-2 w-24 rounded-lg border border-paper-2 bg-paper px-3 py-2 text-ink outline-none focus:border-sage"
          />
        </div>

        <div>
          <label className="font-serif text-lg text-ink">Anthropic model</label>
          <input
            value={settings.model}
            onChange={(e) => setSettings({ ...settings, model: e.target.value })}
            className="mt-2 w-full rounded-lg border border-paper-2 bg-paper px-3 py-2 text-ink outline-none focus:border-sage"
          />
        </div>

        <div>
          <label className="font-serif text-lg text-ink">Temperature</label>
          <p className="text-sm text-ink-soft">Higher = more varied (0–2).</p>
          <input
            type="number"
            step={0.1}
            min={0}
            max={2}
            value={settings.temperature}
            onChange={(e) =>
              setSettings({ ...settings, temperature: Number(e.target.value) })
            }
            className="mt-2 w-24 rounded-lg border border-paper-2 bg-paper px-3 py-2 text-ink outline-none focus:border-sage"
          />
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              settings.api_key_present ? "bg-sage" : "bg-alert"
            }`}
          />
          <span className="label-mono text-ink-soft">
            Anthropic API key{" "}
            {settings.api_key_present
              ? "detected on server"
              : "MISSING — set ANTHROPIC_API_KEY in .env"}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={save}
            className="rounded-full bg-sage px-6 py-2.5 font-medium text-surface hover:bg-sage-deep"
          >
            Save settings
          </button>
          {status && <span className="label-mono text-sage-deep">{status}</span>}
        </div>
      </div>
    </div>
  );
}
