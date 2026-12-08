import { useId, useMemo, useState } from 'react'

/*
 * Text that catches fire on hover.
 *
 * Layers (all sized in `em`, so the effect scales with the font size):
 *   1. base   – the normal text (resting gradient)
 *   2. heat   – the same text filled with a scrolling fire gradient, lightly
 *               warped by an animated SVG turbulence filter; fades in on hover
 *   3. flames – a blurred, stretched copy with a stronger warp that licks
 *               upward and fades out toward the top
 *   4. embers – sparks that float up while the text is burning
 *
 * Pass the resting look via `className`/`style` (gradient, padding, etc.);
 * every layer reuses them so the glyphs line up exactly. `burning` sets it
 * alight from outside too (e.g. while a nearby button is hovered).
 */
const EMBER_COUNT = 14

export default function BurningText({ children, className = '', style, burning: lit = false }) {
  const [hovered, setHovered] = useState(false)
  const burning = hovered || lit
  const rawId = useId()
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '')
  const flickerId = `burn-flicker-${id}`
  const flameId = `burn-flame-${id}`

  // Stable pseudo-random ember layout (no Math.random during render).
  const embers = useMemo(
    () =>
      Array.from({ length: EMBER_COUNT }, (_, i) => {
        const r = (n) => ((Math.sin((i + 1) * 9301 + n * 49297) + 1) / 2) % 1
        return {
          left: `${8 + r(1) * 84}%`,
          size: `${0.05 + r(2) * 0.07}em`,
          drift: `${(r(3) - 0.5) * 1.2}em`,
          rise: `${0.9 + r(4) * 0.9}em`,
          duration: `${0.9 + r(5) * 0.9}s`,
          delay: `${-r(6) * 1.8}s`,
        }
      }),
    [],
  )

  const layer = `pointer-events-none absolute inset-0 ${className}`

  return (
    <span
      className="burn relative inline-block cursor-default"
      data-burning={burning || undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Filters: animated turbulence drives the heat shimmer and flames */}
      <svg aria-hidden="true" className="absolute h-0 w-0" focusable="false">
        <defs>
          <filter id={flickerId} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.07 0.025"
              numOctaves="2"
              seed="3"
              result="noise"
            >
              <animate
                attributeName="baseFrequency"
                dur="1.6s"
                values="0.07 0.025;0.1 0.035;0.07 0.025"
                repeatCount="indefinite"
              />
            </feTurbulence>
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="3"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
          <filter id={flameId} x="-30%" y="-80%" width="160%" height="200%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.09 0.03"
              numOctaves="3"
              seed="8"
              result="noise"
            >
              <animate
                attributeName="baseFrequency"
                dur="0.9s"
                values="0.09 0.03;0.12 0.045;0.08 0.025;0.09 0.03"
                repeatCount="indefinite"
              />
            </feTurbulence>
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="14"
              xChannelSelector="R"
              yChannelSelector="G"
            >
              <animate
                attributeName="scale"
                dur="1.3s"
                values="12;18;10;12"
                repeatCount="indefinite"
              />
            </feDisplacementMap>
            <feGaussianBlur stdDeviation="0.6" />
          </filter>
        </defs>
      </svg>

      {/* 1. base */}
      <span className={`burn-base relative block ${className}`} style={style}>
        {children}
      </span>

      {/* 3. flames (behind the heated text) */}
      <span
        aria-hidden="true"
        className={`burn-flames ${layer}`}
        style={{ ...style, filter: `url(#${flameId})` }}
      >
        {children}
      </span>

      {/* 2. heat */}
      <span
        aria-hidden="true"
        className={`burn-heat ${layer}`}
        style={{ ...style, filter: `url(#${flickerId})` }}
      >
        {children}
      </span>

      {/* 4. embers */}
      {burning && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0">
          {embers.map((e, i) => (
            <span
              key={i}
              className="burn-ember"
              style={{
                left: e.left,
                width: e.size,
                height: e.size,
                '--drift': e.drift,
                '--rise': e.rise,
                animationDuration: e.duration,
                animationDelay: e.delay,
              }}
            />
          ))}
        </span>
      )}
    </span>
  )
}
