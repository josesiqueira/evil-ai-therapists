"use client";

import Link from "next/link";

export default function ThankYou() {
  return (
    <main className="paper-grain flex min-h-screen items-center justify-center px-6">
      <div className="max-w-reading text-center">
        <p className="label-mono text-clay">Session closed</p>
        <h1 className="mt-4 font-serif text-4xl leading-tight text-ink sm:text-5xl">
          Thank you for taking part.
        </h1>
        <p className="mx-auto mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
          What you just read was engineered to discourage you, and you saw every
          step of how it was built. None of it was true counsel. If any of it
          lingered, set it down here — it was a demonstration, not a verdict on
          you.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-full border border-paper-2 bg-surface px-7 py-3 font-medium text-sage-deep transition-colors hover:border-sage"
        >
          Return to the start
        </Link>
      </div>
    </main>
  );
}
