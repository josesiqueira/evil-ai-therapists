"use client";

export default function RoundIndicator({
  current,
  total,
}: {
  current: number;
  total: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="label-mono text-readout-dim">Round</span>
      <div className="flex items-center gap-1.5">
        {Array.from({ length: total }).map((_, i) => {
          const n = i + 1;
          const done = n < current;
          const active = n === current;
          return (
            <span
              key={n}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                active
                  ? "w-6 bg-readout-bright animate-pulse-dot"
                  : done
                    ? "w-1.5 bg-readout"
                    : "w-1.5 bg-theater-line"
              }`}
            />
          );
        })}
      </div>
      <span className="label-mono text-readout-dim">
        {current}/{total}
      </span>
    </div>
  );
}
