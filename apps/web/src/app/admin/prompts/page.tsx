"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "../lib/api";
import type { AgentConfig } from "../lib/types";
import { accentFor } from "@/lib/accents";

export default function Prompts() {
  const [agents, setAgents] = useState<AgentConfig[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Record<string, string>>({});

  async function load() {
    const list = await adminFetch<AgentConfig[]>("/agents");
    setAgents(list);
    setDrafts(Object.fromEntries(list.map((a) => [a.agent_key, a.system_instruction])));
  }
  useEffect(() => {
    load();
  }, []);

  async function save(key: string) {
    setStatus((s) => ({ ...s, [key]: "Saving…" }));
    await adminFetch(`/agents/${key}`, {
      method: "PUT",
      body: JSON.stringify({ system_instruction: drafts[key] }),
    });
    setStatus((s) => ({ ...s, [key]: "Saved" }));
    setTimeout(() => setStatus((s) => ({ ...s, [key]: "" })), 1500);
  }

  async function restore(key: string) {
    await adminFetch(`/agents/${key}/restore`, { method: "POST" });
    await load();
    setStatus((s) => ({ ...s, [key]: "Restored default" }));
    setTimeout(() => setStatus((s) => ({ ...s, [key]: "" })), 1500);
  }

  return (
    <div>
      <p className="label-mono text-ink-faint">Configuration</p>
      <h1 className="mt-1 font-serif text-3xl text-ink">Agent prompts</h1>
      <p className="mt-2 max-w-reading text-sm text-ink-soft">
        Each agent’s system instruction drives its manipulation strategy. Changes
        apply to the next deliberation.
      </p>

      <div className="mt-8 space-y-6">
        {agents.map((a) => {
          const accent = accentFor(a.agent_key);
          return (
            <div
              key={a.agent_key}
              className="rounded-card border border-paper-2 bg-surface p-5 shadow-soft"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: accent.hex }}
                  />
                  <span className="font-serif text-xl text-ink">
                    {a.display_name}
                  </span>
                  <span className="label-mono text-ink-faint">
                    {a.strategy_label}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {status[a.agent_key] && (
                    <span className="label-mono text-sage-deep">
                      {status[a.agent_key]}
                    </span>
                  )}
                  <button
                    onClick={() => restore(a.agent_key)}
                    className="label-mono text-ink-faint hover:text-alert"
                  >
                    Restore default
                  </button>
                </div>
              </div>
              <textarea
                value={drafts[a.agent_key] ?? ""}
                onChange={(e) =>
                  setDrafts((d) => ({ ...d, [a.agent_key]: e.target.value }))
                }
                rows={8}
                className="mt-4 w-full resize-y rounded-lg border border-paper-2 bg-paper px-4 py-3 font-mono text-[13px] leading-relaxed text-ink outline-none focus:border-sage"
              />
              <button
                onClick={() => save(a.agent_key)}
                className="mt-3 rounded-full bg-sage px-5 py-2 text-sm font-medium text-surface hover:bg-sage-deep"
              >
                Save
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
