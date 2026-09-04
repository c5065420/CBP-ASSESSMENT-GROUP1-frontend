interface KpiProps {
  /** Number shown in display font — pass as the already-formatted string. */
  value: string;
  label: string;
  /** CSS colour for the accent bar + number, e.g. "var(--safe)". */
  accent?: string;
  /** Optional corner note (mono, muted). */
  note?: string;
  className?: string;
}

/**
 * Kpi — ports the .kpi styles from coldline_prototype.html (lines 98-102):
 * accent left bar, big display-font number, label, optional corner note.
 */
export default function Kpi({
  value,
  label,
  accent = "var(--muted)",
  note,
  className = "",
}: KpiProps) {
  return (
    <section
      className={`relative overflow-hidden rounded-[10px] border border-line bg-surface p-[22px] ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute bottom-0 left-0 top-0 w-[3px]"
        style={{ backgroundColor: accent }}
      />
      <div
        className="font-display text-[34px] font-bold leading-none"
        style={{ color: accent }}
      >
        {value}
      </div>
      <div className="mt-2 text-[12px] font-semibold text-text">{label}</div>
      {note && (
        <span className="absolute right-5 top-[18px] font-mono text-[10px] text-muted">
          {note}
        </span>
      )}
    </section>
  );
}

/*
 * Example:
 *   <Kpi value="4" label="Active shipments" accent="var(--safe)" note="in band" />
 */
