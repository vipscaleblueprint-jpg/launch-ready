import { useEffect, useRef, useState } from 'react'
import useInView from '../hooks/useInView'
import portrait from '../assets/picsection5.webp'
import { SPLIT, STRING, STRING_BOTTOM, STRING_TOP, stringTip } from './fateString'
import RedString from './RedString'

/*
 * "Here's everything I'm taking off your plate...": a numbered list on the
 * dark stage. One item is open at a time (its title on a red marker stroke,
 * its description below; the rest grey).
 *
 * Once the list is all on screen the section pins, and scrolling steps
 * through the items, 01 → 04; after the last one the page moves on.
 * Clicking a title scrolls to its step. Laid out on a 1920 × 940 artboard
 * (Canva px; `--u` = one px).
 */
const u = (n) => `calc(${n} * var(--u))`

const HEIGHT = 940
// Scroll distance (Canva px) each item stays open while the section is pinned.
const STEP = 360

// Items 02–04's descriptions are drafts (only 01's is in the Canva design).
const ITEMS = [
  {
    title: 'Your On-Call Launch Bestie',
    body: [
      'Questions at midnight? Need help figuring out the next move? I’m just a',
      'message away. Think of me as your go-to launch partner, ready to jump in and',
      'help you navigate the process, wherever you are and whenever you need me.',
    ],
  },
  {
    title: 'Your Entire Funnel, Built',
    body: [
      'Sales page, opt-in, checkout, thank-you page and every email in between.',
      'I build the whole path from first click to purchase, so each step leads',
      'naturally to the next and nothing falls through the cracks.',
    ],
  },
  {
    title: 'The Tech Stuff? Handled.',
    body: [
      'Domains, integrations, payments, automations and testing. I connect it all',
      'and make sure it works, so you never have to wrestle with settings or',
      'wonder whether that checkout link is broken.',
    ],
  },
  {
    title: 'Your Next Move, Already in Sight',
    body: [
      'Launch day isn’t the finish line. You’ll walk away with a clear plan for',
      'what comes next, so you can keep the momentum going long after the',
      'doors open.',
    ],
  },
]

const PIN = STEP * ITEMS.length // pinned scroll: one step per item

const HEADING = { size: 57, lineHeight: 62 }
const SCRIPT_SIZE = 59
const TITLE = { size: 48, lineHeight: 51 }
const BODY = { size: 22, lineHeight: 26 }
const NUMBER = 25

export default function PlateSection() {
  const [open, setOpen] = useState(0)
  const [ref, inView] = useInView({ threshold: 0.3 })
  const wrapRef = useRef(null)
  const scrollerRef = useRef(null)
  const stringRef = useRef(null)

  // Geometry of the pin: where it starts (px into the wrapper) and px per step.
  const pinMetrics = () => {
    const wrap = wrapRef.current
    const unit = wrap.getBoundingClientRect().width / 1920
    // (negative when the section is shorter than the screen: it pins early)
    return { start: HEIGHT * unit - window.innerHeight, step: STEP * unit }
  }

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    // The page panel that scrolls (the window, if none).
    let scroller = wrap.parentElement
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) {
      scroller = scroller.parentElement
    }
    scrollerRef.current = scroller ?? document.scrollingElement
    let frame = 0
    const update = () => {
      frame = 0
      const { start, step } = pinMetrics()
      const wrapTop = wrap.getBoundingClientRect().top
      const scrolled = -wrapTop - start
      // The tail of the red string from the section above (this section's
      // top is at its artboard y SPLIT, as long as this one isn't pinned).
      const unit = wrap.getBoundingClientRect().width / 1920
      stringRef.current?.reveal(stringTip(wrapTop - SPLIT * unit, unit))
      setOpen(Math.min(ITEMS.length - 1, Math.max(0, Math.floor(scrolled / step))))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // Clicking a title scrolls to the middle of its step.
  const goTo = (i) => {
    const scroller = scrollerRef.current
    if (!scroller) return setOpen(i)
    const { start, step } = pinMetrics()
    const wrapTop = wrapRef.current.getBoundingClientRect().top
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scroller.scrollTo({
      top: scroller.scrollTop + wrapTop + start + (i + 0.5) * step,
      behavior: smooth ? 'smooth' : 'auto',
    })
  }

  // Blur-in entrance, staggered by step (replays when you scroll back).
  const enter = (step) => ({
    opacity: inView ? 1 : 0,
    filter: inView ? 'none' : `blur(${u(12)})`,
    transform: `translateY(${inView ? '0px' : u(30)})`,
    transition:
      'opacity 700ms ease-out, filter 800ms ease-out, transform 800ms cubic-bezier(0.2, 0.8, 0.2, 1)',
    transitionDelay: `${step * 110}ms`,
  })

  return (
    <div
      ref={wrapRef}
      className="relative w-full"
      style={{ '--u': 'calc(100cqw / 1920)', height: u(HEIGHT + PIN) }}
    >
      <section
        ref={ref}
        id="plate"
        className="plate-stage sticky w-full text-white"
        style={{
          // Pinned with its bottom at the bottom of the screen
          top: `calc(100vh - ${u(HEIGHT)})`,
          height: u(HEIGHT),
        }}
      >
        <div className="pointer-events-none absolute right-0 bottom-0 overflow-hidden select-none" style={{ width: u(755) }}>
          <svg width="0" height="0" aria-hidden="true" className="absolute">
            <defs>
              <filter id="plate-edge-soften" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation=".045" />
              </filter>
              <mask id="plate-portrait-sharp" maskContentUnits="objectBoundingBox" mask-type="luminance">
                <rect width="1" height="1" fill="white" />
                <path
                  d="M-.2 1.02 C.2 .87 .35 .9 .57 .85 S.77 .63 .9 .58 Q1 .53 1.2 .45 V1.2 H-.2 Z"
                  fill="black"
                  filter="url(#plate-edge-soften)"
                />
              </mask>
              <mask id="plate-portrait-soft" maskContentUnits="objectBoundingBox" mask-type="alpha">
                <path
                  d="M-.2 1.02 C.2 .87 .35 .9 .57 .85 S.77 .63 .9 .58 Q1 .53 1.2 .45 V1.2 H-.2 Z"
                  fill="white"
                  filter="url(#plate-edge-soften)"
                />
              </mask>
            </defs>
          </svg>
          <img src={portrait} loading="lazy" alt="" aria-hidden="true" className="plate-portrait-soft absolute inset-0 h-full w-full" />
          <img src={portrait} loading="lazy" alt="Jenesia Red holding a red telephone" className="plate-portrait-sharp block w-full" />
        </div>

        {/* Tail of the red string from the section above, with its tassel
            level with the heading. Drawn here so it stays put while this
            section is pinned. */}
        <RedString
          ref={stringRef}
          points={STRING}
          top={STRING_TOP}
          bottom={STRING_BOTTOM}
          clip={[SPLIT - 60, STRING_BOTTOM + 60]}
          style={{
            top: u(STRING_TOP - SPLIT),
            width: u(1920),
            height: u(STRING_BOTTOM - STRING_TOP),
          }}
        />

        <h2
          className="absolute font-normal whitespace-nowrap"
          style={{ left: u(200), top: u(140), ...enter(0) }}
        >
          <span
            className="block font-bold text-white"
            style={{
              fontSize: u(HEADING.size),
              lineHeight: u(HEADING.lineHeight),
              letterSpacing: '-0.06em',
            }}
          >
            Here&rsquo;s everything
          </span>
          {/* Keep the script within the left column. */}
          <span
            className="font-smooth block w-max text-brand-red-dark"
            style={{
              fontSize: u(SCRIPT_SIZE),
              lineHeight: 1,
              marginTop: u(4),
              marginLeft: u(-4),
              transform: 'rotate(-3deg)',
              transformOrigin: 'left center',
            }}
          >
            I&rsquo;m taking off your plate...
          </span>
        </h2>

        <ol className="absolute" style={{ left: u(204), top: u(320), width: u(925) }}>
          {ITEMS.map((item, i) => {
            const isOpen = open === i
            return (
              <li
                key={item.title}
                className="plate-item"
                data-open={isOpen || undefined}
                style={{
                  borderTop: i ? `${u(2)} solid rgba(255,255,255,0.32)` : undefined,
                  ...enter(1 + i),
                }}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => goTo(i)}
                  className="flex w-full cursor-pointer items-center text-left"
                  style={{ paddingTop: u(16) }}
                >
                  <span className="shrink-0" style={{ width: u(68), fontSize: u(NUMBER) }}>
                    <span className="plate-num inline-block font-bold" style={{ letterSpacing: '-0.02em' }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </span>
                  <span
                    className="plate-title relative font-bold whitespace-nowrap"
                    style={{
                      fontSize: u(TITLE.size),
                      lineHeight: u(TITLE.lineHeight),
                      letterSpacing: '-0.01em',
                    }}
                  >
                    {/* Red marker stroke behind the open title */}
                    <span
                      aria-hidden="true"
                      className="plate-mark absolute"
                      style={{ left: u(-6), right: u(-12), top: `calc(50% - ${u(6)})`, height: u(29) }}
                    />
                    <span className="relative">{item.title}</span>
                  </span>
                </button>
                <div className="plate-body grid">
                  <div className="overflow-hidden">
                    <p
                      className="font-normal"
                      style={{
                        marginLeft: u(62),
                        paddingTop: u(10),
                        fontSize: u(BODY.size),
                        lineHeight: u(BODY.lineHeight),
                        letterSpacing: '-0.015em',
                      }}
                    >
                      {item.body.join(' ')}
                    </p>
                  </div>
                </div>
                <div className="plate-gap" />
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}
