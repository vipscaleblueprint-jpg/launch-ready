import { useEffect, useMemo, useRef } from 'react'

/*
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

export default function GlossyRope({ points, anchor, occlusion, id, viewBox, className }) {
  const groupRef = useRef(null)
  const hitRef = useRef(null)
  const d = useMemo(() => smoothPath(points), [points])

  useEffect(() => {
    const hit = hitRef.current
    const layers = groupRef.current.children
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const displacement = { x: 0, y: 0 }
    const velocity = { x: 0, y: 0 }
    const target = { x: 0, y: 0 }
    let weights = points.map(() => 0)
    let grab = null
    let frame = 0
    let lastFrame = 0

    const pointInScene = (event) => {
      const matrix = hit.ownerSVGElement.getScreenCTM()
      return matrix && new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    }

    const setInfluence = ({ x, y }) => {
      weights = points.map(([px, py], index) => {
        if (index === 0 || index === points.length - 1) return 0
        const falloff = Math.max(0, 1 - Math.hypot(px - x, py - y) / 260)
        // Leave the rope positioned under the fingers even when nearby sections move.
        const pinned = Math.min(1, Math.hypot(px - anchor[0], py - anchor[1]) / 90)
        return falloff * falloff * pinned
      })
    }

    const draw = () => {
      const path = displacement.x || displacement.y
        ? smoothPath(points.map(([x, y], i) => [x + displacement.x * weights[i], y + displacement.y * weights[i]]))
        : d
      // Preserve the resting hit area as the visible rope bends under the cursor.
      for (const layer of layers) layer.setAttribute('d', path)
    }

    const step = (now) => {
      frame = 0
      const dt = Math.min((now - lastFrame) / 1000, 0.025)
      lastFrame = now
      let moving = false
      for (const axis of ['x', 'y']) {
        const delta = target[axis] - displacement[axis]
        if (motion.matches || (Math.abs(delta) < 0.06 && Math.abs(velocity[axis]) < 0.1)) {
          displacement[axis] = target[axis]
          velocity[axis] = 0
        } else {
          velocity[axis] += (190 * delta - 18 * velocity[axis]) * dt
          displacement[axis] += velocity[axis] * dt
          moving = true
        }
      }
      draw()
      if (moving) frame = requestAnimationFrame(step)
    }

    const pull = (x, y) => {
      target.x = x
      target.y = y
      if (!frame) {
        lastFrame = performance.now()
        frame = requestAnimationFrame(step)
      }
    }
    const enter = (event) => {
      if (grab || motion.matches || event.pointerType !== 'mouse') return
      const point = pointInScene(event)
      if (!point) return
      setInfluence(point)
      pull(0, -14)
    }
    const leave = () => {
      if (!grab) pull(0, 0)
    }
    const take = (event) => {
      if (grab || event.button !== 0) return
      const point = pointInScene(event)
      if (!point) return
      setInfluence(point)
      grab = { id: event.pointerId, point }
      hit.setPointerCapture(event.pointerId)
    }
    const move = (event) => {
      if (grab?.id !== event.pointerId) return
      const point = pointInScene(event)
      if (!point) return
      const x = point.x - grab.point.x
      const y = point.y - grab.point.y
      const limit = Math.min(1, 105 / (Math.hypot(x, y) || 1))
      pull(x * limit, y * limit)
    }
    const release = (event) => {
      if (grab?.id !== event.pointerId) return
      grab = null
      pull(0, 0)
    }
    const interactions = {
      pointerenter: enter,
      pointerleave: leave,
      pointerdown: take,
      pointermove: move,
      pointerup: release,
      pointercancel: release,
      lostpointercapture: release,
    }
    for (const [event, handler] of Object.entries(interactions)) hit.addEventListener(event, handler)
    return () => {
      cancelAnimationFrame(frame)
      for (const [event, handler] of Object.entries(interactions)) hit.removeEventListener(event, handler)
    }
  }, [points, anchor, d])

  return (
    <svg aria-hidden="true" viewBox={viewBox} className={className}>
      <defs>
        <filter id={`${id}-shadow`} x="-5%" y="-20%" width="110%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        {occlusion && (
          <mask id={`${id}-occlusion`} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse">
            <rect x="-5%" y="-5%" width="110%" height="110%" fill="white" />
            {[].concat(occlusion).map((shape) => <polygon key={shape} points={shape} fill="black" />)}
          </mask>
        )}
      </defs>
      <g ref={groupRef} fill="none" strokeLinecap="round" strokeLinejoin="round"
        mask={occlusion ? `url(#${id}-occlusion)` : undefined}>
        {LAYERS.map((layer, i) => (
          <path
            key={i}
            d={d}
            pathLength="1"
            stroke={layer.stroke}
            strokeWidth={layer.width}
            transform={layer.dx || layer.dy ? `translate(${layer.dx} ${layer.dy})` : undefined}
            filter={layer.blur ? `url(#${id}-shadow)` : undefined}
          />
        ))}
      </g>
      <path ref={hitRef} className="guess-rope-hit" d={d} fill="none" stroke="transparent" strokeWidth="44" pathLength="1" />
    </svg>
  )
}
