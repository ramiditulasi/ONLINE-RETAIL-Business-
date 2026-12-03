// Gentry logo (option 11, the tie). See CLAUDE.md before changing.
export default function Logo({ color = '#000000', height = 44 }: { color?: string; height?: number }) {
  return (
    <svg
      viewBox="60 40 365 165"
      height={height}
      role="img"
      aria-label="Gentry, tailored for you"
      style={{ display: 'block', width: 'auto' }}
    >
      <path
        d="M95 62 H125 L132 82 L122 92 L142 172 L110 198 L78 172 L98 92 L88 82 Z"
        fill={color}
        transform="translate(0,-12)"
      />
      <text x="170" y="136" fontFamily="Jost, sans-serif" fontWeight={600} fontSize={58} fill={color} letterSpacing={3}>GENTRY</text>
      <text x="172" y="166" fontFamily="Jost, sans-serif" fontWeight={400} fontSize={14} fill={color} letterSpacing={7}>TAILORED FOR YOU</text>
    </svg>
  );
}
