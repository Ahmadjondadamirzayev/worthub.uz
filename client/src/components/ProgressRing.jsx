/** Animated SVG progress ring with a percentage label. */
export default function ProgressRing({ value = 0, size = 92, label, color = 'var(--coral)' }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={`${clamped}%`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="track" cx={size / 2} cy={size / 2} r={radius} />
        <circle
          className="value" cx={size / 2} cy={size / 2} r={radius}
          stroke={color}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
        />
      </svg>
      <span>{label ?? `${Math.round(clamped)}%`}</span>
    </div>
  );
}
