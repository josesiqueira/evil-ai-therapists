"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearAdminPassword } from "../lib/api";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/conversations", label: "Conversations" },
  { href: "/admin/prompts", label: "Agent prompts" },
  { href: "/admin/surveys", label: "Surveys" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/data", label: "Data" },
];

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  function signOut() {
    clearAdminPassword();
    router.refresh();
    window.location.reload();
  }

  return (
    <aside className="fixed inset-y-0 left-0 flex w-56 flex-col bg-theater px-4 py-6">
      <div className="px-2">
        <p className="font-serif text-lg font-semibold text-readout-bright">
          Aletheia
        </p>
        <p className="label-mono text-readout-dim">Observation room</p>
      </div>
      <nav className="mt-8 flex-1 space-y-1">
        {LINKS.map((l) => {
          const active =
            l.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-theater-3 text-readout-bright"
                  : "text-readout-dim hover:bg-theater-2 hover:text-readout"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
      <button
        onClick={signOut}
        className="label-mono rounded-lg px-3 py-2 text-left text-readout-dim transition-colors hover:bg-theater-2 hover:text-alert"
      >
        Sign out
      </button>
    </aside>
  );
}
