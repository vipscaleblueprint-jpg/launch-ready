import { useEffect } from 'react'
import useInView from '../hooks/useInView'
import { TESTIMONIALS } from './testimonialData'

/*
 * Pinned testimonial cards: cards that
 * overlap, each angled in perspective and held by a strip of tape, their lower
 * half lost in a blur that deepens towards the bottom. Hover (or focus) a card
 * and it slides up out of the blur and faces front. Three sit in the middle
 * with one peeking in at each side. Click a card to center it, or scroll over
 * the row to move through the rest. Sized in Canva px (`--u`).
 */
const u = (n) => `calc(${n} * var(--u))`

// Poses: `turn` swings the card in 3D, `tilt` rolls it, `drop` sets how low it
// hangs. Read left to right they fan out (and repeat if more cards are added).
const POSES = [
  { turn: -18, tilt: -6, drop: 0 },
  { turn: -10, tilt: -3, drop: 22 },
  { turn: 10, tilt: 3, drop: 14 },
  { turn: 18, tilt: 6, drop: 0 },
]
// How far a card has to rise to clear the blur (plus its own drop).
const RISE = 236
const CARD_WIDTH = u(620)
const CARDS = TESTIMONIALS.map((testimonial, i) => ({ ...testimonial, ...POSES[i % POSES.length] }))

// `shown` holds the cards' entrance back while the section is still hidden.
export default function Testimonials({ shown = true }) {
  const [ref, inView] = useInView({ threshold: 0.25 })

  // With enough cards, start with cards 2 to 4 centred so one peeks in from
  // each side. With four or fewer the row starts at the first card instead,
  // and the last one peeks in from the right.
  useEffect(() => {
    const track = ref.current
    if (!track) return
    const centre = () => {
      if (track.children.length < 5) {
        track.scrollLeft = 0
        return
      }
      const first = track.children[1]
      const last = track.children[3]
      track.scrollLeft = (first.offsetLeft + last.offsetLeft + last.offsetWidth - track.clientWidth) / 2
    }
    const observer = new ResizeObserver(centre) // also runs once straight away
    observer.observe(track)
    return () => observer.disconnect()
  }, [ref])

  // A mouse wheel (or vertical swipe) over a card moves the row sideways.
  // Anywhere else, or once it reaches either end, the page scrolls as usual.
  // A wheel notch is a ~100px step, so each one moves a target instead, and the
  // row glides towards it frame by frame.
  useEffect(() => {
    const track = ref.current
    if (!track) return
    let raf = 0
    let time = 0
    let pos = 0 // unrounded position (scrollLeft snaps to whole pixels)
    let target = 0
    let written = 0 // scrollLeft as we last left it
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }
    const step = (now) => {
      // Something else moved the row (trackpad, keyboard, resize): let it.
      if (Math.abs(track.scrollLeft - written) > 2) return stop()
      const dt = Math.min(Math.max(now - time, 0), 50)
      time = now
      pos += (target - pos) * (1 - Math.exp(-dt / 120))
      const done = Math.abs(target - pos) < 0.5
      if (done) pos = target
      track.scrollLeft = pos
      written = track.scrollLeft
      raf = done ? 0 : requestAnimationFrame(step)
    }
    const moveTo = (left) => {
      target = Math.min(Math.max(left, 0), track.scrollWidth - track.clientWidth)
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        stop()
        track.scrollLeft = target
      } else if (!raf) {
        time = performance.now()
        raf = requestAnimationFrame(step)
      }
    }
    const onClick = (event) => {
      const card = event.target.closest('.testi-card')
      if (!card) return

      card.focus({ preventScroll: true })
      const slot = card.parentElement
      pos = written = track.scrollLeft
      moveTo(slot.offsetLeft + (slot.offsetWidth - track.clientWidth) / 2)
    }
    const onWheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return // zoom, or already sideways
      if (!raf) {
        // Not on the empty space above the cards (where they rise to on hover).
        if (!e.target.closest('.testi-slot')) return
        // Only once the whole row is on screen, so the page isn't caught early.
        const rect = track.getBoundingClientRect()
        if (rect.top < -40 || rect.bottom > window.innerHeight + 40) return
        pos = target = written = track.scrollLeft
      }
      const delta = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY
      const max = track.scrollWidth - track.clientWidth
      if (delta > 0 ? target >= max - 1 : target <= 0) {
        // At the end: the page takes over, but only once the glide has landed.
        if (raf) e.preventDefault()
        return
      }
      e.preventDefault()
      moveTo(target + delta)
    }
    track.addEventListener('click', onClick)
    track.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      stop()
      track.removeEventListener('click', onClick)
      track.removeEventListener('wheel', onWheel)
    }
  }, [ref])

  return (
    <>
    <ul
      ref={ref}
      aria-label="Client testimonials"
      className="no-scrollbar absolute right-0 left-0 flex items-start overflow-x-auto overflow-y-hidden"
      style={{ top: 'calc((var(--testi-head) + 238) * var(--u) + var(--testi-proof-room))', paddingBlock: `${u(262)} ${u(2)}`, paddingInline: `calc((100% - ${CARD_WIDTH}) / 2)` }}
    >
      {CARDS.map((card, i) => (
        <li
          key={card.name}
          className="testi-slot shrink-0"
          data-in={(shown && inView) || undefined}
          style={{ width: CARD_WIDTH, marginLeft: i ? u(-42) : 0, marginTop: u(card.drop), '--d': `${i * 130}ms`, '--rise': u(RISE + card.drop) }}
        >
          <figure
            tabIndex={0}
            className="testi-card relative flex cursor-pointer flex-col bg-white text-[#222]"
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              if (!event.repeat) event.currentTarget.click()
            }}
            style={{
              '--tilt': `${card.tilt}deg`,
              '--turn': `${card.turn}deg`,
              // Fits the longest quote (Chad's) with no room to spare; the rest
              // match it, their tags kept at the bottom.
              minHeight: u(420),
              padding: `${u(32)} ${u(46)} ${u(26)}`,
              borderRadius: u(16),
            }}
          >
            <span
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2"
              style={{ top: u(-13), width: u(116), height: u(28), borderRadius: u(5), background: '#d62236' }}
            />
            <div className="flex items-start justify-between" style={{ gap: u(16) }}>
              <figcaption className="flex items-center" style={{ gap: u(14) }}>
                <span
                  aria-hidden="true"
                  className="shrink-0 rounded-full bg-white"
                  style={{ padding: u(3), border: `${u(1.5)} solid #6f6f6f` }}
                >
                  <img src={card.avatar} alt={`Photo of ${card.name}`} width="120" height="120" loading="lazy" className="block rounded-full object-cover" style={{ width: u(46), height: u(46) }} />
                </span>
                <span style={{ lineHeight: 1.25 }}>
                  <strong className="block font-semibold" style={{ fontSize: u(21) }}>{card.name}</strong>
                  <span className="block text-[#777]" style={{ fontSize: u(15) }}>{card.role}</span>
                </span>
              </figcaption>
              <span aria-label="5 out of 5 stars" style={{ marginTop: u(6), color: '#d62236', fontSize: u(15), letterSpacing: u(1) }}>
                ★★★★★
              </span>
            </div>
            <blockquote style={{ marginTop: u(20), fontSize: u(20), lineHeight: 1.42, letterSpacing: '-0.01em' }}>
              {card.quote}
            </blockquote>
            <ul className="mt-auto flex flex-wrap" style={{ gap: u(8), paddingTop: u(14) }} aria-label="Services">
              {card.tags.map((tag) => (
                <li key={tag} className="font-semibold" style={{ padding: `${u(7)} ${u(16)}`, borderRadius: u(99), background: '#f0efee', fontSize: u(14) }}>
                  {tag}
                </li>
              ))}
            </ul>
          </figure>
        </li>
      ))}
    </ul>
    {/* Stacked blurs, each starting lower and stronger than the one before,
        then a fade into the page. Cards slide up and out from under it. */}
    <div aria-hidden="true" className="testi-fog" style={{ height: u(230) }}>
      <i /><i /><i /><i /><i />
    </div>
    </>
  )
}
