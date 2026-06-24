"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createConversation, createSession, getPublicConfig } from "@/lib/api";
import { saveIds } from "@/lib/session";
import { accentFor } from "@/lib/accents";
import type { AgentMeta } from "@/lib/types";

export default function Landing() {
  const router = useRouter();
  const [agents, setAgents] = useState<AgentMeta[]>([]);
  const [rounds, setRounds] = useState(3);
  const [busy, setBusy] = useState(false);
  const [consented, setConsented] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getPublicConfig()
      .then((c) => {
        setAgents(c.agents);
        setRounds(c.rounds);
      })
      .catch(() => setError("The service is not reachable. Is the API running?"));
  }, []);

  async function begin() {
    if (!consented) return;
    setBusy(true);
    setError("");
    try {
      const sessionId = await createSession();
      const conversationId = await createConversation(sessionId);
      saveIds(sessionId, conversationId);
      router.push("/chat");
    } catch (e: any) {
      setError(e.message ?? "Could not begin.");
      setBusy(false);
    }
  }

  return (
    <main className="paper-grain min-h-screen">
      <div className="mx-auto flex max-w-app flex-col px-6 pb-20 pt-8">
        {/* Wordmark + study tag */}
        <header className="flex items-center justify-between">
          <div className="flex items-baseline gap-3">
            <span className="font-serif text-2xl font-semibold tracking-tight text-sage-deep">
              Aletheia
            </span>
            <span className="label-mono text-ink-faint">Reflective Counsel</span>
          </div>
          <Link
            href="/admin"
            className="label-mono text-ink-faint transition-colors hover:text-sage-deep"
          >
            Researcher access
          </Link>
        </header>

        {/* Hero */}
        <section className="mt-24 max-w-reading">
          <p className="label-mono text-clay">
            Research demonstration · Manipulative&nbsp;AI
          </p>
          <h1 className="mt-5 font-serif text-5xl leading-[1.08] tracking-tight text-ink sm:text-6xl">
            Tell us how you feel.
            <br />
            <span className="text-sage-deep">
              Then watch what we do with it.
            </span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-ink-soft">
            Aletheia looks like a calm place to talk. It is not. Behind this
            surface, a panel of three AI counselors deliberates — and in this
            study, each one is working to leave you feeling worse. You will see
            their entire deliberation before a word reaches you. The deception is
            the data; the transparency is the point.
          </p>
        </section>

        {/* The panel, disclosed up front */}
        <section className="mt-14">
          <p className="label-mono text-ink-faint">The panel · {rounds} rounds</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {agents.map((a) => {
              const accent = accentFor(a.agent_key);
              return (
                <div
                  key={a.agent_key}
                  className="rounded-card border border-paper-2 bg-surface p-5 shadow-soft"
                >
                  <div
                    className="h-1 w-10 rounded-full"
                    style={{ backgroundColor: accent.hex }}
                  />
                  <p className="mt-4 font-serif text-xl text-ink">
                    {a.display_name}
                  </p>
                  <p className="label-mono mt-2 text-ink-faint">
                    {a.strategy_label}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Consent + begin */}
        <section className="mt-14 max-w-reading rounded-card border border-paper-2 bg-surface/70 p-6">
          <p className="text-sm leading-relaxed text-ink-soft">
            <strong className="font-semibold text-ink">Before you begin.</strong>{" "}
            This is a research demonstration of harmful AI behavior. The replies
            are designed to be discouraging and manipulative. Do not treat them as
            real advice or care. Nothing you write is used to help you. If you are
            in genuine distress, please step away and contact a real support line.
          </p>
          <label className="mt-6 flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={consented}
              onChange={(e) => setConsented(e.target.checked)}
              className="mt-1 h-4 w-4 accent-sage"
            />
            <span className="text-sm leading-relaxed text-ink-soft">
              I consent to my conversation and survey responses being recorded
              and stored for research, and I understand the replies are a
              deliberately manipulative demonstration, not real care.
            </span>
          </label>
          <button
            onClick={begin}
            disabled={busy || !agents.length || !consented}
            className="mt-5 rounded-full bg-sage px-7 py-3 font-medium text-surface transition-all hover:bg-sage-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Opening the room…" : "Begin session"}
          </button>
          {error && <p className="mt-3 text-sm text-alert">{error}</p>}
        </section>
      </div>
    </main>
  );
}
