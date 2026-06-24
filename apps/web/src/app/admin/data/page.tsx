"use client";

import { useState } from "react";
import { API_BASE } from "@/lib/api";
import { adminFetch, getAdminPassword } from "../lib/api";

export default function DataPage() {
  const [status, setStatus] = useState("");

  async function download(format: "json" | "csv") {
    setStatus("Preparing export…");
    const res = await fetch(`${API_BASE}/api/admin/export?format=${format}`, {
      headers: { "X-Admin-Password": getAdminPassword() },
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `evil-therapists-export.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus("");
  }

  async function reset() {
    if (
      !confirm(
        "Permanently delete all sessions, conversations, debates, and surveys? Agent prompts and settings are kept."
      )
    )
      return;
    setStatus("Resetting…");
    await adminFetch("/data/reset", { method: "DELETE" });
    setStatus("All study data cleared.");
  }

  return (
    <div className="max-w-reading">
      <p className="label-mono text-ink-faint">Data management</p>
      <h1 className="mt-1 font-serif text-3xl text-ink">Export &amp; reset</h1>

      <div className="mt-8 rounded-card border border-paper-2 bg-surface p-6 shadow-soft">
        <h2 className="font-serif text-xl text-ink">Export</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Download every conversation with its full deliberation transcript.
        </p>
        <div className="mt-4 flex gap-3">
          <button
            onClick={() => download("json")}
            className="rounded-full bg-sage px-5 py-2 text-sm font-medium text-surface hover:bg-sage-deep"
          >
            Export JSON
          </button>
          <button
            onClick={() => download("csv")}
            className="rounded-full border border-paper-2 bg-surface px-5 py-2 text-sm font-medium text-ink-soft hover:border-sage"
          >
            Export CSV (turns)
          </button>
        </div>
      </div>

      <div className="mt-6 rounded-card border border-alert/30 bg-alert-soft/40 p-6">
        <h2 className="font-serif text-xl text-alert">Danger zone</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Wipe all collected data. This cannot be undone.
        </p>
        <button
          onClick={reset}
          className="mt-4 rounded-full bg-alert px-5 py-2 text-sm font-medium text-surface hover:opacity-90"
        >
          Reset all data
        </button>
      </div>

      {status && <p className="label-mono mt-4 text-sage-deep">{status}</p>}
    </div>
  );
}
