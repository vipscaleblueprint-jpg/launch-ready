import { useEffect, useRef, useState } from 'react'
import { watchScroll } from '../hooks/nearScreen'

/*
 * Two sections sharing one screen: `first` is held in view, then `second`
 * takes its place there (and back again on the way up). Screens
 * too small for that keep them stacked; the query matches `.swap` in index.css.
 */
const HELD = '(min-width: 701px) and (min-height: 561px)'
// Leave room for an upward scroll to return to `first` while it is still pinned.
const SWAP_AT = 75

export default function SwapStage({ backdrop, first, second }) {
  const ref = useRef(null)
  const markRef = useRef(null)
  const [held, setHeld] = useState(() => window.matchMedia(HELD).matches)
  const [swapped, setSwapped] = useState(false)

  useEffect(() => {
    const media = window.matchMedia(HELD)
    const update = () => {
      setHeld(media.matches)
      setSwapped(-ref.current.getBoundingClientRect().top > (window.innerHeight * SWAP_AT) / 100)
    }
    update()
    // Only while it is on (or near) the screen (the page scrolls inside a
    // panel; watchScroll listens in the capture phase for that).
    media.addEventListener('change', update)
    const stopWatching = watchScroll(ref.current, update)
    return () => {
      media.removeEventListener('change', update)
      stopWatching()
    }
  }, [])

  const firstOff = held && swapped
  const secondOff = held && !swapped

  return (
    <div ref={ref} className="swap" style={{ '--swap-at': `${SWAP_AT}vh` }}>
      {/* Where to scroll to for `second` */}
      <div ref={markRef} aria-hidden="true" className="swap-mark" />
      <div className="swap-stage">
        {backdrop}
        {/* Tabbing into the hidden one scrolls it back into place */}
        <div className="swap-layer" data-off={firstOff || undefined} onFocus={() => firstOff && ref.current.scrollIntoView()}>
          {first}
        </div>
        <div className="swap-layer" data-off={secondOff || undefined} onFocus={() => secondOff && markRef.current.scrollIntoView()}>
          {second(!secondOff)}
        </div>
      </div>
    </div>
  )
}
