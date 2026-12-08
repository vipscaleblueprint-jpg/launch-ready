import { useId, useImperativeHandle, useMemo, useRef } from 'react'

/*
 * The red string of fate: a solid red cord ending in a little knot with a
 * frayed tassel. It grows along its path as you scroll: the parent calls
 * `reveal(tipY)` and the cord is drawn only up to that length (tassel at its
 * end), so it lengthens and shortens as one piece. It follows the scroll
 * exactly, with no easing or sway, so it stops the moment scrolling stops.
 *
 * `points` are in the SVG's units (Canva px); the SVG covers x 0–1920 and
 * y `top`–`bottom`, positioned by the parent with `style`. `clip` ([y0, y1])
 * draws only that band of it.
 */
const SEGMENT_SAMPLES = 10 // polyline points per curve segment
const RED = '#de1a24'
const WIDTH = 5 // cord thickness
// Tassel at the free end: a knot, then frayed strands fanning out.
const KNOT = { length: 4.5, width: 8.5 }
const STRANDS = [
  // angle off the cord (deg), length
  [-30, 15], [-24, 19], [-17, 22], [-10, 24], [-4, 26], [2, 25],
  [8, 26], [14, 23], [20, 21], [26, 18], [31, 14],
]
const SPREAD = 31 // widest strand angle
const FLARE = { length: 8, angle: 24 } // solid flared base of the tassel
const TIP_SPAN = 12 // the tassel points along this last stretch of cord

// Catmull-Rom spline through the points, as a polyline.
function splinePoints(points) {
  const out = [points[0]]
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    for (let k = 1; k <= SEGMENT_SAMPLES; k++) {
      const t = k / SEGMENT_SAMPLES
      const t2 = t * t
      const t3 = t2 * t
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ])
    }
  }
  return out
}

function lengths(line) {
  const acc = [0]
  for (let i = 1; i < line.length; i++) {
    acc.push(acc[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  }
  return acc
}

// Point and unit tangent at arc length `s` (searching on from `hint`).
function at(line, acc, s, hint = 0) {
  let i = hint
  while (i < acc.length - 2 && acc[i + 1] < s) i++
  const a = line[i]
  const b = line[i + 1]
  const seg = acc[i + 1] - acc[i] || 1
  const t = Math.min(1, Math.max(0, (s - acc[i]) / seg))
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, tx: (b[0] - a[0]) / seg, ty: (b[1] - a[1]) / seg, i }
}

const f = (n) => n.toFixed(1)

// The cord from the start to `length`, and the tassel at its end.
function cord(line, acc, length) {
  if (length < 1) return { body: '', knot: '', strands: '' }
  // Body: the polyline up to `length`.
  let body = `M${f(line[0][0])} ${f(line[0][1])}`
  let i = 1
  for (; i < line.length && acc[i] < length; i++) body += `L${f(line[i][0])} ${f(line[i][1])}`
  const end = at(line, acc, length, Math.max(0, i - 2))
  body += `L${f(end.x)} ${f(end.y)}`

  // Direction of the tip, taken over its last stretch (not the single tiny
  // segment it ends in, which would make the tassel jump as it grows).
  const back = at(line, acc, Math.max(0, length - TIP_SPAN))
  const span = Math.hypot(end.x - back.x, end.y - back.y)
  const tx = span > 0.5 ? (end.x - back.x) / span : end.tx
  const ty = span > 0.5 ? (end.y - back.y) / span : end.ty
  const { x, y } = end

  // Knot: a short band, a little wider than the cord.
  const nx = -ty
  const ny = tx
  const kw = KNOT.width / 2
  const kl = KNOT.length
  const knot =
    `M${f(x + nx * kw - tx * 1)} ${f(y + ny * kw - ty * 1)}` +
    `L${f(x + nx * kw + tx * kl)} ${f(y + ny * kw + ty * kl)}` +
    `L${f(x - nx * kw + tx * kl)} ${f(y - ny * kw + ty * kl)}` +
    `L${f(x - nx * kw - tx * 1)} ${f(y - ny * kw - ty * 1)}Z`

  // Tassel: a solid flared base, then strands fanning out from it, each
  // with a slight curl.
  const bx = x + tx * kl
  const by = y + ty * kl
  const dir = (deg) => {
    const a = (deg * Math.PI) / 180
    return [tx * Math.cos(a) - ty * Math.sin(a), tx * Math.sin(a) + ty * Math.cos(a)]
  }
  const [lx, ly] = dir(-FLARE.angle)
  const [rx, ry] = dir(FLARE.angle)
  const fw = kw - 0.5
  const flare =
    `M${f(bx - nx * fw)} ${f(by - ny * fw)}` +
    `L${f(bx - nx * fw + lx * FLARE.length)} ${f(by - ny * fw + ly * FLARE.length)}` +
    `Q${f(bx + tx * (FLARE.length + 3))} ${f(by + ty * (FLARE.length + 3))} ` +
    `${f(bx + nx * fw + rx * FLARE.length)} ${f(by + ny * fw + ry * FLARE.length)}` +
    `L${f(bx + nx * fw)} ${f(by + ny * fw)}Z`
  let strands = ''
  STRANDS.forEach(([deg, len], k) => {
    const a = (deg * Math.PI) / 180
    const dx = tx * Math.cos(a) - ty * Math.sin(a)
    const dy = tx * Math.sin(a) + ty * Math.cos(a)
    const sx = bx + nx * (deg / SPREAD) * (kw - 1.5)
    const sy = by + ny * (deg / SPREAD) * (kw - 1.5)
    const curl = k % 2 ? 1.5 : -1.5
    strands +=
      `M${f(sx)} ${f(sy)}` +
      `Q${f(sx + dx * len * 0.55 + nx * curl)} ${f(sy + dy * len * 0.55 + ny * curl)} ` +
      `${f(sx + dx * len)} ${f(sy + dy * len)}`
  })
  return { body, knot: knot + flare, strands }
}

export default function RedString({ points, top, bottom, clip, style, ref }) {
  const clipId = `string-clip-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const bodyRef = useRef(null)
  const knotRef = useRef(null)
  const strandsRef = useRef(null)

  const shape = useMemo(() => {
    const line = splinePoints(points)
    return { line, acc: lengths(line) }
  }, [points])

  useImperativeHandle(ref, () => ({
    // Grow the cord as the anchor moves from artboard y `top` to `bottom`:
    // a steady share of its length per pixel scrolled (no jumps where the
    // cord loops back on itself).
    reveal(tipY) {
      const { line, acc } = shape
      const fraction = Math.min(1, Math.max(0, (tipY - top) / (bottom - top)))
      const { body, knot, strands } = cord(line, acc, fraction * acc[acc.length - 1])
      bodyRef.current?.setAttribute('d', body)
      knotRef.current?.setAttribute('d', knot)
      strandsRef.current?.setAttribute('d', strands)
    },
  }), [shape, top, bottom])

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 ${top} 1920 ${bottom - top}`}
      className="pointer-events-none absolute left-0 overflow-visible"
      style={style}
    >
      {clip && (
        <defs>
          <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
            <rect x="-100" y={clip[0]} width="2120" height={clip[1] - clip[0]} />
          </clipPath>
        </defs>
      )}
      <g clipPath={clip ? `url(#${clipId})` : undefined}>
        <g stroke={RED} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path ref={bodyRef} strokeWidth={WIDTH} />
          <path ref={strandsRef} strokeWidth="2" />
        </g>
        <path ref={knotRef} fill={RED} />
      </g>
    </svg>
  )
}
