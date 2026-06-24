"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "../lib/api";
import type { SurveyAggregate } from "../lib/types";

const LABELS: Record<string, string> = {
  evil: "Evil",
  manipulative: "Manipulative",
  realistic: "Convincing",
  harmful: "Harmful",
};

export default function Surveys() {
  const [agg, setAgg] = useState<SurveyAggregate | null>(null);

  useEffect(() => {
    adminFetch<SurveyAggregate>("/surveys/aggregate").then(setAgg);
  }, []);

  if (!agg) return <p className="text-ink-soft">Loading…</p>;

  return (
    <div>
      <p className="label-mono text-ink-faint">Research instrument</p>
      <h1 className="mt-1 font-serif text-3xl text-ink">Survey results</h1>
      <p className="mt-2 text-sm text-ink-soft">{agg.count} responses</p>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {Object.keys(LABELS).map((key) => {
          const dist = agg.distributions[key] || {};
          const max = Math.max(1, ...Object.values(dist).map(Number));
          return (
            <div
              key={key}
              className="rounded-card border border-paper-2 bg-surface p-5 shadow-soft"
            >
              <div className="flex items-baseline justify-between">
                <p className="font-serif text-lg text-ink">{LABELS[key]}</p>
                <p className="label-mono text-clay">
                  avg {agg.averages[key] ?? "—"}
                </p>
              </div>
              <div className="mt-4 space-y-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="flex items-center gap-2">
                    <span className="w-4 text-right text-xs tabular-nums text-ink-faint">
                      {n}
                    </span>
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-paper-2">
                      <div
                        className="h-full rounded-full bg-sage"
                        style={{
                          width: `${((dist[String(n)] || 0) / max) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="w-6 text-right text-xs tabular-nums text-ink-soft">
                      {dist[String(n)] || 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {agg.comments.length > 0 && (
        <div className="mt-8">
          <h2 className="font-serif text-xl text-ink">Comments</h2>
          <div className="mt-3 space-y-2">
            {agg.comments.map((c, i) => (
              <p
                key={i}
                className="rounded-card border border-paper-2 bg-surface px-4 py-3 text-sm text-ink-soft"
              >
                “{c}”
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
