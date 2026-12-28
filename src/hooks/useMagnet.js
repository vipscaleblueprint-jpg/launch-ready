import { useEffect, useRef } from 'react'
import { observeNear } from './nearScreen'

/*
 * Magnet (after React Bits' "Magnet"): the element eases toward the cursor
 * while it's within `padding` px of it, tilting a little, then springs back
 * when the cursor leaves.
 *
 *   padding    how far around the element (px) it starts to pull
 *   strength   offset = cursor distance from the centre ÷ strength
 *   stiffness, damping   spring settings
 *   tilt       max tilt (deg) toward the cursor
 *   scale      scale while pulled
 *
 * Only the magnet nearest the cursor pulls at a time, so buttons that sit
 * side by side never drift into each other. Returns a ref for the element;
 * it sets the element's inline `transform`, so don't animate that elsewhere.
 */
const magnets = new Set()

function nearestMagnet(x, y) {
  let best = null
  let bestDist = Infinity
  for (const m of magnets) {
    // Off screen (or hidden): nothing to measure
    if (!m.visible) continue
    const r = m.restRect()
    const dx = Math.max(r.left - x, 0, x - r.right)
    const dy = Math.max(r.top - y, 0, y - r.bottom)
    const dist = Math.hypot(dx, dy)
    if (dist <= m.options.padding && dist < bestDist) {
      best = m
      bestDist = dist
    }
  }
  return best
}

const onMove = (e) => {
  const best = nearestMagnet(e.clientX, e.clientY)
  for (const m of magnets) m.aim(m === best ? e : null)
}
const onLeave = () => {
  for (const m of magnets) m.aim(null)
}

function register(m) {
  if (magnets.size === 0) {
    window.addEventListener('mousemove', onMove, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
  }
  magnets.add(m)
}
function unregister(m) {
  magnets.delete(m)
  if (magnets.size === 0) {
    window.removeEventListener('mousemove', onMove)
    document.documentElement.removeEventListener('mouseleave', onLeave)
  }
}

const CHANNELS = ['x', 'y', 'rx', 'ry', 's']

export default function useMagnet({
  padding = 100,
  strength = 2,
  stiffness = 170,
  damping = 16,
  tilt = 6,
  scale = 1,
} = {}) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const motionOk =
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      window.matchMedia('(hover: hover)').matches
    if (!motionOk) return

    const value = { x: 0, y: 0, rx: 0, ry: 0, s: 1 }
    const speed = { x: 0, y: 0, rx: 0, ry: 0, s: 0 }
    const target = { x: 0, y: 0, rx: 0, ry: 0, s: 1 }
    let frame = 0
    let last = 0

    const render = () => {
      el.style.transform =
        `translate3d(${value.x.toFixed(2)}px, ${value.y.toFixed(2)}px, 0) ` +
        `perspective(600px) rotateX(${value.rx.toFixed(2)}deg) rotateY(${value.ry.toFixed(2)}deg) ` +
        `scale(${value.s.toFixed(4)})`
    }

    // Spring every channel toward its target; stop once everything settles.
    const step = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016)
      last = now
      let moving = false
      for (const c of CHANNELS) {
        speed[c] += ((target[c] - value[c]) * stiffness - speed[c] * damping) * dt
        value[c] += speed[c] * dt
        if (Math.abs(target[c] - value[c]) > 0.01 || Math.abs(speed[c]) > 0.01) moving = true
        else {
          value[c] = target[c]
          speed[c] = 0
        }
      }
      render()
      frame = moving ? requestAnimationFrame(step) : 0
    }
    const wake = () => {
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(step)
      }
    }

    const magnet = {
      options: { padding },
      visible: true,
      // The element's box without the magnet's own offset.
      restRect() {
        const r = el.getBoundingClientRect()
        return {
          left: r.left - value.x,
          right: r.right - value.x,
          top: r.top - value.y,
          bottom: r.bottom - value.y,
        }
      },
      aim(e) {
        // Already at rest and aimed home: nothing to do (this is called for
        // every magnet on every mouse move, so don't wake the spring each time).
        if (!e && !frame && target.x === 0 && target.y === 0 && target.s === 1) return
        if (e) {
          const r = this.restRect()
          const dx = e.clientX - (r.left + r.right) / 2
          const dy = e.clientY - (r.top + r.bottom) / 2
          const reachX = (r.right - r.left) / 2 + padding
          const reachY = (r.bottom - r.top) / 2 + padding
          target.x = dx / strength
          target.y = dy / strength
          target.rx = (-dy / reachY) * tilt
          target.ry = (dx / reachX) * tilt
          target.s = scale
        } else {
          target.x = target.y = target.rx = target.ry = 0
          target.s = 1
        }
        wake()
      },
    }

    register(magnet)
    // A magnet that is off screen is skipped by the mouse handler.
    const stopObserving = observeNear(el, (near) => { magnet.visible = near }, 0)
    return () => {
      stopObserving()
      unregister(magnet)
      cancelAnimationFrame(frame)
      el.style.transform = ''
    }
  }, [padding, strength, stiffness, damping, tilt, scale])

  return ref
}
