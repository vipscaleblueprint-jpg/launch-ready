import { useEffect } from 'react'
import useInView from '../hooks/useInView'

/*
 * Pinned testimonial cards: 4:3 cards that
 * overlap, each angled in perspective and held by a strip of tape, their lower
 * half lost in a blur that deepens towards the bottom. Hover (or focus) a card
 * and it slides up out of the blur and faces front. Three sit in the middle
 * with one peeking in at each side; scrolling over a card moves through the
 * rest. Sized in Canva px (`--u`).
 */
const u = (n) => `calc(${n} * var(--u))`

// TODO(copy): placeholders only. Replace each with a real client quote.
const TAGS = ['Sales page', 'Funnel', 'Creatives', 'Launch', 'Landing page', 'Reels', 'Email', 'Course page', 'Strategy', 'Branding']
// Poses repeat every three cards: `turn` swings the card in 3D, `tilt` rolls
// it, `drop` sets how low it hangs. Listed so that cards 2, 3 and 4 (the ones
// in view at first) read left, middle, right.
const POSES = [
  { turn: -14, tilt: -5, drop: 0 },
  { turn: -20, tilt: -7, drop: 28 },
  { turn: 12, tilt: 3.5, drop: 18 },
]
// How far a card has to rise to clear the blur (plus its own drop).
const RISE = 200
const CARDS = TAGS.map((tag, i) => ({
  tag,
  ...POSES[i % POSES.length],
  dark: i % 4 === 2,
}))

export default function Testimonials() {
  const [ref, inView] = useInView({ threshold: 0.25 })

  // Start with cards 2 to 4 centred, so one peeks in from each side.
  useEffect(() => {
    const track = ref.current
    if (!track) return
    const centre = () => {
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
  useEffect(() => {
    const track = ref.current
    if (!track) return
    const onWheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return // zoom, or already sideways
      // Not on the empty space above the cards (where they rise to on hover).
      if (!e.target.closest('.testi-slot')) return
      // Only once the whole row is on screen, so the page isn't caught early.
      const rect = track.getBoundingClientRect()
      if (rect.top < -40 || rect.bottom > window.innerHeight + 40) return
      const delta = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY
      const max = track.scrollWidth - track.clientWidth
      if (delta > 0 ? track.scrollLeft >= max - 1 : track.scrollLeft <= 0) return
      e.preventDefault()
      track.scrollLeft += delta
    }
    track.addEventListener('wheel', onWheel, { passive: false })
    return () => track.removeEventListener('wheel', onWheel)
  }, [ref])

  return (
    <>
    <ul
      ref={ref}
      aria-label="Client testimonials"
      className="no-scrollbar absolute right-0 left-0 flex items-start overflow-x-auto overflow-y-hidden"
      style={{ top: u(450), padding: `${u(230)} ${u(90)} ${u(2)}` }}
    >
      {CARDS.map((card, i) => (
        <li
          key={card.tag}
          className="testi-slot shrink-0"
          data-in={inView || undefined}
          style={{ width: u(520), marginLeft: i ? u(-42) : 0, marginTop: u(card.drop), '--d': `${i * 130}ms`, '--rise': u(RISE + card.drop) }}
        >
          <figure
            tabIndex={0}
            className="testi-card relative flex flex-col"
            style={{
              '--tilt': `${card.tilt}deg`,
              '--turn': `${card.turn}deg`,
              height: u(390),
              padding: `${u(38)} ${u(40)} ${u(32)}`,
              borderRadius: u(26),
              background: card.dark ? '#b8192b' : '#fff',
              color: card.dark ? '#fff' : '#222',
            }}
          >
            <span
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2"
              style={{ top: u(-13), width: u(116), height: u(28), borderRadius: u(5), background: card.dark ? '#f3ded9' : '#d62236' }}
            />
            <div className="flex items-center justify-between" style={{ fontSize: u(20) }}>
              <span aria-label="5 out of 5 stars" style={{ color: card.dark ? '#fff' : '#d62236', fontSize: u(24), letterSpacing: u(2) }}>
                ★★★★★
              </span>
              <span
                className="font-semibold"
                style={{ padding: `${u(6)} ${u(16)}`, borderRadius: u(99), background: card.dark ? 'rgba(0,0,0,0.25)' : '#f0efee' }}
              >
                {card.tag}
              </span>
            </div>
            <blockquote style={{ marginTop: u(28), fontSize: u(29), lineHeight: 1.4, letterSpacing: '-0.03em' }}>
              “Your client’s story goes here: where they were stuck, what you built for them, and what changed after launch.”
            </blockquote>
            <figcaption
              className="mt-auto flex items-center"
              style={{ gap: u(16), paddingTop: u(20), borderTop: `1px solid ${card.dark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.1)'}` }}
            >
              <span aria-hidden="true" className="shrink-0 rounded-full" style={{ width: u(58), height: u(58), background: card.dark ? '#f3ded9' : '#d9d6d3' }} />
              <span style={{ lineHeight: 1.3 }}>
                <strong className="block" style={{ fontSize: u(23) }}>Client name</strong>
                <span className="block opacity-70" style={{ fontSize: u(20) }}>Role, business</span>
              </span>
            </figcaption>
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
