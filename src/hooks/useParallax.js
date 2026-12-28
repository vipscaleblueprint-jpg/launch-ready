import { useEffect } from 'react'
import { watchScroll } from './nearScreen'

/*
 * Keeps two CSS variables on the element up to date as it scrolls off the top
 * of the screen, for its layers to build a parallax from:
 *   --scrolled  how far its top edge is above the viewport, in px
 *   --progress  the same as a fraction of its height, 0 → 1
 * Both stay at 0 for visitors who prefer reduced motion.
 */
export default function useParallax(ref) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0
    const update = () => {
      raf = 0
      const { top, height } = el.getBoundingClientRect()
      const y = motion.matches || !height ? 0 : Math.min(Math.max(-top, 0), height)
      el.style.setProperty('--scrolled', `${y.toFixed(1)}px`)
      el.style.setProperty('--progress', height ? (y / height).toFixed(4) : '0')
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    // Only while it is on (or near) the screen (the page scrolls in its own
    // div, so watchScroll listens in the capture phase).
    const stopWatching = watchScroll(el, queue)
    motion.addEventListener('change', queue)
    return () => {
      cancelAnimationFrame(raf)
      stopWatching()
      motion.removeEventListener('change', queue)
    }
  }, [ref])
}
