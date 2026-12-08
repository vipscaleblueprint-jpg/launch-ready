import { useEffect, useRef, useState } from 'react'

/*
 * For entrance animations. Turns true once `threshold` of the element is on
 * screen. Unless `once` is set, it turns false again only after the element
 * has gone completely off screen, so the entrance replays every time you
 * scroll back to it, but nothing disappears while it's still in view.
 */
export default function useInView({ threshold = 0.25, once = false } = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= threshold) {
          setInView(true)
          if (once) observer.disconnect()
        } else if (!entry.isIntersecting && !once) {
          setInView(false)
        }
      },
      { threshold: [0, threshold] },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold, once])

  return [ref, inView]
}
