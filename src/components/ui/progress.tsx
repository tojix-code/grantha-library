/**
 * Reading/quiz progress bar in the shadcn/ui Progress style, with the
 * ARIA progressbar role so screen readers announce the percentage.
 */
export default function Progress({
  value,
  label,
  style,
}: {
  value: number;
  label?: string;
  style?: React.CSSProperties;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className="progress-bar"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `${pct}% complete`}
      style={style}
    >
      <div style={{ width: `${pct}%` }} />
    </div>
  );
}
