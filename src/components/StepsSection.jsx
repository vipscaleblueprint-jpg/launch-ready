import { useEffect, useRef } from 'react'
import photo from '../assets/pic1section7.png'
import useInView from '../hooks/useInView'

/*
 * From "i need help" to "Let's Get This Launch Moving.": the steps of working
 * together, as a row of slides (photo in a red frame, big step number, title
 * and copy), the next one peeking in at the right.
 *
 * The section pins and scrolling slides the row to the left, following the
 * scroll, so the steps out to the right come into view; after the last one
 * the page moves on. The whole section scales to fit the screen height,
 * so the heading and a full slide are always in view. Laid out on a
 * 1920 × 1240 artboard (Canva px; `--u` = one px).
 */
const u = (n) => `calc(${n} * var(--u))`

const HEIGHT = 1240
const RED = '#b8192b'
const PITCH = 1678 // one slide to the next
// Scroll (Canva px) per step, and a little extra at the end before moving on.
const STEP = 700
const END_HOLD = 250

// The photo (a cutout, so her head rises above the frame) at 440 / 814 of
// its size; the frame clips its sides and bottom.
const FRAME = { left: 118, top: 440, width: 440, height: 682, radius: 14 }
const PHOTO_TOP = 163

// Step 01 is from the Canva design; 02–04 are drafts (same photo for now).
const STEPS = [
  {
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
    title: ['We Map Out', 'Your Launch'],
    body: [
      ['Together we turn your offer into a clear launch plan.'],
      [
        'You’ll know exactly which pages, emails and tech you need,',
        'and the timeline for getting it all built.',
      ],
      ['No guesswork, no surprises,', 'just a plan you can see from start to finish.'],
    ],
  },
  {
    title: ['I Build', 'Everything'],
    body: [
      ['Sales page, funnel, emails and tech, done for you.'],
      [
        'I write, design and connect every piece, then send it your way',
        'to review, and refine it until it feels exactly like you.',
      ],
      ['You stay focused on your audience', 'while your launch comes together.'],
    ],
  },
  {
    title: ['We Launch,', 'Together'],
    body: [
      ['Everything is tested before it goes live.'],
      [
        'On launch day I’m right there with you, watching the numbers',
        'and fixing anything that needs a tweak, fast.',
      ],
      ['You open the doors with confidence,', 'knowing it all works.'],
    ],
  },
]
const PIN = STEP * (STEPS.length - 1) + END_HOLD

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
    const update = () => {
      frame = 0
      const rect = wrap.getBoundingClientRect()
      const unit = rect.height / (HEIGHT + PIN)
      // Artboard px scrolled since the section pinned.
      const scrolled = (-rect.top - (HEIGHT * unit - window.innerHeight)) / unit
      // The row slides left with the scroll, one slide per STEP.
      const slid = clamp(scrolled / STEP, 0, STEPS.length - 1)
      track.style.transform = `translate3d(${u(-slid * PITCH)}, 0, 0)`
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
                src={photo}
                alt={i === 0 ? 'Jenesia Red, seated, in a burgundy leather coat' : ''}
                className="absolute max-w-none select-none"
                draggable="false"
                style={{
                  left: u(FRAME.left),
                  top: u(PHOTO_TOP),
                  width: u(FRAME.width),
                  // Clipped to the frame's sides and bottom
                  clipPath: `inset(0 0 calc(100% - ${u(FRAME.top + FRAME.height - PHOTO_TOP)}) 0 round 0 0 ${u(FRAME.radius)} ${u(FRAME.radius)})`,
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
