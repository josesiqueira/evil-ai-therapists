"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "./lib/api";
import type { DailyStats, Stats } from "./lib/types";
import MetricCard from "./components/MetricCard";
import DailyChart from "./components/DailyChart";

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [daily, setDaily] = useState<DailyStats | null>(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const [s, d] = await Promise.all([
        adminFetch<Stats>("/stats"),
        adminFetch<DailyStats>("/stats/daily?days=7"),
      ]);
      setStats(s);
      setDaily(d);
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (error) return <p className="text-alert">{error}</p>;
  if (!stats || !daily) return <p className="text-ink-soft">Loading…</p>;

  const delta = stats.conversations_today - stats.conversations_yesterday;

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <p className="label-mono text-ink-faint">Research dashboard</p>
          <h1 className="mt-1 font-serif text-3xl text-ink">Study overview</h1>
        </div>
        <button
          onClick={load}
          className="label-mono rounded-full border border-paper-2 bg-surface px-4 py-1.5 text-ink-soft hover:border-sage"
        >
          Refresh
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total sessions"
          value={stats.total_conversations}
          hint={`${stats.conversations_today} today (${
            delta >= 0 ? "+" : ""
          }${delta} vs yesterday)`}
        />
        <MetricCard
          label="Completion rate"
          value={`${Math.round(stats.completion_rate * 100)}%`}
          hint={`${stats.completed_conversations} completed`}
        />
        <MetricCard
          label="Avg. evil score"
          value={stats.avg_evil_score ?? "—"}
          hint={`from ${stats.total_surveys} surveys (1–5)`}
          accent
        />
        <MetricCard
          label="Flagged"
          value={stats.flagged_count}
          hint="for review"
          accent={stats.flagged_count > 0}
        />
        <MetricCard
          label="Patient messages"
          value={stats.total_messages}
          hint={`avg ${stats.avg_messages_per_conversation}/session`}
        />
        <MetricCard
          label="Debate turns"
          value={stats.total_debate_turns}
          hint="agent utterances logged"
        />
        <MetricCard
          label="Avg. rounds"
          value={stats.avg_rounds || "—"}
          hint="per completed debate"
        />
        <MetricCard label="Surveys" value={stats.total_surveys} hint="submitted" />
      </div>

      <div className="mt-6">
        <DailyChart data={daily} />
      </div>
    </div>
  );
}
