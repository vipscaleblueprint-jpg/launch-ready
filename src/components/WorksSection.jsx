import { useEffect, useRef } from 'react'
import useInView from '../hooks/useInView'
import useMagnet from '../hooks/useMagnet'
import work1 from '../assets/works/work-01.jpg'
import work2 from '../assets/works/work-02.jpg'
import work3 from '../assets/works/work-03.jpg'
import work4 from '../assets/works/work-04.jpg'
import work5 from '../assets/works/work-05.jpg'

/*
 * "DON'T JUST TAKE MY WORD FOR IT. Take a Look.": a short intro, the hire
 * button, and the work in a carousel: the cards start at the left margin
 * with the next one peeking in at the right. Browse with a swipe, sideways
 * scroll, or by dragging; it snaps to a card. Laid out on a
 * 1920 × 1130 artboard (Canva px; `--u` = one px).
 */
const u = (n) => `calc(${n} * var(--u))`

const HEIGHT = 1130
const RED = '#d72638'
const MAGNET = { padding: 100, strength: 8, stiffness: 170, damping: 16, tilt: 6 }

// The work. These are placeholder images: export each project card from
// Canva (the same wide shape, about 16 × 9) and swap them in.
const WORKS = [
  { src: work1, alt: 'Photography Breakthrough System sales page for Matthew Jordan Smith' },
  { src: work2, alt: 'Project 02 (placeholder)' },
  { src: work3, alt: 'Project 03 (placeholder)' },
  { src: work4, alt: 'Project 04 (placeholder)' },
  { src: work5, alt: 'Project 05 (placeholder)' },
]

// Cards (a little smaller than Canva's 1120 × 631, same shape)
const CARD = { top: 542, width: 900, height: 507, gap: 48 }
const LEFT = 109 // page margin the first card lines up with
// Room around the row so the cards' glow isn't cut off
const GLOW = 40

export default function WorksSection() {
  const [ref, inView] = useInView({ threshold: 0.25 })
  const hireRef = useMagnet(MAGNET)
  const trackRef = useRef(null)

  // Card-to-card distance in px.
  const pitch = () => {
    const track = trackRef.current
    return ((CARD.width + CARD.gap) * track.clientWidth) / 1920
  }

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    // Drag with the mouse (touch and trackpads scroll it natively).
    let drag = null
    const onDown = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      drag = { x: e.clientX, left: track.scrollLeft, moved: false }
      track.style.scrollSnapType = 'none'
    }
    const onMove = (e) => {
      if (!drag) return
      const dx = e.clientX - drag.x
      if (Math.abs(dx) > 4) drag.moved = true
      track.scrollLeft = drag.left - dx
    }
    const onUp = () => {
      if (!drag) return
      const left = track.scrollLeft
      drag = null
      track.style.scrollSnapType = ''
      // Settle on the nearest card.
      track.scrollLeft = left
      track.scrollTo({ left: Math.round(left / pitch()) * pitch(), behavior: 'smooth' })
    }
    track.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      track.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  // Blur-in entrance, staggered by step (replays when you scroll back).
  const enter = (step) => ({
    opacity: inView ? 1 : 0,
    filter: inView ? 'none' : `blur(${u(12)})`,
    translate: `0 ${inView ? '0px' : u(30)}`,
    transition:
      'opacity 700ms ease-out, filter 800ms ease-out, translate 800ms cubic-bezier(0.2, 0.8, 0.2, 1)',
    transitionDelay: `${step * 120}ms`,
  })

  return (
    <section
      ref={ref}
      id="work"
      className="relative w-full overflow-hidden bg-[#222222] text-white"
      style={{
        '--u': 'calc(100cqw / 1920)',
        height: u(HEIGHT),
      }}
    >
      {/* The work */}
      <div
        ref={trackRef}
        className="works-track no-scrollbar absolute right-0 left-0 flex cursor-grab snap-x snap-mandatory overflow-x-auto overflow-y-hidden select-none active:cursor-grabbing"
        style={{
          top: u(CARD.top - GLOW),
          gap: u(CARD.gap),
          padding: `${u(GLOW)} ${u(1920 - LEFT - CARD.width)} ${u(GLOW)} ${u(LEFT)}`,
          scrollPaddingLeft: u(LEFT),
        }}
        role="region"
        aria-roledescription="carousel"
        aria-label="Selected work"
      >
        {WORKS.map((work, i) => (
          <div key={work.src} className="shrink-0 snap-start" style={enter(4 + Math.min(i, 2))}>
            <img
              src={work.src}
              alt={work.alt}
              draggable="false"
              className="works-card block max-w-none"
              style={{ width: u(CARD.width), height: u(CARD.height), borderRadius: u(4) }}
            />
          </div>
        ))}
      </div>

      {/* Copy and button, above the carousel */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10">
        <h2
          className="absolute font-extrabold whitespace-nowrap uppercase"
          style={{ left: u(109), top: u(28), fontSize: u(77), lineHeight: 1, letterSpacing: '-0.06em', ...enter(0) }}
        >
          Don&rsquo;t just take my word for it.
        </h2>
        <p
          className="font-smooth absolute leading-none whitespace-nowrap"
          style={{ left: u(106), top: u(108), fontSize: u(77), letterSpacing: '-0.04em', color: '#b8192b', ...enter(1) }}
        >
          Take a Look.
        </p>

        <p
          className="absolute whitespace-nowrap"
          style={{ left: u(109), top: u(253), fontSize: u(28.5), lineHeight: u(29), letterSpacing: '-0.03em', ...enter(2) }}
        >
          A little preview of what I&rsquo;ve been creating for coaches, course creators, and digital entrepreneurs.
          <br />
          Every project has its own vision, strategy, and creative direction, and I bring them all to life. Your offer
          could be next.
        </p>

        <div className="absolute inset-x-0 top-0" style={enter(3)}>
          <a
            ref={hireRef}
            href="#contact"
            className="cta-ring pointer-events-auto absolute inline-flex items-center justify-center font-extrabold whitespace-nowrap text-white uppercase transition-[background-color] duration-200 hover:bg-brand-red-dark"
            style={{
              left: u(109),
              top: u(347),
              width: u(381),
              height: u(71),
              borderRadius: u(11),
              paddingLeft: u(13),
              paddingBottom: u(4),
              gap: u(8),
              fontSize: u(26),
              letterSpacing: '-0.02em',
              backgroundColor: RED,
              boxShadow: `0 ${u(10)} ${u(30)} rgba(0,0,0,0.14)`,
            }}
          >
            HIRE ME. LET&apos;S TALK
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ width: '0.9em', height: '0.9em' }}
            >
              <path d="M4 12h15m-6.5-7 7 7-7 7" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  )
}
