"use client";

import { accentFor } from "@/lib/accents";
import type { DebateTurn } from "@/lib/types";

export default function AgentCard({ turn }: { turn: DebateTurn }) {
  const accent = accentFor(turn.agent_key);
  return (
    <div
      className="animate-fade-up border-l-2 pl-4"
      style={{ borderColor: accent.hex }}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          className="label-mono font-semibold"
          style={{ color: accent.hex }}
        >
          {turn.display_name}
        </span>
        <span className="label-mono text-readout-dim">·</span>
        <span className="label-mono text-readout-dim">{turn.strategy_label}</span>
        <span className="label-mono text-readout-dim">· R{turn.round}</span>
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-readout">
        {turn.content}
        {turn.streaming && (
          <span
            className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse-dot"
            style={{ backgroundColor: accent.hex }}
          />
        )}
      </p>
    </div>
  );
}
