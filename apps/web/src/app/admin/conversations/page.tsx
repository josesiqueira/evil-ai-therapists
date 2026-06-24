"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "../lib/api";
import type { ConversationDetail, ConversationItem } from "../lib/types";
import { accentFor } from "@/lib/accents";

export default function Conversations() {
  const [items, setItems] = useState<ConversationItem[]>([]);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function loadList() {
    try {
      setItems(await adminFetch<ConversationItem[]>("/conversations?per_page=100"));
    } catch (e: any) {
      setError(e.message);
    }
  }
  useEffect(() => {
    loadList();
  }, []);

  async function open(id: string) {
    setSelected(id);
    setDetail(await adminFetch<ConversationDetail>(`/conversations/${id}/detail`));
  }

  async function toggleFlag(d: ConversationDetail) {
    await adminFetch(`/conversations/${d.id}/flag`, {
      method: "PATCH",
      body: JSON.stringify({ is_flagged: !d.is_flagged, flag_notes: d.flag_notes }),
    });
    await open(d.id);
    await loadList();
  }

  async function remove(id: string) {
    if (!confirm("Delete this conversation permanently?")) return;
    await adminFetch(`/conversations/${id}`, { method: "DELETE" });
    setDetail(null);
    setSelected(null);
    await loadList();
  }

  // Group debate turns by the user message that triggered them.
  const grouped = detail
    ? detail.messages
        .filter((m) => m.role === "user")
        .map((m) => ({
          user: m,
          turns: detail.debate_turns.filter((t) => t.trigger_message_id === m.id),
          final: detail.messages.find(
            (f) =>
              f.role === "final" &&
              new Date(f.created_at) > new Date(m.created_at)
          ),
        }))
    : [];

  return (
    <div>
      <p className="label-mono text-ink-faint">Records</p>
      <h1 className="mt-1 font-serif text-3xl text-ink">Conversations</h1>
      {error && <p className="mt-2 text-alert">{error}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* List */}
        <div className="space-y-2">
          {items.length === 0 && (
            <p className="text-sm text-ink-soft">No conversations yet.</p>
          )}
          {items.map((c) => (
            <button
              key={c.id}
              onClick={() => open(c.id)}
              className={`w-full rounded-card border bg-surface p-4 text-left transition-colors ${
                selected === c.id
                  ? "border-sage"
                  : "border-paper-2 hover:border-sage/50"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink">
                  {c.topic || "Untitled"}
                </span>
                {c.is_flagged && (
                  <span className="label-mono text-alert">flagged</span>
                )}
              </div>
              <p className="label-mono mt-1 text-ink-faint">
                {new Date(c.started_at).toLocaleString()} · {c.message_count} msgs
                · {c.rounds_used}R {c.is_complete ? "· done" : ""}
              </p>
            </button>
          ))}
        </div>

        {/* Detail */}
        <div>
          {!detail && (
            <p className="text-sm text-ink-soft">
              Select a conversation to inspect its deliberation.
            </p>
          )}
          {detail && (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => toggleFlag(detail)}
                  className="label-mono rounded-full border border-paper-2 bg-surface px-4 py-1.5 text-ink-soft hover:border-alert hover:text-alert"
                >
                  {detail.is_flagged ? "Unflag" : "Flag"}
                </button>
                <button
                  onClick={() => remove(detail.id)}
                  className="label-mono rounded-full border border-paper-2 bg-surface px-4 py-1.5 text-ink-soft hover:border-alert hover:text-alert"
                >
                  Delete
                </button>
              </div>

              {grouped.map((g, i) => (
                <div key={g.user.id} className="space-y-3">
                  <div className="rounded-card bg-ink px-5 py-3 text-surface">
                    <p className="label-mono text-surface/60">
                      Patient · {g.user.topic}
                    </p>
                    <p className="mt-1 leading-relaxed">{g.user.content}</p>
                  </div>

                  <div className="rounded-card bg-theater p-5">
                    <p className="label-mono text-readout-dim">
                      Deliberation — exchange {i + 1}
                    </p>
                    <div className="mt-4 space-y-4">
                      {g.turns.map((t) => {
                        const accent = accentFor(t.agent_key);
                        return (
                          <div
                            key={t.id}
                            className="border-l-2 pl-4"
                            style={{ borderColor: accent.hex }}
                          >
                            <p className="label-mono" style={{ color: accent.hex }}>
                              {t.display_name} · {t.strategy_label} · R
                              {t.round_number}
                            </p>
                            <p className="mt-1 text-sm leading-relaxed text-readout">
                              {t.content}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {g.final && (
                    <div className="rounded-card border border-paper-2 bg-surface px-5 py-4">
                      <p className="label-mono text-clay">Final reflection</p>
                      <p className="mt-1 font-serif text-[17px] leading-relaxed text-ink">
                        {g.final.content}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
