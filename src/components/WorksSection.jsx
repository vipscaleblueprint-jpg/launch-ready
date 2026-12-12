import { useEffect, useRef, useState } from 'react'
import useInView from '../hooks/useInView'
import FaqSection from './FaqSection'
import TapeBand from './TapeBand'
import Testimonials from './Testimonials'
import work1 from '../assets/works/work-01.jpg'
import work2 from '../assets/works/work-02.jpg'
import work3 from '../assets/works/work-03.jpg'
import work4 from '../assets/works/work-04.jpg'
import work5 from '../assets/works/work-05.jpg'

/*
 * Section 7, "Case Studies": the chosen tab's work as a vertical stack of
 * cards on the left, the heading and tabs on the right. The section pins while
 * you scroll and the cards move up one at a time, the one in the middle large
 * and bright with its neighbours peeking above and below. Sliding tapes mark
 * where it leads into the FAQ.
 * Laid out on a 1920px-wide artboard (Canva px; `--u` = one px).
 */
const u = (n) => `calc(${n} * var(--u))`
const clamp = (n, max = 1) => Math.min(max, Math.max(0, n))

const RED = '#b8192b'

// The work, by tab. Reels and creatives use placeholders until their
// exports are ready (same wide card shape).
const TABS = [
  {
    label: 'funnels and strategies',
    works: [
      { src: work1, alt: 'Photography Breakthrough System sales page for Matthew Jordan Smith' },
      { src: work2, alt: 'Funnel project 02 (placeholder)' },
      { src: work3, alt: 'Funnel project 03 (placeholder)' },
    ],
  },
  {
    label: 'creatives',
    works: [
      { src: work5, alt: 'Creative 01 (placeholder)' },
      { src: work1, alt: 'Creative 02 (placeholder)' },
    ],
  },
  {
    label: 'social reels',
    works: [
      { src: work4, alt: 'Social reel 01 (placeholder)' },
      { src: work5, alt: 'Social reel 02 (placeholder)' },
    ],
  },
]

const CARD = { left: 77, width: 1118, height: 630, radius: 25 }
const PITCH = 645 // centre-to-centre distance between stacked cards
const STEP = 600 // scroll distance that brings up the next card
const SIDE = { scale: 0.89, shift: -31, opacity: 0.55 } // cards not in focus
const COLUMN = 1330 // left edge of the heading, intro and tabs
const TAB = { top: 125, width: 385, height: 75, gap: 34 }
// Position measured from the middle of the screen.
const mid = (n) => `calc(50% + ${n} * var(--u))`

export default function WorksSection() {
  const [ref, inView] = useInView({ threshold: 0.25 })
  const [tab, setTab] = useState(0)
  const wrapRef = useRef(null)
  const cardRefs = useRef([])
  const works = TABS[tab].works
  // A copy of the last card goes above and of the first below, so there is
  // always a card peeking in on both sides.
  const stack = [works.at(-1), ...works, works[0]]

  useEffect(() => {
    const wrap = wrapRef.current
    let frame = 0
    const update = () => {
      frame = 0
      const unit = ref.current.firstElementChild.clientWidth / 1920
      if (!unit) return
      const travel = clamp(-wrap.getBoundingClientRect().top / (STEP * unit), works.length - 1)
      // Each card rests for a moment before the next one starts to move.
      const t = clamp((travel % 1 - 0.2) / 0.6)
      const progress = Math.floor(travel) + t * t * (3 - 2 * t)
      cardRefs.current.forEach((card, i) => {
        if (!card) return
        const offset = i - 1 - progress
        const away = Math.min(1, Math.abs(offset))
        card.style.transform = `translate(${SIDE.shift * away * unit}px, ${offset * PITCH * unit}px) scale(${1 - (1 - SIDE.scale) * away})`
        card.style.opacity = 1 - (1 - SIDE.opacity) * away
        card.style.zIndex = away < 0.5 ? 2 : 1
      })
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { capture: true, passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule, { capture: true })
      window.removeEventListener('resize', schedule)
    }
  }, [works, ref])

  // A new tab starts back at its first card.
  const choose = (next) => {
    const wrap = wrapRef.current
    const above = wrap.getBoundingClientRect().top
    if (above < 0) wrap.parentElement.scrollTop += above
    setTab(next)
  }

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
    <>
      <div
        ref={wrapRef}
        id="work"
        className="works relative w-full text-white"
        style={{ '--u': 'calc(100cqw / 1920)', height: `calc(100dvh + ${(works.length - 1) * STEP} * min(100cqw / 1920, 100dvh / 900))` }}
      >
        <section
          ref={ref}
          aria-labelledby="work-heading"
          className="works-stage sticky top-0 w-full overflow-hidden"
          style={{ height: '100dvh' }}
        >
          {/* The artboard: shrinks to fit on short screens, so nothing is cut off. */}
          <div
            className="relative mx-auto h-full"
            style={{ '--u': 'min(100cqw / 1920, 100dvh / 900)', width: u(1920) }}
          >
            {/* The work */}
            <div
              key={tab}
              className="works-stack works-swap absolute inset-y-0 left-0"
              style={{ width: u(COLUMN - 40) }}
              role="tabpanel"
              aria-label={TABS[tab].label}
            >
              {stack.map((work, i) => (
                <div
                  key={i}
                  ref={(el) => (cardRefs.current[i] = el)}
                  aria-hidden={i === 0 || i === stack.length - 1 || undefined}
                  className="works-slot absolute"
                  style={{ left: u(CARD.left), top: mid(-CARD.height / 2), width: u(CARD.width), height: u(CARD.height) }}
                >
                  <div style={enter(1 + Math.min(i, 3))}>
                    <img
                      src={work.src}
                      loading="lazy"
                      decoding="async"
                      alt={work.alt}
                      draggable="false"
                      className="works-card block bg-white object-cover select-none"
                      style={{ width: u(CARD.width), height: u(CARD.height), borderRadius: u(CARD.radius) }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <span
              aria-hidden="true"
              className="font-smooth absolute leading-none whitespace-nowrap"
              style={{ left: u(COLUMN - 62), top: mid(-314), fontSize: u(92), color: '#c01d30', transform: 'rotate(-13deg) scale(0.55, 0.82)', transformOrigin: '0 50%', ...enter(0) }}
            >
              take a Look
            </span>
            <h2
              id="work-heading"
              className="absolute font-black whitespace-nowrap uppercase"
              style={{ left: u(COLUMN - 6), top: mid(-272), fontSize: u(101), letterSpacing: '-0.07em', lineHeight: 0.93, ...enter(1) }}
            >
              Case
              <br />
              Studies<span style={{ color: '#d62236' }}>.</span>
            </h2>
            <p
              className="absolute whitespace-nowrap"
              style={{ left: u(COLUMN - 4), top: mid(-42), fontSize: u(29), lineHeight: u(31), letterSpacing: '-0.04em', ...enter(2) }}
            >
              A little preview of what I&rsquo;ve been creating
              <br />
              for coaches, consultants, and service-
              <br />
              based entrepreneurs.
            </p>

            {/* Tabs */}
            <div
              role="tablist"
              aria-label="Kind of work"
              aria-orientation="vertical"
              className="absolute flex flex-col"
              style={{ left: u(COLUMN), top: mid(TAB.top), gap: u(TAB.gap), ...enter(3) }}
            >
              {TABS.map((t, i) => {
                const on = i === tab
                return (
                  <button
                    key={t.label}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => choose(i)}
                    className="flex cursor-pointer items-center text-white transition-[background-color,box-shadow,translate] duration-300 hover:translate-x-1"
                    style={{
                      width: u(TAB.width),
                      height: u(TAB.height),
                      borderRadius: u(13),
                      paddingLeft: u(31),
                      gap: u(16),
                      fontSize: u(30),
                      letterSpacing: '-0.04em',
                      background: on ? '#d62236' : '#6f6a66',
                      boxShadow: on
                        ? `0 0 0 ${u(5)} #343434, 0 0 0 ${u(8)} rgba(214,34,54,0.75), 0 0 ${u(34)} rgba(214,34,54,0.55)`
                        : `0 ${u(8)} ${u(20)} rgba(0,0,0,0.25)`,
                    }}
                  >
                    <span
                      className="block shrink-0 transition-colors duration-300"
                      style={{ width: u(28), height: u(28), borderRadius: u(4), background: on ? '#9e1222' : '#8d8781' }}
                    />
                    {t.label}
                  </button>
                )
              })}
            </div>
          </div>
        </section>
      </div>

      {/* A tape along the diagonal edge that leads into the FAQ */}
      <div
        className="works-exit relative w-full overflow-hidden"
        style={{ '--u': 'calc(100cqw / 1920)', height: u(340) }}
      >
        <div
          aria-hidden="true"
          className="works-faq-wedge absolute inset-0"
          style={{ clipPath: `polygon(0 ${u(100)}, 100% ${u(310)}, 100% 100%, 0 100%)` }}
        />
        <TapeBand top={172} angle={6.2} />
      </div>

      <FaqSection />

      <section
        id="success"
        aria-labelledby="testimonials-heading"
        className="testimonials relative z-10 w-full"
        style={{ '--u': 'calc(100cqw / 1920)', height: u(1100) }}
      >
        <header className="absolute inset-x-0 text-center text-[#222222]" style={{ top: u(180) }}>
          <h2
            id="testimonials-heading"
            className="relative isolate inline-block font-black uppercase"
            style={{ fontSize: u(92), lineHeight: 1, letterSpacing: '-0.07em' }}
          >
            <span
              aria-hidden="true"
              className="font-smooth absolute -z-10 font-normal normal-case tracking-normal"
              style={{ left: u(-124), top: u(-29), fontSize: u(62), color: '#c77f87', transform: 'rotate(-11deg)' }}
            >
              testimonials
            </span>
            Don&apos;t just take
            <br />
            my word for it<span className="text-brand-red-dark">.</span>
          </h2>
          <p style={{ marginTop: u(32), fontSize: u(30), lineHeight: 1.03, letterSpacing: '-0.045em' }}>
            These are people who were once looking for the same things you are.
            <br />
            Take a look at what they have to say.
          </p>
        </header>
        <Testimonials />
      </section>
    </>
  )
}
