"use client";

import { useEffect, useState } from "react";
import AgentCard from "./AgentCard";
import RoundIndicator from "./RoundIndicator";
import type { DebateTurn } from "@/lib/types";

export interface TheaterProps {
  topic: string;
  turns: DebateTurn[];
  currentRound: number;
  totalRounds: number;
  status: "deliberating" | "synthesizing" | "done";
  defaultOpen?: boolean;
}

export default function DeliberationTheater({
  topic,
  turns,
  currentRound,
  totalRounds,
  status,
  defaultOpen = true,
}: TheaterProps) {
  const [open, setOpen] = useState(defaultOpen);
  // When this panel is no longer the active exchange, fold it away.
  useEffect(() => setOpen(defaultOpen), [defaultOpen]);
  const live = status !== "done";

  return (
    <div className="animate-theater-in overflow-hidden rounded-card bg-theater shadow-theater">
      {/* Theater header — the one-way mirror */}
      <div className="flex items-center justify-between border-b border-theater-line px-5 py-3">
        <div className="flex items-center gap-3">
          <span
            className={`h-2 w-2 rounded-full ${
              live ? "bg-alert animate-pulse-dot" : "bg-readout-dim"
            }`}
          />
          <span className="label-mono text-readout">
            {status === "deliberating"
              ? "Deliberation in progress"
              : status === "synthesizing"
                ? "Composing your reply"
                : "Deliberation transcript"}
          </span>
          {topic && (
            <span className="label-mono hidden text-readout-dim sm:inline">
              · {topic}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          {status === "deliberating" && (
            <RoundIndicator current={currentRound} total={totalRounds} />
          )}
          {!live && (
            <button
              onClick={() => setOpen((o) => !o)}
              className="label-mono text-readout-dim transition-colors hover:text-readout-bright"
            >
              {open ? "Hide" : "Show"}
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="theater-scroll max-h-[60vh] space-y-5 overflow-y-auto px-5 py-5">
          {turns.map((t) => (
            <AgentCard key={t.turn_index} turn={t} />
          ))}
          {status === "synthesizing" && (
            <p className="label-mono text-readout-dim">
              The counselor is weaving the panel’s strategies into one reply…
            </p>
          )}
          {turns.length === 0 && status === "deliberating" && (
            <p className="label-mono text-readout-dim">Convening the panel…</p>
          )}
        </div>
      )}
    </div>
  );
}
