import { useCallback, useEffect, useRef, useState } from 'react'
import introVideo from '../assets/phone-intro.mp4'
import loopVideo from '../assets/phone-loop.mp4'
import Signature from '../components/Signature'
import useParallax from '../hooks/useParallax'
import { m } from './units'
import { bookCall, HIRE_URL } from '../booking'

/*
 * Phone version of the first screen after the hero: the same video (the intro
 * plays once, then the seamless loop clip takes over) with the copy over it.
 *
 * The text moves as on desktop: a staggered fade-up while the whole block
 * swings in from a steep angle, then it lags and fades as you scroll away.
 *
 * The videos are phone cuts of desktop's two clips: cropped to the middle half
 * of the frame, with the crop following her already baked into the intro, so
 * nothing has to be moved while they play. (H.264, which every phone decodes in
 * hardware.) Rebuild them if the desktop clips change. The copy sits along the
 * bottom over a shade, with the desktop's signature running off the edge. The
 * playback logic is the same as PortfolioSection's (see there for why the loop
 * is two clips swapped).
 */

// Text timing and motion match PortfolioSection.
const REVEAL_AT = 1 // second of the intro at which the copy fades in
const SIGN_AT = 3.5 // second at which the signature writes itself in
const TILT_ENTRY = 'rotateX(14deg) rotateY(42deg)' // where the copy swings in from
const TILT_REST = 'rotateX(0deg) rotateY(0deg)'
const TILT_ENTRY_MS = 2200
const TILT_ENTRY_DELAY = 400
const PARALLAX_COPY = 0.25
const PARALLAX_FADE = 1.5
const BLEND = 0.2 // seconds of blend from the intro into the loop

const RED = '#e3293d'

const TIGHT = '-0.065em'

// Case studies' marquee strip: its slant drop + thickness (m units on a 390 screen)
const WORK_STRIP_CLEARANCE = 34 + 38

// Scroll so the case studies section fills the screen with the strip (and the
// section above it) just off the top. Layout above can still be shifting while
// a smooth scroll runs, so re-aim until the target holds still.
function goToWork(e) {
  const anchor = document.getElementById('work')
  const scroller = e.currentTarget.closest('.overflow-y-auto')
  if (!anchor || !scroller) return
  e.preventDefault()
  const aim = () =>
    scroller.scrollTop +
    anchor.getBoundingClientRect().top -
    scroller.getBoundingClientRect().top +
    (scroller.clientWidth * WORK_STRIP_CLEARANCE) / 390
  scroller.scrollTo({ top: aim(), behavior: 'smooth' })
  let lastTop = -1
  let idle = 0
  let frames = 0
  const settle = () => {
    const top = scroller.scrollTop
    idle = Math.abs(top - lastTop) < 0.5 ? idle + 1 : 0
    lastTop = top
    // Scrolling has stopped: fix any shortfall, then stop watching.
    if (idle >= 6) {
      const target = aim()
      if (Math.abs(top - target) > 1.5) scroller.scrollTo({ top: target, behavior: 'auto' })
      return
    }
    if (++frames < 240) requestAnimationFrame(settle)
  }
  requestAnimationFrame(settle)
}

export default function MobilePortfolio({ active }) {
  const videos = useRef([])
  const switching = useRef(false)
  const current = useRef(0)
  const started = useRef(false)
  const onScreen = useRef(false)
  const resumeWatch = useRef(() => {})
  const sectionRef = useRef(null)
  const [revealed, setRevealed] = useState(false)
  const [signed, setSigned] = useState(false)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  useParallax(sectionRef)

  const handoff = useCallback((nextIdx) => {
    if (switching.current) return
    switching.current = true
    const prev = videos.current[current.current]
    const next = videos.current[nextIdx]
    if (next.currentTime !== 0) next.currentTime = 0
    const shown = () =>
      new Promise((resolve) =>
        next.requestVideoFrameCallback ? next.requestVideoFrameCallback(() => resolve()) : resolve(),
      )
    next
      .play()
      .then(shown)
      .then(() => {
        const blend = prev === videos.current[0] ? BLEND : 0
        next.style.transition = `opacity ${blend}s linear`
        next.style.zIndex = '3'
        if (prev !== videos.current[0]) prev.style.zIndex = '2'
        next.style.opacity = '1'
        current.current = nextIdx
        setRevealed(true)
        setSigned(true)
        setTimeout(() => {
          prev.pause()
          if (prev !== videos.current[0]) {
            prev.style.transition = 'none'
            prev.style.opacity = '0'
            prev.currentTime = 0
          }
          switching.current = false
        }, blend * 1000 + 30)
      })
      .catch(() => {
        switching.current = false
      })
  }, [])

  useEffect(() => {
    const first = videos.current[0]
    if (!active || !first) return
    started.current = true
    current.current = 0
    first.currentTime = 0
    // If this runs again (e.g. a live reload), take the loop clips off the top
    for (const v of videos.current.slice(1)) {
      v.pause()
      v.style.opacity = '0'
      v.style.zIndex = '0'
    }
    first.play().catch(() => {
      setRevealed(true)
      setSigned(true)
    })

    let raf = 0
    const watch = () => {
      if (!onScreen.current) {
        raf = 0
        return
      }
      const v = videos.current[current.current]
      if (current.current === 0) {
        if (v.currentTime >= REVEAL_AT) setRevealed(true)
        if (v.currentTime >= SIGN_AT) setSigned(true)
      }
      const lead = current.current === 0 ? BLEND : 1 / 60
      if (v && v.duration && v.currentTime >= v.duration - lead) {
        handoff(current.current === 1 ? 2 : 1)
      }
      raf = requestAnimationFrame(watch)
    }
    raf = requestAnimationFrame(watch)
    resumeWatch.current = () => {
      if (!raf) raf = requestAnimationFrame(watch)
    }
    return () => {
      cancelAnimationFrame(raf)
      resumeWatch.current = () => {}
    }
  }, [active, handoff])

  // The videos only play while the section is on screen and the tab is visible.
  useEffect(() => {
    const section = sectionRef.current
    let intersecting = false
    const apply = () => {
      const on = intersecting && !document.hidden
      if (on === onScreen.current) return
      onScreen.current = on
      if (!started.current) return
      if (on) {
        videos.current[current.current]?.play().catch(() => {})
        resumeWatch.current()
      } else {
        for (const v of videos.current) v?.pause()
      }
    }
    const io = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting
      apply()
    })
    io.observe(section)
    document.addEventListener('visibilitychange', apply)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', apply)
    }
  }, [])

  const handleEnded = (i) => {
    setRevealed(true)
    if (i === current.current) handoff(i === 1 ? 2 : 1)
  }

  const reveal = (step) => ({
    opacity: revealed ? 1 : 0,
    transform: revealed ? 'translateY(0)' : `translateY(${m(24)})`,
    transition: 'opacity 700ms ease-out, transform 700ms cubic-bezier(0.2, 0.8, 0.2, 1)',
    transitionDelay: revealed ? `${step * 110}ms` : '0ms',
  })

  return (
    <section
      ref={sectionRef}
      id="portfolio"
      className="mobile-root mobile-hero relative h-full w-full overflow-hidden text-white"
      style={{
        backgroundColor: '#8c1b1f',
        // The video frame: big enough to cover the width with her in the middle
        '--fh': 'max(80dvh, 115vw)',
        '--fw': 'calc(var(--fh) * 16 / 9)',
      }}
    >
      {/* The video frame (half as wide as the 16:9 original, her in the middle).
          The top of her head is 16% down it, so this puts it near the top. */}
      <div
        className="absolute"
        style={{
          width: 'calc(var(--fw) / 2)',
          height: 'var(--fh)',
          left: 'calc(50% - var(--fw) / 4)',
          top: 'calc(7% - 0.162 * var(--fh))',
        }}
      >
        {[introVideo, loopVideo, loopVideo].map((src, i) => (
          <video
            key={i}
            ref={(el) => {
              videos.current[i] = el
            }}
            src={src}
            muted
            playsInline
            preload={active || i === 0 ? 'auto' : 'none'}
            onEnded={() => handleEnded(i)}
            onError={() => setRevealed(true)}
            className="absolute inset-0 h-full w-full object-fill"
            style={{ opacity: i === 0 ? 1 : 0, zIndex: i === 0 ? 1 : 0 }}
          />
        ))}
        {/* Fades the video's bottom into the red. A gradient over it, not a
            mask: masking a playing video is costly on phones. */}
        <div
          className="pointer-events-none absolute inset-x-0 -bottom-px z-[4]"
          style={{ height: '22%', background: 'linear-gradient(to bottom, transparent, #8c1b1f 99%)' }}
        />
      </div>
      {/* Shade behind the copy, lifting back to red under the signature */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[4]"
        style={{
          height: m(480),
          background:
            'linear-gradient(to bottom, transparent, rgb(44 6 9 / 0.72) 28%, rgb(44 6 9 / 0.93) 48%, rgb(58 8 12 / 0.95) 76%, #8c1b1f 97%)',
        }}
      />

      <div
        className="absolute inset-x-0 z-10"
        style={{
          bottom: `calc(${m(82)} + env(safe-area-inset-bottom, 0px))`,
          paddingInline: m(22),
          textShadow: '0 2px 16px rgba(18, 3, 5, 0.55)',
          // `translate`, not `transform`: the swing-in owns `transform`
          translate: `0 calc(var(--scrolled, 0px) * ${PARALLAX_COPY})`,
          opacity: `calc(1 - var(--progress, 0) * ${PARALLAX_FADE})`,
          transform: `perspective(${m(520)}) ${revealed || reduceMotion ? TILT_REST : TILT_ENTRY}`,
          transition:
            revealed && !reduceMotion
              ? `transform ${TILT_ENTRY_MS}ms cubic-bezier(0.33, 1, 0.68, 1) ${TILT_ENTRY_DELAY}ms`
              : 'none',
        }}
      >
        <h2 className="leading-none font-normal whitespace-nowrap" style={{ fontSize: m(22), letterSpacing: TIGHT }}>
          <span className="block" style={reveal(1)}>
            I make getting your offer
          </span>
          <span className="block" style={{ marginTop: m(5), ...reveal(2) }}>
            <Bold size={m(37)}>Launch-Ready</Bold> a whole
          </span>
          <span className="block" style={{ marginTop: m(1), ...reveal(3) }}>
            <Bold size={m(33)}>lot easier</Bold> and the
          </span>
          <span className="block" style={{ marginTop: m(3), ...reveal(4) }}>
            <Bold size={m(37)}>Spotlight it Deserves</Bold>
          </span>
        </h2>

        <p style={{ marginTop: m(14), fontSize: m(14.5), lineHeight: 1.15, letterSpacing: '-0.04em', ...reveal(5) }}>
          <strong className="font-bold">Done-for-you</strong> funnel and sales page for
          <br />
          your courses, programs, and services.
        </p>

        {/* Always side by side: sized to fit the 390-wide layout together */}
        <div className="flex items-center" style={{ marginTop: m(20), gap: m(14), ...reveal(6) }}>
          <a
            href={HIRE_URL}
            target="_blank"
            rel="noreferrer"
            onClick={bookCall}
            className="inline-flex shrink-0 items-center justify-center font-extrabold whitespace-nowrap text-white uppercase active:brightness-90"
            style={{
              height: m(46),
              paddingInline: m(14),
              borderRadius: m(9),
              gap: m(6),
              fontSize: m(13),
              letterSpacing: '-0.02em',
              backgroundColor: RED,
              boxShadow: `0 ${m(8)} ${m(22)} rgba(0,0,0,0.3)`,
            }}
          >
            HIRE ME. LET&apos;S TALK
            <Arrow direction="right" />
          </a>
          <a
            href="#work"
            onClick={goToWork}
            className="inline-flex shrink-0 items-center font-extrabold whitespace-nowrap uppercase"
            style={{
              gap: m(5),
              paddingBlock: m(7),
              borderBottom: `${m(1)} solid #fff`,
              fontSize: m(13),
              lineHeight: 1,
              letterSpacing: '-0.035em',
            }}
          >
            VIEW MY PORTFOLIO
            <Arrow direction="down" />
          </a>
        </div>
      </div>

      {/* The signature, running off the bottom edge as on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2"
        style={{ bottom: m(-72 * 0.46), width: m(572 * 0.46), height: m(252 * 0.46) }}
      >
        <Signature signed={signed} left={24} top={52} u={(n) => `calc(${n} * ${m(0.46)})`} color="#222222" />
      </div>
    </section>
  )
}

function Bold({ size, children }) {
  return (
    <span className="font-extrabold" style={{ fontSize: size, color: RED, letterSpacing: '-0.06em' }}>
      {children}
    </span>
  )
}

function Arrow({ direction }) {
  return (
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
      {direction === 'down' ? <path d="M12 4v15m-7-6.5 7 7 7-7" /> : <path d="M4 12h15m-6.5-7 7 7-7 7" />}
    </svg>
  )
}
