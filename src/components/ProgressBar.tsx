interface Props {
  fraction: number; // 0..1
  colorClass?: string;
}

export function ProgressBar({ fraction, colorClass = "bg-cyan-500" }: Props) {
  const pct = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
  return (
    <div className="h-2 w-full rounded-full bg-slate-200/70 overflow-hidden">
      <div
        className={`h-full rounded-full ${colorClass} transition-all duration-500`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
