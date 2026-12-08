import { useImperativeHandle, useMemo, useRef } from 'react'

/*
 * A thick, glossy red rope that grows along its path. The parent calls
 * `grow(fraction)` (0–1) from its scroll handler, and the rope is drawn up to
 * that share of its length, so it follows the scroll exactly.
 *
 * Built from stacked strokes of the same path: a soft drop shadow, the solid
 * red body, then a soft offset highlight that makes it read as round and
 * shiny. `points` are in the SVG's units (Canva px).
 */
const WIDTH = 12 // rope thickness
const LAYERS = [
  // soft drop shadow on the floor under the rope
  { stroke: 'rgba(70, 0, 0, 0.4)', width: WIDTH + 3, dx: 0, dy: 9, blur: true },
  { stroke: '#d81f2b', width: WIDTH, dx: 0, dy: 0 }, // body: one solid red, no edge
  { stroke: 'rgba(255, 225, 225, 0.45)', width: 2.4, dx: -0.5, dy: -2.8 }, // soft shine
]

// Catmull-Rom → cubic Bézier, for a smooth curve through the points.
function smoothPath(points) {
  let d = `M${points[0][0]} ${points[0][1]}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    d +=
      `C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ` +
      `${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`
  }
  return d
}

export default function GlossyRope({ points, id, viewBox, className, style, ref }) {
  const groupRef = useRef(null)
  const d = useMemo(() => smoothPath(points), [points])

  useImperativeHandle(ref, () => ({
    grow(fraction) {
      const g = groupRef.current
      if (!g) return
      const f = Math.min(1, Math.max(0, fraction))
      // Nothing at all at 0 (a zero-length dash would still show a round cap).
      g.style.visibility = f > 0.001 ? 'visible' : 'hidden'
      for (const path of g.children) path.style.strokeDasharray = `${f} 2`
    },
    // How far along the rope (0–1) it first reaches artboard x `x`.
    fractionAtX(x) {
      const path = groupRef.current?.children[1]
      if (!path) return 1
      const total = path.getTotalLength()
      const STEPS = 400
      for (let i = 0; i <= STEPS; i++) {
        if (path.getPointAtLength((total * i) / STEPS).x >= x) return i / STEPS
      }
      return 1
    },
  }), [])

  return (
    <svg aria-hidden="true" viewBox={viewBox} className={className} style={style}>
      <defs>
        <filter id={`${id}-shadow`} x="-5%" y="-20%" width="110%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <g ref={groupRef} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ visibility: 'hidden' }}>
        {LAYERS.map((layer, i) => (
          <path
            key={i}
            d={d}
            pathLength="1"
            stroke={layer.stroke}
            strokeWidth={layer.width}
            strokeDasharray="0 2"
            transform={layer.dx || layer.dy ? `translate(${layer.dx} ${layer.dy})` : undefined}
            filter={layer.blur ? `url(#${id}-shadow)` : undefined}
          />
        ))}
      </g>
    </svg>
  )
}
