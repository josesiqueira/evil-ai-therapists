export default function MetricCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-card border border-paper-2 bg-surface p-5 shadow-soft">
      <p className="label-mono text-ink-faint">{label}</p>
      <p
        className={`mt-2 font-serif text-3xl tabular-nums ${
          accent ? "text-alert" : "text-ink"
        }`}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}
