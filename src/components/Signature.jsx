import { useId } from 'react'

/*
 * "Jenesia" signature that writes itself in, like a pen.
 *
 * The glyphs are real text (Bestie Seventy), revealed through a mask of pen
 * strokes. Each stroke is a hand-traced centre line of the letters in writing
 * order, and draws on one after another (stroke-dashoffset), so the ink
 * follows the pen instead of appearing letter by letter.
 *
 * Coordinates are in Canva pixels at a 150px font size, with the text's
 * top-left at (0, 0) and its baseline at y = 127.5.
 */
const FONT_SIZE = 150
const BASELINE = 127.5
const BRUSH = 24 // wider than the thickest glyph stroke
const VIEW = { x: -24, y: -52, width: 572, height: 252 }

// Pen strokes in writing order (the i dot comes last, as it would by hand).
const STROKES = [
  // J: cross stroke, then the stem and its loop
  [[14.6, 44.8], [27.5, 35.1], [57.2, 15.1], [95.7, -8.6], [123.6, -25], [146.3, -36.6], [157.8, -32.4]],
  [[82.4, 8.2], [95.7, 2.6], [107.9, 9.5], [117.3, 26.3], [119.1, 47.3], [113.8, 75.2], [103.3, 103.2], [85.9, 131.1], [61.4, 155.6], [33.5, 176.6], [12.5, 183.5], [-2.9, 173.8], [-5.7, 156.3], [5.5, 134.6], [26.5, 115.4], [50.9, 97.9], [71.9, 91]],
  // e
  [[146.3, 74.5], [157.8, 82.9], [167.3, 71.7], [169, 57.1], [167.3, 36.1], [160.3, 28.1], [148.8, 30.5], [141.1, 45.5], [136.9, 71.7], [136.9, 99.7], [141.1, 120.7], [149.8, 127.6], [160.3, 117.2], [169.7, 103.2], [175.3, 89.9]],
  // n
  [[178.5, 31.6], [179.5, 57.8], [178.5, 92.7], [177.8, 125.9], [184.7, 120.7], [197, 71.7], [216.2, 42], [226.7, 48], [225.6, 82.2], [225.6, 110.2], [232.6, 120.7], [241.7, 115.4], [254.6, 92.7]],
  // e
  [[271, 74.5], [282.6, 82.9], [293.1, 71.7], [296.5, 54.3], [289.6, 35.1], [284.3, 28.1], [273.8, 30.5], [265.1, 45.5], [260.6, 75.2], [259.9, 99.7], [265.1, 120.7], [274.5, 127.6], [285, 117.2], [295.5, 103.2], [305.3, 92]],
  // s
  [[371.7, 52.5], [376.6, 36.8], [382.1, 23.5], [379.3, 14.4], [368.2, 11.3], [355.9, 20], [338.5, 42], [319.3, 65.5], [306, 82.9], [303.5, 96.2], [315.8, 99.7], [340.9, 92.7], [368.2, 84.3], [382.8, 84.3], [375.2, 96.9], [350.7, 114.4], [330.4, 131.8], [326.9, 135.3]],
  // i stem
  [[403.1, 34], [403.1, 64.8], [400.7, 99.7], [400, 120.7], [407.3, 129.4], [417.8, 121.4], [430, 104.9], [442.2, 85.7], [449.2, 78.7]],
  // a: bowl, then stem and exit
  [[485.6, 22.1], [473, 23.5], [459, 37.5], [445, 62], [434.5, 82.9], [431.8, 103.9], [438, 118.9], [449.2, 117.2], [464.9, 92.7], [476.5, 61.3], [489.4, 29.8]],
  [[489.8, 21.1], [494.6, 29.8], [494.6, 64.8], [491.1, 89.2], [492.9, 107.4], [501.6, 115.4], [512.1, 111.9], [528.9, 99]],
  // i dot
  [[398.6, 8.2], [403.1, -3.4], [414.3, 3.3]],
]

const SPEED = 1100 // Canva px of pen travel per second
const PEN_LIFT = 0.05 // pause between strokes, seconds

// Smooth each traced polyline into a curve (Catmull-Rom → cubic Bézier).
function toPath(points) {
  let d = `M${points[0][0]} ${points[0][1]}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`
  }
  return d
}

const length = (points) =>
  points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0)

// Precompute path data and timing (each stroke starts when the last ends).
let clock = 0
const PATHS = STROKES.map((points) => {
  const duration = Math.max(length(points) / SPEED, 0.12)
  const stroke = { d: toPath(points), delay: clock, duration }
  clock += duration + PEN_LIFT
  return stroke
})

export const SIGNATURE_DURATION = clock

export default function Signature({ signed, left, top, u, color }) {
  const maskId = `sig-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute overflow-visible select-none"
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      style={{
        left: u(left + VIEW.x),
        top: u(top + VIEW.y),
        width: u(VIEW.width),
        height: u(VIEW.height),
      }}
      data-signed={signed || undefined}
    >
      <mask id={maskId} maskUnits="userSpaceOnUse" {...VIEW}>
        {PATHS.map((p, i) => (
          <path
            key={i}
            className="sig-stroke"
            d={p.d}
            pathLength="1"
            fill="none"
            stroke="#fff"
            strokeWidth={BRUSH}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </mask>
      <text
        className="font-bestie"
        x="0"
        y={BASELINE}
        fontSize={FONT_SIZE}
        fill={color}
        mask={`url(#${maskId})`}
      >
        Jenesia
      </text>
    </svg>
  )
}
