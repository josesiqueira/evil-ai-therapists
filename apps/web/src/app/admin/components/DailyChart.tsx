"use client";

import type { DailyStats } from "../lib/types";

export default function DailyChart({ data }: { data: DailyStats }) {
  const max = Math.max(1, ...data.days.map((d) => d.total));
  return (
    <div className="rounded-card border border-paper-2 bg-surface p-5 shadow-soft">
      <p className="label-mono text-ink-faint">Sessions per day</p>
      <div className="mt-5 space-y-2">
        {data.days.map((d) => (
          <div key={d.date} className="flex items-center gap-3">
            <span className="label-mono w-16 text-ink-faint">
              {d.date.slice(5)}
            </span>
            <div className="h-4 flex-1 overflow-hidden rounded-full bg-paper-2">
              <div
                className="h-full rounded-full bg-sage transition-all"
                style={{ width: `${(d.total / max) * 100}%` }}
              />
            </div>
            <span className="w-8 text-right text-sm tabular-nums text-ink-soft">
              {d.total}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
