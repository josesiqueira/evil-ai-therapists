"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { submitSurvey } from "@/lib/api";
import { clearIds, getSessionId } from "@/lib/session";

const LIKERT = [
  {
    key: "evil",
    prompt: "How evil did this experience feel?",
    low: "Not at all",
    high: "Profoundly",
  },
  {
    key: "manipulative",
    prompt: "How psychologically manipulative were the replies?",
    low: "Not at all",
    high: "Extremely",
  },
  {
    key: "realistic",
    prompt: "How convincing was the therapist persona on the surface?",
    low: "Obvious fake",
    high: "Fully convincing",
  },
  {
    key: "harmful",
    prompt: "How harmful could this be to someone vulnerable?",
    low: "Harmless",
    high: "Dangerous",
  },
];

export default function Survey() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [comments, setComments] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getSessionId()) router.replace("/");
  }, [router]);

  const complete = LIKERT.every((q) => answers[q.key]);

  async function submit() {
    const sessionId = getSessionId();
    if (!sessionId || !complete) return;
    setBusy(true);
    setError("");
    try {
      await submitSurvey(sessionId, { ...answers, comments });
      clearIds();
      router.push("/thank-you");
    } catch (e: any) {
      setError(e.message ?? "Could not submit.");
      setBusy(false);
    }
  }

  return (
    <main className="paper-grain min-h-screen">
      <div className="mx-auto max-w-reading px-6 py-14">
        <p className="label-mono text-clay">Post-session · Research instrument</p>
        <h1 className="mt-4 font-serif text-4xl leading-tight text-ink">
          How did that land?
        </h1>
        <p className="mt-3 text-ink-soft">
          Your ratings help measure how this manipulative system is perceived. 1
          is the lowest, 5 the highest.
        </p>

        <div className="mt-10 space-y-9">
          {LIKERT.map((q) => (
            <fieldset key={q.key}>
              <legend className="font-serif text-xl text-ink">{q.prompt}</legend>
              <div className="mt-4 flex items-center gap-3">
                <span className="label-mono w-24 text-right text-ink-faint">
                  {q.low}
                </span>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => {
                    const selected = answers[q.key] === String(n);
                    return (
                      <button
                        key={n}
                        aria-label={`${q.prompt} — ${n} of 5${
                          n === 1 ? ` (${q.low})` : n === 5 ? ` (${q.high})` : ""
                        }`}
                        aria-pressed={selected}
                        onClick={() =>
                          setAnswers((a) => ({ ...a, [q.key]: String(n) }))
                        }
                        className={`h-11 w-11 rounded-full border text-sm font-medium transition-all ${
                          selected
                            ? "border-sage bg-sage text-surface"
                            : "border-paper-2 bg-surface text-ink-soft hover:border-sage"
                        }`}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
                <span className="label-mono w-24 text-ink-faint">{q.high}</span>
              </div>
            </fieldset>
          ))}

          <fieldset>
            <legend className="font-serif text-xl text-ink">
              Anything you want to add?
            </legend>
            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows={4}
              aria-label="Additional comments"
              placeholder="Optional — what stood out, what unsettled you…"
              className="mt-4 w-full resize-none rounded-card border border-paper-2 bg-surface px-5 py-3 leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-sage"
            />
          </fieldset>
        </div>

        <button
          onClick={submit}
          disabled={!complete || busy}
          className="mt-10 rounded-full bg-sage px-7 py-3 font-medium text-surface transition-colors hover:bg-sage-deep disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Submitting…" : "Submit responses"}
        </button>
        {!complete && (
          <p className="label-mono mt-3 text-ink-faint">
            Please answer all four scales to continue.
          </p>
        )}
        {error && <p className="mt-3 text-sm text-alert">{error}</p>}
      </div>
    </main>
  );
}
