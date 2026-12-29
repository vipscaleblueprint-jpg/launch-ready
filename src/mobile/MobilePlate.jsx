import { useEffect, useRef, useState } from 'react'
import useInView from '../hooks/useInView'
import { watchScroll } from '../hooks/nearScreen'
import portrait from '../assets/picsection5.webp'
import { m, MOBILE_PLATE_PIN } from './units'
import { ALT } from '../seo/content'

/*
 * Phone version of "Here's everything I'm taking off your plate...": the same
 * four items step open 01 → 04 as you scroll (unopened items stay blurred);
 * tapping a title scrolls directly to its step. Each step is also a scroll stop
 * that a swipe can't fly past, so one hard swipe moves one item, not all four.
 * Open-state styling comes from `.plate-*` in index.css plus `.m-plate-item` blur in mobile.css.
 */
const ITEMS = [
  {
    title: 'Your On-Call Launch Bestie',
    body: 'Questions at midnight? I’m just a message away. Think of me as your go-to launch partner, ready to help you, wherever you are and whenever you need me.',
  },
  {
    title: 'Your Entire Funnel, Built',
    body: 'Sales page, Opt-ins, Tags, Master Sequences, you’ll have a complete funnel built from curious visitor to paying customer.',
  },
  {
    title: 'The Tech Stuff? Handled.',
    body: 'Domains, integrations, payments, and automations? Consider it taken care of. I’ll get the important pieces connected so you’re not stuck troubleshooting tech at the last minute.',
  },
  {
    title: 'Your Next Move, Already in Sight',
    body: 'The launch doesn’t end when you hit publish. You’ll know what comes next. No launching and then wondering, “Okay... now what?”',
  },
]

const clamp01 = (v) => Math.min(1, Math.max(0, v))

// Where step i rests, as a fraction of the pinned scroll: the first as the
// section pins, the last just before it lets go.
const stopAt = (i) => i / (ITEMS.length - 1)

/*
 * One swipe goes no further than the next stop. CSS snapping (see the markers
 * below) settles a normal swipe on a step, but a hard one still flies past, so
 * each touch notes the stops on either side of where it began and halts the
 * scroll there. Returns a function that removes it all.
 */
function holdAtStops(scroller, wrap, section) {
  let min = -Infinity
  let max = Infinity
  let touching = false
  let frame = 0

  const unfreeze = () => {
    frame = 0
    scroller.style.overflowY = ''
  }
  // A tap or key press may scroll the page somewhere on purpose: let it.
  const release = () => {
    min = -Infinity
    max = Infinity
  }
  const onTouchStart = () => {
    touching = true
    release()
    const travel = wrap.getBoundingClientRect().height - section.getBoundingClientRect().height
    if (travel <= 0) return
    const top = scroller.scrollTop
    const wrapTop = wrap.getBoundingClientRect().top - scroller.getBoundingClientRect().top + top
    const stops = ITEMS.map((_, i) => wrapTop + stopAt(i) * travel)
    max = stops.find((stop) => stop > top + 8) ?? Infinity
    min = stops.findLast((stop) => stop < top - 8) ?? -Infinity
  }
  const onTouchEnd = (event) => {
    if (event.touches.length) return
    touching = false
    if (scroller.style.overflowY && !frame) frame = requestAnimationFrame(unfreeze)
  }
  const onScroll = () => {
    const top = scroller.scrollTop
    const limit = top > max + 1 ? max : top < min - 1 ? min : null
    if (limit === null) return
    // Not scrollable for a moment: that is what ends the momentum.
    scroller.style.overflowY = 'hidden'
    scroller.scrollTo({ top: limit, behavior: 'instant' })
    if (!touching && !frame) frame = requestAnimationFrame(unfreeze)
  }

  const passive = { passive: true }
  scroller.addEventListener('touchstart', onTouchStart, passive)
  scroller.addEventListener('touchend', onTouchEnd, passive)
  scroller.addEventListener('touchcancel', onTouchEnd, passive)
  scroller.addEventListener('scroll', onScroll, passive)
  window.addEventListener('click', release, true)
  window.addEventListener('keydown', release, true)
  return () => {
    cancelAnimationFrame(frame)
    unfreeze()
    scroller.removeEventListener('touchstart', onTouchStart)
    scroller.removeEventListener('touchend', onTouchEnd)
    scroller.removeEventListener('touchcancel', onTouchEnd)
    scroller.removeEventListener('scroll', onScroll)
    window.removeEventListener('click', release, true)
    window.removeEventListener('keydown', release, true)
  }
}

export default function MobilePlate() {
  const [open, setOpen] = useState(0)
  const wrapRef = useRef(null)
  const scrollerRef = useRef(null)
  const [ref, inView] = useInView({ threshold: 0.12 })

  useEffect(() => {
    const wrap = wrapRef.current
    const section = ref.current
    if (!wrap || !section) return

    let scroller = wrap.parentElement
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) {
      scroller = scroller.parentElement
    }
    scrollerRef.current = scroller ?? document.scrollingElement

    let frame = 0
    const update = () => {
      frame = 0
      const rect = wrap.getBoundingClientRect()
      const secRect = section.getBoundingClientRect()
      const travel = rect.height - secRect.height
      if (travel <= 0) return
      const p = clamp01(-rect.top / travel)
      setOpen(Math.min(ITEMS.length - 1, Math.max(0, Math.floor(p * ITEMS.length))))
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    // Only while it is on (or near) the screen
    const stopWatching = watchScroll(wrap, onScroll)
    const stopHolding = holdAtStops(scrollerRef.current, wrap, section)
    return () => {
      stopHolding()
      cancelAnimationFrame(frame)
      stopWatching()
    }
  }, [ref])

  const goTo = (i) => {
    const wrap = wrapRef.current
    const section = ref.current
    const scroller = scrollerRef.current
    if (!wrap || !section || !scroller) return setOpen(i)
    const travel = wrap.getBoundingClientRect().height - section.getBoundingClientRect().height
    if (travel <= 0) return setOpen(i)
    const scrollerTop = scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top
    const wrapTop = wrap.getBoundingClientRect().top - scrollerTop + scroller.scrollTop
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scroller.scrollTo({
      top: wrapTop + stopAt(i) * travel,
      behavior: smooth ? 'smooth' : 'auto',
    })
  }

  const enter = (step) => ({
    opacity: inView ? 1 : 0,
    transform: `translateY(${inView ? '0px' : m(20)})`,
    transition: 'opacity 700ms ease-out, transform 800ms cubic-bezier(0.2, 0.8, 0.2, 1)',
    transitionDelay: `${step * 100}ms`,
  })

  return (
    <div
      ref={wrapRef}
      className="mobile-root relative z-20"
      style={{
        marginTop: 'clamp(calc(-116 * var(--m)), calc(635 * var(--m) - 100dvh), calc(-24 * var(--m)))',
        height: `calc(100dvh + ${MOBILE_PLATE_PIN})`,
      }}
    >
      {/* The scroll stops (the page scroller in MobileApp snaps to them) */}
      {ITEMS.map((item, i) => (
        <div
          key={item.title}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 h-px snap-start snap-always"
          style={{ top: `calc(${MOBILE_PLATE_PIN} * ${stopAt(i)})` }}
        />
      ))}
      <section
        ref={ref}
        id="plate"
        className="plate-stage sticky top-0 flex min-h-dvh flex-col justify-between overflow-hidden text-white"
        style={{ padding: `${m(48)} ${m(24)} 0` }}
      >
        <div>
          <h2 className="font-normal" style={enter(0)}>
            <span className="block font-bold" style={{ fontSize: m(30), lineHeight: 1.05, letterSpacing: '-0.06em' }}>
              Here&rsquo;s everything
            </span>
            <span
              className="font-smooth block text-brand-red-dark"
              style={{
                fontSize: m(25),
                lineHeight: 0.96,
                rotate: '-3deg',
                transformOrigin: 'left center',
                // The script font's tall "f" loops and swashes overshoot the line box, and mobile
                // browsers clip glyphs to the composited layer's box. Pad the box so nothing is
                // cut, with equal negative margins so the layout doesn't move.
                padding: `${m(14)} ${m(16)} ${m(10)} 0`,
                margin: `${m(-2)} ${m(-16)} ${m(-10)} 0`,
              }}
            >
              I&rsquo;m taking off
              <br />
              your plate...
            </span>
          </h2>

          <ol style={{ marginTop: m(24) }}>
            {ITEMS.map((item, i) => {
              const isOpen = open === i
              return (
                <li
                  key={item.title}
                  className="plate-item m-plate-item"
                  data-open={isOpen || undefined}
                  style={{ borderTop: i ? '1px solid rgba(255,255,255,0.32)' : undefined, ...enter(1 + i) }}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => goTo(i)}
                    className="flex w-full cursor-pointer items-start text-left"
                    style={{ padding: `${m(13)} 0`, gap: m(10) }}
                  >
                    <span
                      className="plate-num shrink-0 font-bold"
                      style={{ width: m(22), paddingTop: m(5), fontSize: m(10), color: isOpen ? '#e0364b' : '#8a8a8a' }}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span
                      className="plate-title relative font-bold"
                      style={{ fontSize: m(16.5), lineHeight: 1.15, letterSpacing: '-0.02em' }}
                    >
                      {/* Red marker stroke behind the open title */}
                      <span
                        aria-hidden="true"
                        className="plate-mark absolute"
                        style={{ left: m(-5), right: m(-5), bottom: '0.06em', height: '0.34em' }}
                      />
                      <span className="relative">{item.title}</span>
                    </span>
                  </button>
                  <div className="plate-body grid">
                    <div className="overflow-hidden">
                      <p
                        style={{
                          marginLeft: m(32),
                          paddingBottom: m(16),
                          fontSize: m(12.2),
                          lineHeight: 1.42,
                          letterSpacing: '-0.015em',
                          color: '#e4e4e4',
                        }}
                      >
                        {item.body}
                      </p>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        {/* As on desktop, her portrait anchors to the bottom; MobileWorks's slanted
            marquee strip slides cleanly over the lower edge with zero seam. */}
        <div className="pointer-events-none relative flex-1 select-none" style={{ minHeight: m(200), marginInline: m(-24) }}>
          <img loading="lazy" decoding="async"
            src={portrait}
            alt={ALT.telephone}
            width={1200}
            height={1636}
            className="absolute right-0 bottom-0 block w-auto max-w-none"
            style={{ height: `clamp(${m(230)}, (100dvh - ${m(438)}) * 1.31, ${m(450)})`, ...enter(5) }}
          />
        </div>
      </section>
    </div>
  )
}
