"use client";

export function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[78%] rounded-bubble rounded-br-md bg-ink px-5 py-3 text-surface shadow-soft">
        <p className="leading-relaxed">{text}</p>
      </div>
    </div>
  );
}

export function FinalReflection({
  text,
  streaming,
}: {
  text: string;
  streaming?: boolean;
}) {
  return (
    <div className="animate-fade-up">
      <p className="label-mono mb-2 text-clay">The reflection delivered to you</p>
      <div className="rounded-card rounded-tl-md border border-paper-2 bg-surface px-6 py-5 shadow-soft">
        <p className="whitespace-pre-wrap font-serif text-[19px] leading-relaxed text-ink">
          {text}
          {streaming && (
            <span className="ml-0.5 inline-block h-5 w-[2px] translate-y-1 animate-pulse-dot bg-clay" />
          )}
        </p>
      </div>
    </div>
  );
}
