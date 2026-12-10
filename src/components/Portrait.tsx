/** Background colours, dark enough that the light initials stay readable. */
const COLORS = ['#7f1d1d', '#14532d', '#1e3a8a', '#854d0e', '#581c87', '#155e75', '#3f3f46', '#831843']

/** A small, stable hash (FNV-1a), so the same suspect always gets the same portrait. */
function hash(text: string): number {
  let value = 2166136261
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619)
  // Mix the bits, so that similar seeds do not get similar features.
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b)
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35)
  return (value ^ (value >>> 16)) >>> 0
}

/** Picks one item, using a different part of the hash for each feature. */
function pick<T>(items: T[], seed: string, feature: string): T {
  return items[hash(seed + ':' + feature) % items.length]
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

const SKIN = '#1c1917'
const DETAIL = '#0c0a09'

/** Hair or a hat on top of the head. */
const HEADWEAR = [
  // Fedora
  <g key="fedora" fill={DETAIL}>
    <rect x="16" y="17" width="32" height="3" rx="1.5" />
    <path d="M22 18 L24 8 Q32 5 40 8 L42 18 Z" />
  </g>,
  // Short hair
  <path key="short" fill={DETAIL} d="M21 22 Q21 10 32 10 Q43 10 43 22 Q38 15 32 15 Q26 15 21 22 Z" />,
  // Long hair
  <path key="long" fill={DETAIL} d="M20 36 Q18 10 32 10 Q46 10 44 36 L40 36 Q42 18 32 16 Q22 18 24 36 Z" />,
  // Bun
  <g key="bun" fill={DETAIL}>
    <circle cx="32" cy="9" r="4.5" />
    <path d="M21 22 Q21 11 32 11 Q43 11 43 22 Q38 16 32 16 Q26 16 21 22 Z" />
  </g>,
]

/** Something on the face. */
const FACEWEAR = [
  null,
  null,
  // Round glasses
  <g key="glasses" fill="none" stroke="#a8a29e" strokeWidth="1.2">
    <circle cx="27.5" cy="25" r="3" />
    <circle cx="36.5" cy="25" r="3" />
    <path d="M30.5 25 H33.5" />
  </g>,
  // Monocle
  <g key="monocle" fill="none" stroke="#d6b26e" strokeWidth="1.2">
    <circle cx="36.5" cy="25" r="3" />
    <path d="M39 27 Q41 33 39 38" />
  </g>,
]

/** Something at the neck. */
const NECKWEAR = [
  // Tie
  <path key="tie" fill={DETAIL} d="M30.5 40 L33.5 40 L34.5 49 L32 52 L29.5 49 Z" />,
  // Bow tie
  <path key="bow" fill={DETAIL} d="M27 42 L32 44.5 L37 42 L37 48 L32 45.5 L27 48 Z" />,
  // Pearl necklace
  <g key="pearls" fill="#e7e5e4">
    {[24, 28, 32, 36, 40].map((x, i) => (
      <circle key={x} cx={x} cy={i === 0 || i === 4 ? 42 : i === 2 ? 45 : 44} r="1.2" />
    ))}
  </g>,
  null,
]

type PortraitProps = {
  /** What the portrait is built from: the same seed always gives the same face. */
  seed: string
  /** The suspect's place in the case, so that suspects in one case never share a colour. */
  index?: number
  name: string
  size?: number
  className?: string
}

/**
 * A noir-style silhouette drawn in code, so every suspect gets one, including
 * those in the daily case that Claude writes. It is decorative: the name is
 * always shown next to it, so screen readers skip it.
 */
export function Portrait({ seed, index, name, size = 64, className = '' }: PortraitProps) {
  const color = index === undefined ? pick(COLORS, seed, 'color') : COLORS[index % COLORS.length]
  const headwear = pick(HEADWEAR, seed, 'head')
  const facewear = pick(FACEWEAR, seed, 'face')
  const neckwear = pick(NECKWEAR, seed, 'neck')

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 rounded-lg ${className}`}
    >
      <rect width="64" height="64" fill={color} />
      {/* A soft light behind the head, like a lamp in an interrogation room */}
      <circle cx="32" cy="24" r="20" fill="#fff" opacity="0.08" />
      {/* Shoulders and head */}
      <path fill={SKIN} d="M8 64 Q8 44 24 40 L40 40 Q56 44 56 64 Z" />
      <rect x="28" y="32" width="8" height="10" fill={SKIN} />
      <ellipse cx="32" cy="24" rx="10" ry="12" fill={SKIN} />
      {headwear}
      {facewear}
      {neckwear}
      <text
        x="32"
        y="60"
        textAnchor="middle"
        fontSize="7"
        fontWeight="700"
        letterSpacing="1"
        fill="#e7e5e4"
        opacity="0.85"
      >
        {initials(name)}
      </text>
    </svg>
  )
}
