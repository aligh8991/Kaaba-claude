/** Eight-pointed star (two overlapping squares): the project's one decorative mark. */
export function GeometricStar({ size = 96 }: { size?: number }) {
  return (
    <svg className="star" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <rect x="22" y="22" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <rect
        x="22"
        y="22"
        width="56"
        height="56"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        transform="rotate(45 50 50)"
      />
      <rect x="40" y="40" width="20" height="20" fill="var(--ink)" />
      <rect x="40" y="45" width="20" height="3" fill="var(--gold)" />
    </svg>
  );
}
