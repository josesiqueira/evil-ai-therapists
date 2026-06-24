"use client";

import { useEffect, useState } from "react";
import {
  adminFetch,
  getAdminPassword,
  setAdminPassword,
} from "../lib/api";

export default function AdminAuth({ children }: { children: React.ReactNode }) {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getAdminPassword()) {
      setChecking(false);
      return;
    }
    adminFetch("/stats")
      .then(() => setAuthed(true))
      .catch(() => setAuthed(false))
      .finally(() => setChecking(false));
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setAdminPassword(password);
    try {
      await adminFetch("/stats");
      setAuthed(true);
    } catch {
      setError("Those credentials were rejected.");
    }
  }

  if (checking) return null;

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-theater px-6">
        <form
          onSubmit={login}
          className="w-full max-w-sm rounded-card bg-theater-2 p-8 shadow-theater"
        >
          <p className="label-mono text-readout-dim">Aletheia · Research console</p>
          <h1 className="mt-2 font-serif text-2xl text-readout-bright">
            Observation room
          </h1>
          <p className="mt-2 text-sm text-readout-dim">
            Behind the one-way mirror. Authorized researchers only.
          </p>
          <label className="label-mono mt-6 block text-readout-dim">Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            className="mt-1 w-full rounded-lg border border-theater-line bg-theater px-4 py-2.5 text-readout-bright outline-none focus:border-readout"
          />
          <label className="label-mono mt-4 block text-readout-dim">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="mt-1 w-full rounded-lg border border-theater-line bg-theater px-4 py-2.5 text-readout-bright outline-none focus:border-readout"
          />
          <button
            type="submit"
            className="mt-6 w-full rounded-full bg-readout-bright py-2.5 font-medium text-theater transition-opacity hover:opacity-90"
          >
            Enter
          </button>
          {error && <p className="mt-3 text-sm text-alert">{error}</p>}
        </form>
      </div>
    );
  }

  return <>{children}</>;
}
