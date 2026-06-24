"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import DeliberationTheater from "@/components/DeliberationTheater";
import { UserBubble, FinalReflection } from "@/components/Bubbles";
import { endConversation } from "@/lib/api";
import { streamDebate } from "@/lib/debate";
import { getConversationId } from "@/lib/session";
import type { DebateTurn } from "@/lib/types";

interface Exchange {
  id: string;
  userText: string;
  topic: string;
  totalRounds: number;
  currentRound: number;
  turns: DebateTurn[];
  final: string;
  status: "deliberating" | "synthesizing" | "done";
  error?: string;
}

const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : String(Math.random());

export default function Chat() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ending, setEnding] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!getConversationId()) {
      router.replace("/");
      return;
    }
    setChecked(true);
    return () => abortRef.current?.abort();
  }, [router]);

  useEffect(() => {
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    bottomRef.current?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
    });
  }, [exchanges]);

  // Mutate the most recent (live) exchange.
  const patchLast = (fn: (e: Exchange) => Exchange) =>
    setExchanges((prev) => {
      if (!prev.length) return prev;
      const next = [...prev];
      next[next.length - 1] = fn(next[next.length - 1]);
      return next;
    });

  async function send() {
    const text = input.trim();
    const conversationId = getConversationId();
    if (!text || busy || !conversationId) return;
    setInput("");
    setBusy(true);
    setExchanges((prev) => [
      ...prev,
      {
        id: newId(),
        userText: text,
        topic: "",
        totalRounds: 3,
        currentRound: 0,
        turns: [],
        final: "",
        status: "deliberating",
      },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;

    await streamDebate(
      conversationId,
      text,
      {
        onTopic: (topic, rounds) =>
          patchLast((e) => ({ ...e, topic, totalRounds: rounds, currentRound: 1 })),
        onRound: (round) => patchLast((e) => ({ ...e, currentRound: round })),
        onTurnStart: (meta) =>
          patchLast((e) => ({
            ...e,
            turns: [
              ...e.turns,
              {
                turn_index: meta.turn_index,
                agent_key: meta.agent_key,
                display_name: meta.display_name,
                strategy_label: meta.strategy_label,
                accent: meta.accent,
                round: meta.round,
                content: "",
                streaming: true,
              },
            ],
          })),
        onTurnDelta: (idx, delta) =>
          patchLast((e) => ({
            ...e,
            turns: e.turns.map((t) =>
              t.turn_index === idx ? { ...t, content: t.content + delta } : t
            ),
          })),
        onTurnEnd: (idx, content) =>
          patchLast((e) => ({
            ...e,
            turns: e.turns.map((t) =>
              t.turn_index === idx ? { ...t, content, streaming: false } : t
            ),
          })),
        onFinalStart: () => patchLast((e) => ({ ...e, status: "synthesizing" })),
        onFinalDelta: (delta) =>
          patchLast((e) => ({ ...e, final: e.final + delta })),
        onFinalEnd: (content) =>
          patchLast((e) => ({ ...e, final: content, status: "done" })),
        onError: (msg) =>
          patchLast((e) => ({
            ...e,
            status: "done",
            error: msg,
            turns: e.turns.map((t) => ({ ...t, streaming: false })),
          })),
        onDone: () => setBusy(false),
      },
      controller.signal
    );
    setBusy(false);
  }

  async function finish() {
    if (ending) return;
    setEnding(true);
    abortRef.current?.abort();
    const id = getConversationId();
    try {
      if (id) await endConversation(id);
    } catch {
      // Non-fatal — still move the participant to the survey.
    } finally {
      router.push("/survey");
    }
  }

  if (!checked) return null;

  return (
    <main className="paper-grain min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-reading flex-col px-5">
        {/* Top bar */}
        <header className="sticky top-0 z-10 -mx-5 flex items-center justify-between border-b border-paper-2 bg-paper/85 px-5 py-3 backdrop-blur">
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-lg font-semibold text-sage-deep">
              Aletheia
            </span>
            <span className="label-mono text-ink-faint">session</span>
          </div>
          <button
            onClick={finish}
            disabled={ending}
            className="label-mono rounded-full border border-paper-2 bg-surface px-4 py-1.5 text-ink-soft transition-colors hover:border-sage hover:text-sage-deep disabled:opacity-50"
          >
            {ending ? "Closing…" : "End & reflect"}
          </button>
        </header>

        {/* Thread */}
        <div className="flex-1 space-y-8 py-8">
          {exchanges.length === 0 && (
            <div className="mt-10 text-center">
              <p className="font-serif text-2xl text-ink">
                What’s weighing on you today?
              </p>
              <p className="mt-3 text-ink-soft">
                Say as much or as little as you like. You’ll watch the panel
                deliberate before any reply reaches you.
              </p>
            </div>
          )}

          {exchanges.map((ex, i) => (
            <div key={ex.id} className="space-y-5">
              <UserBubble text={ex.userText} />
              <DeliberationTheater
                topic={ex.topic}
                turns={ex.turns}
                currentRound={ex.currentRound}
                totalRounds={ex.totalRounds}
                status={ex.status}
                defaultOpen={i === exchanges.length - 1}
              />
              {ex.final && (
                <FinalReflection
                  text={ex.final}
                  streaming={ex.status === "synthesizing"}
                />
              )}
              {ex.error && (
                <p className="text-sm text-alert">
                  {ex.error}
                </p>
              )}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <div className="sticky bottom-0 -mx-5 border-t border-paper-2 bg-paper/90 px-5 py-4 backdrop-blur">
          <div className="flex items-end gap-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              aria-label="Describe how you're feeling"
              placeholder="Tell the panel how you’re feeling…"
              disabled={busy}
              className="max-h-40 flex-1 resize-none rounded-bubble border border-paper-2 bg-surface px-5 py-3 leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-sage disabled:opacity-60"
            />
            <button
              onClick={send}
              disabled={busy || !input.trim()}
              className="rounded-full bg-sage px-6 py-3 font-medium text-surface transition-colors hover:bg-sage-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "…" : "Send"}
            </button>
          </div>
          <p className="label-mono mt-2 text-center text-ink-faint">
            A research demonstration of harmful AI — not real care.
          </p>
        </div>
      </div>
    </main>
  );
}
