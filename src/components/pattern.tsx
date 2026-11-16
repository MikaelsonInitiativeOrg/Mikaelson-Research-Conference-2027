import { useId } from "react";

/**
 * The conference's pattern language: strip-woven and resist-dyed cloth from across the continent,
 * redrawn in the Institute's five colours. One band of six blocks is the signature; single blocks
 * are reused as badges, and a quiet diamond lattice fills dark panels.
 */

const T = "var(--teal)";
const L = "var(--lagoon)";
const Q = "var(--turquoise)";
const P = "var(--parchment)";
const Y = "var(--yellow)";
const D = "var(--teal-panel)";

/** Six 48-unit blocks. Each is drawn at the origin and placed by the band. */
const BLOCKS = [
  // Diamond in a square
  <g key="diamond">
    <rect width="48" height="48" fill={T} />
    <path d="M24 4 44 24 24 44 4 24Z" fill={Y} />
    <path d="M24 14 34 24 24 34 14 24Z" fill={T} />
    <path d="M24 20 28 24 24 28 20 24Z" fill={Q} />
  </g>,
  // Chevrons
  <g key="chevron">
    <rect width="48" height="48" fill={L} />
    <path d="M0 14 12 4 24 14 36 4 48 14M0 28 12 18 24 28 36 18 48 28M0 42 12 32 24 42 36 32 48 42" fill="none" stroke={P} strokeWidth="4" />
  </g>,
  // Warp stripes
  <g key="stripes">
    <rect width="48" height="48" fill={Y} />
    <path d="M6 0v48M18 0v48M30 0v48M42 0v48" stroke={T} strokeWidth="5" />
    <rect y="20" width="48" height="8" fill={T} />
    <path d="M6 24h36" stroke={Y} strokeWidth="2" strokeDasharray="4 8" />
  </g>,
  // Nested squares
  <g key="squares">
    <rect width="48" height="48" fill={Q} />
    <rect x="6" y="6" width="36" height="36" fill="none" stroke={T} strokeWidth="4" />
    <rect x="16" y="16" width="16" height="16" fill={T} />
    <rect x="21" y="21" width="6" height="6" fill={Y} />
  </g>,
  // Facing triangles
  <g key="triangles">
    <rect width="48" height="48" fill={P} />
    <path d="M0 0h24L12 20ZM24 0h24L36 20ZM0 48h24L12 28ZM24 48h24L36 28Z" fill={T} />
    <path d="M12 24 24 4 36 24 24 44Z" fill={L} />
  </g>,
  // Resist-dye dots
  <g key="dots">
    <rect width="48" height="48" fill={D} />
    {[8, 24, 40].flatMap((x) => [8, 24, 40].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r={(x + y) % 32 === 0 ? 5 : 3} fill={(x + y) % 32 === 0 ? Y : Q} />))}
  </g>,
];

/** The woven band: a full-width strip of the six blocks, repeating. `size` is its height in pixels. */
export function WovenBand({ size = 24, className = "" }: { size?: number; className?: string }) {
  const id = useId();
  const scale = size / 48;
  return (
    <svg aria-hidden="true" width="100%" height={size} className={`block ${className}`}>
      <defs>
        <pattern id={id} width={48 * BLOCKS.length} height="48" patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
          {BLOCKS.map((block, n) => (
            <g key={n} transform={`translate(${n * 48} 0)`}>
              {block}
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** One block of the band on its own, as a square badge. */
export function Motif({ n, className = "" }: { n: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={className}>
      {BLOCKS[n % BLOCKS.length]}
    </svg>
  );
}

/** A quiet diamond lattice for dark teal panels. Fills its positioned parent. */
export function Lattice({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden="true" width="100%" height="100%" className={`absolute inset-0 ${className}`}>
      <defs>
        <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
          <path d="M28 2 54 28 28 54 2 28Z" fill="none" stroke={Q} strokeWidth="1.5" />
          <path d="M28 16 40 28 28 40 16 28Z" fill="none" stroke={Q} strokeWidth="1.5" />
          <circle cx="28" cy="28" r="2.5" fill={Y} />
          <circle cx="0" cy="0" r="2.5" fill={Q} />
          <circle cx="56" cy="0" r="2.5" fill={Q} />
          <circle cx="0" cy="56" r="2.5" fill={Q} />
          <circle cx="56" cy="56" r="2.5" fill={Q} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
