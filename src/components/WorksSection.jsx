import { useEffect, useRef, useState } from 'react'
import useInView from '../hooks/useInView'
import work1 from '../assets/works/work-01.jpg'
import work2 from '../assets/works/work-02.jpg'
import work3 from '../assets/works/work-03.jpg'
import work4 from '../assets/works/work-04.jpg'
import work5 from '../assets/works/work-05.jpg'

/*
 * Section 7, "Take a Look.": script heading, a short intro, three tabs
 * (funnels and strategies / social reels / creatives) and the chosen tab's
 * work in a carousel: cards start at the left margin with the next one
 * peeking in at the right. Browse with a swipe, sideways scroll, or by
 * dragging; it snaps to a card. A light wedge rises behind the cards from
 * the bottom left and leads into section 8, "Success Looks Good on You".
 * Laid out on a 1920 × 1260 artboard (Canva px; `--u` = one px).
 */
const u = (n) => `calc(${n} * var(--u))`

const HEIGHT = 1134
const RED = '#b8192b'
const LIGHT = '#efefef'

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
    label: 'social reels',
    works: [
      { src: work4, alt: 'Social reel 01 (placeholder)' },
      { src: work5, alt: 'Social reel 02 (placeholder)' },
    ],
  },
  {
    label: 'creatives',
    works: [
      { src: work5, alt: 'Creative 01 (placeholder)' },
      { src: work1, alt: 'Creative 02 (placeholder)' },
    ],
  },
]

const TAB = { top: 331, width: 347, height: 66, gap: 36 }
const CARD = { top: 473, width: 1004, height: 565, gap: 59, radius: 23 }
const LEFT = 125 // page margin the heading, tabs and first card line up with
// Room around the row so the cards' glow isn't cut off
const GLOW = 40

export default function WorksSection() {
  const [ref, inView] = useInView({ threshold: 0.25 })
  const [tab, setTab] = useState(0)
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

  // A new tab starts back at its first card.
  useEffect(() => {
    trackRef.current?.scrollTo({ left: 0 })
  }, [tab])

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
      <section
        ref={ref}
        id="work"
        className="relative w-full overflow-hidden bg-[#222222] text-white"
        style={{ '--u': 'calc(100cqw / 1920)', height: u(HEIGHT) }}
      >
        {/* Light wedge rising from the bottom left, behind the cards */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: LIGHT, clipPath: `polygon(0 ${u(855)}, 100% ${u(HEIGHT - 60)}, 100% 100%, 0 100%)` }}
        />

        <h2
          className="font-smooth absolute leading-none font-normal whitespace-nowrap"
          style={{ left: u(LEFT - 10), top: u(54), fontSize: u(135), letterSpacing: '-0.02em', color: RED, ...enter(0) }}
        >
          Take a Look.
        </h2>
        <p
          className="absolute whitespace-nowrap"
          style={{ left: u(LEFT), top: u(194), fontSize: u(32.5), lineHeight: u(32.5), letterSpacing: '-0.03em', ...enter(1) }}
        >
          A little preview of what I&rsquo;ve been creating
          <br />
          for coaches, consultants, and service-based entrepreneurs.
        </p>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Kind of work"
          className="absolute flex"
          style={{ left: u(LEFT), top: u(TAB.top), gap: u(TAB.gap), ...enter(2) }}
        >
          {TABS.map((t, i) => {
            const on = i === tab
            return (
              <button
                key={t.label}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(i)}
                className="flex cursor-pointer items-center text-white transition-[background-color,box-shadow,translate] duration-300 hover:-translate-y-0.5"
                style={{
                  width: u(TAB.width),
                  height: u(TAB.height),
                  borderRadius: u(9),
                  paddingLeft: u(27),
                  gap: u(16),
                  fontSize: u(25),
                  letterSpacing: '-0.03em',
                  background: on ? '#d62236' : '#6b6560',
                  boxShadow: on
                    ? `0 0 0 ${u(3)} #222222, 0 0 0 ${u(5)} rgba(214,34,54,0.7), 0 0 ${u(30)} rgba(214,34,54,0.55)`
                    : `0 ${u(8)} ${u(20)} rgba(0,0,0,0.25)`,
                }}
              >
                <span
                  className="block shrink-0 transition-colors duration-300"
                  style={{ width: u(23), height: u(23), borderRadius: u(3), background: on ? '#9e1222' : '#8d8781' }}
                />
                {t.label}
              </button>
            )
          })}
        </div>

        {/* The work */}
        <div
          ref={trackRef}
          key={tab}
          className="works-track works-swap no-scrollbar absolute right-0 left-0 flex cursor-grab snap-x snap-mandatory overflow-x-auto overflow-y-hidden select-none active:cursor-grabbing"
          style={{
            top: u(CARD.top - GLOW),
            gap: u(CARD.gap),
            padding: `${u(GLOW)} ${u(1920 - LEFT - CARD.width)} ${u(GLOW * 2.5)} ${u(LEFT)}`,
            scrollPaddingLeft: u(LEFT),
          }}
          role="tabpanel"
          aria-roledescription="carousel"
          aria-label={TABS[tab].label}
        >
          {TABS[tab].works.map((work, i) => (
            <div key={work.alt} className="shrink-0 snap-start" style={enter(3 + Math.min(i, 2))}>
              <img
                src={work.src}
                alt={work.alt}
                draggable="false"
                className="works-card block max-w-none bg-white object-cover"
                style={{ width: u(CARD.width), height: u(CARD.height), borderRadius: u(CARD.radius) }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Section 8: "Success Looks Good on You" */}
      <section
        id="success"
        className="relative z-10 w-full bg-[#222222]"
        style={{ '--u': 'calc(100cqw / 1920)', height: u(520), marginTop: '-2px' }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: LIGHT, clipPath: `polygon(0 0, 100% 0, 0 ${u(191)})` }}
        />
        <h2
          className="font-smooth absolute leading-none font-normal whitespace-nowrap"
          style={{ left: u(210), top: u(255), fontSize: u(70), color: RED, transform: 'rotate(-8deg)', transformOrigin: 'left bottom' }}
        >
          Success Looks Good on You
        </h2>
        <p
          className="absolute whitespace-nowrap text-white"
          style={{ left: u(205), top: u(392), fontSize: u(37), lineHeight: u(37), letterSpacing: '-0.05em' }}
        >
          <strong className="font-bold">Real stories. Bold moves. Meaningful progress.</strong>
          <br />
          See how others have turned their goals into reality and made their next big move with confidence.
        </p>
      </section>
    </>
  )
}
