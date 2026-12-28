import { useEffect, useRef } from 'react'
import { observeNear } from '../hooks/nearScreen'

/*
 * The pink ribbons behind Case Studies, and behind the FAQ and testimonials.
 * They drift on their own (CSS). This adds the cursor: the left and right
 * ribbons are each pulled toward it, independently, and only while it's on
 * their side. Fed to index.css as --lx/--ly and --rx/--ry (-1..1).
 */
const clamp = (n) => Math.max(-1, Math.min(1, n))
const smoothstep = (from, to, n) => {
  const t = Math.max(0, Math.min(1, (n - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export default function RibbonGradient({ className }) {
  const ref = useRef(null)

  // Off screen, the ribbons stop drifting (the CSS animation is paused) and
  // stop following the cursor.
  const onScreen = useRef(true)
  useEffect(() => {
    const el = ref.current
    return observeNear(el, (near) => {
      onScreen.current = near
      if (near) delete el.dataset.idle
      else el.dataset.idle = ''
    }, 0.25)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return

    let pointer = null
    let frame = 0
    let last = 0
    const now = { lx: 0, ly: 0, rx: 0, ry: 0 }

    const tick = (time) => {
      const rect = el.getBoundingClientRect()
      const target = { lx: 0, ly: 0, rx: 0, ry: 0 }
      if (pointer !== null &&
        pointer.x >= rect.left && pointer.x <= rect.right &&
        pointer.y >= rect.top && pointer.y <= rect.bottom) {
        const x = (pointer.x - rect.left) / rect.width
        const y = ((pointer.y - rect.top) / rect.height) * 2 - 1
        const left = 1 - smoothstep(0.3, 0.55, x)
        const right = smoothstep(0.45, 0.7, x)
        // 0.13 and 0.87 are roughly where each ribbon rests.
        target.lx = clamp((x - 0.13) / 0.3) * left
        target.ly = y * left
        target.rx = clamp((x - 0.87) / 0.3) * right
        target.ry = y * right
      }

      const k = 1 - Math.exp(-Math.min(time - last, 50) / 220)
      last = time
      let moving = false
      for (const key in now) {
        const delta = target[key] - now[key]
        now[key] += delta * k
        if (Math.abs(delta) > 0.001) moving = true
        el.style.setProperty(`--${key}`, now[key].toFixed(4))
      }
      frame = moving ? requestAnimationFrame(tick) : 0
    }

    const wake = () => {
      if (frame || !onScreen.current) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const move = (event) => {
      pointer = { x: event.clientX, y: event.clientY }
      wake()
    }
    const leave = () => {
      pointer = null
      wake()
    }

    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('scroll', wake, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('scroll', wake)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  return <div ref={ref} className={className} aria-hidden="true" />
}
