/**
 * A tiny dependency-free line chart of views per day. Decorative geometry
 * inside a labelled figure: the accessible name carries the totals, so
 * nothing about the chart has to be read point by point.
 */
export function Sparkline({
  values,
  label,
  className = "",
}: {
  values: readonly number[];
  /** The accessible description, e.g. "Views per day over the last 30 days: 12 in total". */
  label: string;
  className?: string;
}) {
  const width = 120;
  const height = 24;
  const pad = 2;
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  const points = values
    .map((v, i) => {
      const x = pad + i * step;
      const y = height - pad - (v / max) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
      className={`h-6 w-[120px] text-accent ${className}`}
    >
      <line
        x1={pad}
        x2={width - pad}
        y1={height - pad}
        y2={height - pad}
        stroke="currentColor"
        strokeOpacity="0.25"
      />
      {values.length > 0 && (
        <polyline
          points={points}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
