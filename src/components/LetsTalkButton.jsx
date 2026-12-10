import { useEffect, useState } from 'react'

/*
 * Sticky "Let's talk" pill. It slips away while the page is scrolling and
 * pops back in (with a little wiggle) once the visitor pauses.
 */
const IDLE_MS = 350

export default function LetsTalkButton() {
  const [scrolling, setScrolling] = useState(false)

  useEffect(() => {
    let timer = 0
    const onScroll = () => {
      setScrolling(true)
      clearTimeout(timer)
      timer = setTimeout(() => setScrolling(false), IDLE_MS)
    }
    // capture: the page scrolls inside a panel, and scroll events don't bubble
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', onScroll, { capture: true })
    }
  }, [])

  return (
    <a
      href="#contact"
      tabIndex={scrolling ? -1 : 0}
      className={`lets-talk fixed top-4 right-4 z-50 rounded-lg bg-brand-red px-5 py-2 text-sm font-bold whitespace-nowrap text-white shadow-lg hover:bg-brand-red-dark max-sm:top-3 max-sm:right-3 ${
        scrolling ? 'lets-talk-away' : 'lets-talk-back'
      }`}
    >
      Let’s talk →
    </a>
  )
}
