import { useEffect, useRef } from 'react'
import pic1 from '../assets/pic1section7.webp'
import pic2 from '../assets/pic2section7.webp'
import pic3 from '../assets/pic3section7.webp'
import pic4 from '../assets/pic4section7.webp'
import useInView from '../hooks/useInView'
import { watchScroll } from '../hooks/nearScreen'
import { bookCall, HIRE_URL } from '../booking'

/*
 * From "i need help" to "Let's Get This Launch Moving.": the steps of working
 * together, as a row of slides (photo in a red frame, big step number, title
 * and copy), the next one peeking in at the right.
 *
 * The section pins and scrolling slides the row to the left, following the
 * scroll, so the steps out to the right come into view; once the last one's
 * copy is fully in (no empty space beside it) the page moves on. The whole section scales to fit the screen height,
 * so the heading and a full slide are always in view. Laid out on a
 * 1920 × 1240 artboard (Canva px; `--u` = one px).
 */
const u = (n) => `calc(${n} * var(--u))`

const HEIGHT = 1240
const RED = '#b8192b'
const PITCH = 1678 // one slide to the next
// The row stops with the last slide's copy (which ends CONTENT_RIGHT into the
// slide) this far in from the right edge of the screen.
const CONTENT_RIGHT = 1570
const END_MARGIN = 180
// Scroll (Canva px) per step, and a little extra at the end before moving on.
const STEP = 700
const START_HOLD = 640
const END_HOLD = 250

// The red frame. Each photo is a cutout at the same scale (0.5405), drawn
// over the frame: her head rises above its top and her coat can spill past
// its left edge; only the frame's bottom edge clips it.
const FRAME = { left: 118, top: 440, width: 440, height: 682, radius: 14 }
const SCALE = 0.5405

const STEPS = [
  {
    photo: pic1,
    natural: 814,
    at: { left: 118, top: 163 },
    alt: 'Jenesia Red, seated, in a burgundy leather coat',
    title: ['Let’s Talk About', 'Your Offer'],
    body: [
      ['We’ll discuss your offer, goals, and launch plans.'],
      [
        'I’ll help you figure out the strategy, identify what’s missing, and',
        'recommend the right tools and platforms for your needs.',
      ],
      [
        'No strings attached, even if you decide not to hire me.',
        'You’ll still walk away with valuable direction.',
      ],
    ],
  },
  {
    photo: pic2,
    natural: 937,
    at: { left: 55, top: 227 },
    alt: 'Jenesia Red in sunglasses and a red faux-fur coat',
    title: ['Your Personalized', 'Launch Plan'],
    body: [
      ['I’ll send you the planning document based on everything we discussed.'],
      [
        'You’ll get the checklist, the tasks that need to happen, and a breakdown',
        'of each project phase so you know exactly what’s ahead and what',
        'comes next.',
      ],
    ],
  },
  {
    photo: pic3,
    natural: 816,
    at: { left: 118, top: 228 },
    alt: 'Jenesia Red in a red double-breasted suit',
    title: ['Welcome to Your', 'Launch Ready Workspace'],
    body: [
      ['I’ll set up your personalized workspace.'],
      [
        'This includes the ChatGPT prompt vault, competitor research, customer',
        'journey map, project management tools, and everything we need to',
        'keep your project organized and moving.',
      ],
    ],
  },
  {
    photo: pic4,
    natural: 903,
    at: { left: 52, top: 251 },
    alt: 'Jenesia Red looking over her shoulder in a red fur coat',
    title: ['Phase 1:', 'Let’s Bring It to Life'],
    body: [
      [
        'We’ll get started with the first phase, beginning with initial mockup',
        'designs for your review and approval.',
      ],
      [
        'Once you’re happy with the direction, we go all in on production and turn',
        'the plan into reality.',
      ],
    ],
    cta: true,
  },
]
const LAST = (STEPS.length - 1) * PITCH
// The longest the pin can be; it's trimmed to fit the screen's width.
const PIN = START_HOLD + STEP * (STEPS.length - 1) + END_HOLD

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

export default function StepsSection() {
  const wrapRef = useRef(null)
  const trackRef = useRef(null)
  const [ref, inView] = useInView({ threshold: 0.3 })

  useEffect(() => {
    const wrap = wrapRef.current
    const track = trackRef.current
    if (!wrap || !track) return
    let frame = 0
    let target = 0
    let current = null
    const measure = () => {
      const section = track.parentElement
      const unit = section.offsetHeight / HEIGHT
      // How far the row travels, in steps: wider screens show more of it, so
      // it has less far to go.
      const shift = LAST + CONTENT_RIGHT + END_MARGIN - section.clientWidth / unit
      const end = clamp(shift, 0, LAST) / PITCH
      const height = u(HEIGHT + START_HOLD + STEP * end + END_HOLD)
      if (wrap.style.height !== height) wrap.style.height = height
      const rect = wrap.getBoundingClientRect()
      // Artboard px scrolled since the section pinned.
      const scrolled = (-rect.top - (HEIGHT * unit - window.innerHeight)) / unit
      target = clamp((scrolled - START_HOLD) / STEP, 0, end)
    }
    // The row eases toward where the scroll says it should be, so it glides
    // instead of jumping with each wheel tick.
    const tick = () => {
      frame = 0
      if (current === null) current = target
      current += (target - current) * 0.12
      if (Math.abs(target - current) < 0.0005) current = target
      track.style.transform = `translate3d(${u(-current * PITCH)}, 0, 0)`
      if (current !== target) frame = requestAnimationFrame(tick)
    }
    const onScroll = () => {
      measure()
      if (!frame) frame = requestAnimationFrame(tick)
    }
    onScroll()
    // Only while it is on (or near) the screen
    const stopWatching = watchScroll(wrap, onScroll)
    return () => {
      cancelAnimationFrame(frame)
      stopWatching()
    }
  }, [])

  // Staggered entrance by step (replays when you scroll back).
  const enter = (step) => ({
    opacity: inView ? 1 : 0,
    translate: `0 ${inView ? '0px' : u(30)}`,
    transition:
      'opacity 700ms ease-out, translate 800ms cubic-bezier(0.2, 0.8, 0.2, 1)',
    transitionDelay: `${step * 120}ms`,
  })

  return (
    <div
      ref={wrapRef}
      className="relative w-full bg-[#222222]"
      style={{
        // Fits the screen height (and never wider than the page)
        '--u': `min(100cqw / 1920, 100vh / ${HEIGHT})`,
        height: u(HEIGHT + PIN),
      }}
    >
      <section
        ref={ref}
        id="steps"
        className="sticky w-full overflow-hidden text-white"
        style={{ top: `calc(100vh - ${u(HEIGHT)})`, height: u(HEIGHT) }}
      >
        <h2
          className="absolute font-bold whitespace-nowrap"
          style={{
            left: u(109),
            top: u(114),
            fontSize: u(76),
            lineHeight: u(86),
            letterSpacing: '-0.06em',
            ...enter(0),
          }}
        >
          From{' '}
          <span
            className="font-bestie inline-block font-normal"
            style={{
              color: RED,
              fontSize: '0.86em',
              letterSpacing: '-0.04em',
              transform: 'rotate(-5deg)',
              margin: '0 0.08em 0 0.2em',
            }}
          >
            &ldquo;i need help&rdquo;
          </span>{' '}
          to
          <br />
          &quot;Let&apos;s Get This Launch Moving.&quot;
        </h2>

        {/* The row of steps */}
        <div ref={trackRef} className="absolute inset-0 will-change-transform" style={enter(1)}>
          {STEPS.map((step, i) => (
            <div key={step.title.join(' ')} className="absolute top-0 h-full" style={{ left: u(i * PITCH), width: u(PITCH) }}>
              {/* Red frame, with the photo over it (head above the top) */}
              <div
                className="absolute"
                style={{
                  left: u(FRAME.left),
                  top: u(FRAME.top),
                  width: u(FRAME.width),
                  height: u(FRAME.height),
                  border: `${u(2.5)} solid ${RED}`,
                  borderRadius: u(FRAME.radius),
                }}
              />
              <img
                src={step.photo}
                fetchPriority="low"
                decoding="sync"
                alt={step.alt}
                className="absolute max-w-none select-none"
                draggable="false"
                style={{
                  left: u(step.at.left),
                  top: u(step.at.top),
                  width: u(step.natural * SCALE),
                  // Cut off at the frame's bottom edge only
                  clipPath: `inset(0 -100% calc(100% - ${u(FRAME.top + FRAME.height - step.at.top)}) -100%)`,
                }}
              />

              {/* Step number, with the title just after it */}
              <div className="absolute flex items-start" style={{ left: u(657), top: u(542) }}>
                <span
                  className="font-bold leading-none"
                  style={{ fontSize: u(146), letterSpacing: '-0.07em', color: RED }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3
                  className="font-bold whitespace-nowrap"
                  style={{
                    marginLeft: u(27),
                    marginTop: u(11),
                    fontSize: u(51.5),
                    lineHeight: u(54),
                    letterSpacing: '-0.06em',
                  }}
                >
                  {step.title[0]}
                  <br />
                  {step.title[1]}
                </h3>
              </div>
              <div
                className="absolute font-medium whitespace-nowrap"
                style={{ left: u(657), top: u(720), fontSize: u(29), lineHeight: u(28.6), letterSpacing: '-0.045em' }}
              >
                {step.body.map((para, k) => (
                  <p key={k} style={{ marginTop: k ? u(31) : 0 }}>
                    {para.map((line, j) => (
                      <span key={j}>
                        {j > 0 && <br />}
                        {line}
                      </span>
                    ))}
                  </p>
                ))}
                {step.cta && (
                  <a
                    href={HIRE_URL}
                    target="_blank"
                    rel="noreferrer"
                    onClick={bookCall}
                    className="inline-flex items-center font-bold text-white transition-transform duration-300 hover:-translate-y-0.5 hover:brightness-110"
                    style={{
                      marginTop: u(48),
                      background: '#d62236',
                      borderRadius: u(8),
                      padding: `${u(20)} ${u(50)}`,
                      fontSize: u(28),
                      letterSpacing: '-0.04em',
                      boxShadow: `0 ${u(10)} ${u(30)} rgba(214,34,54,0.3)`,
                    }}
                  >
                    HIRE ME. LET’S TALK →
                  </a>
                )}
              </div>

              {/* Divider before the next step */}
              {i < STEPS.length - 1 && (
                <span
                  className="absolute block"
                  style={{ left: u(1664), top: u(356), width: u(2), height: u(1199 - 356), background: 'rgba(255,255,255,0.22)' }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Rule along the bottom */}
        <span
          className="absolute right-0 left-0 block"
          style={{ top: u(1199), height: u(2), background: 'rgba(255,255,255,0.22)' }}
        />
      </section>
    </div>
  )
}
