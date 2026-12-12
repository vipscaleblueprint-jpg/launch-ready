import { useCallback, useEffect, useRef, useState } from 'react'
import introVideo from '../assets/newvid.webm'
import loopVideo from '../assets/loop-seamless.webm'
import useMagnet from '../hooks/useMagnet'
import Signature from './Signature'


/*
 * Main section, shown after the intro hero. The video plays from the start,
 * then crossfades to the separate loop clip, which then loops by
 * crossfading between two copies of itself; the intro only plays once.
 * The copy is laid over it on the same 1920 × 1080 artboard as the Canva
 * design (all numbers are Canva pixels, `--u` = one pixel).
 */
const u = (n) => `calc(${n} * var(--u))`

// Second in the video at which the copy fades in…
const REVEAL_AT = 1
// …and at which the signature starts writing itself.
const SIGN_AT = 3.5

// Seconds of blend between the end of one pass and the start of the next.
const CROSSFADE = 0 // intro → loop is a hard cut (the frames match)
// Measured from the clips (both 120 fps):
// • The best match is intro frame 443 → loop frame 0, so the intro is cut
//   there rather than at its very end.
// • loop-seamless.webm is loop.webm with its last 0.6s motion-warped back
//   into its first frame, so it only ever plays forward and repeats cleanly.
//   Rebuild it if loop.webm changes.
const INTRO_OUT = 444 / 120
const SEAM_BLEND = 0
// The loop clip is the intro with its left 296 px cropped off (3544 vs 3840
// wide), so it's drawn at the intro's size and lined up with its right edge.
const VS = 'max(100cqw / 3840, 100vh / 2160)'
const LOOP_BOX = {
  width: `calc(3544 * ${VS})`,
  height: `calc(2160 * ${VS})`,
  left: `calc(50% - 1920 * ${VS} + 296 * ${VS})`,
  top: `calc(50% - 1080 * ${VS})`,
  // Feather the left edge into the intro frame underneath, so no line shows.
  maskImage: `linear-gradient(to right, transparent, #000 calc(420 * ${VS}))`,
}

// Resting angle of the copy (turned slightly away on the right), the much
// steeper angle it swings in from when it first appears, and how far the
// cursor can push it either way. Degrees.
const TILT_REST = { x: 0, y: 8 }
const TILT_ENTRY = { x: 14, y: 42 }
const TILT_RANGE = { x: 10, y: 12 }
const TILT_ENTRY_MS = 2200
// Let the copy fade in at the steep angle before it starts to swing.
const TILT_ENTRY_DELAY = 400
const tiltPose = ({ x, y }) =>
  `perspective(${u(1400)}) rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`

const RED = '#d72638'
// Magnet pull for the buttons (see HeroSection).
const MAGNET = { padding: 100, strength: 8, stiffness: 170, damping: 16, tilt: 6 }
const INK = '#ffffff'
// Canva's regular-weight headline text is tracked tightly.
const TIGHT = '-0.065em'

export default function PortfolioSection({ active }) {
  const videos = useRef([]) // intro, then the dedicated looping clip
  const switching = useRef(false)
  const [revealed, setRevealed] = useState(false)
  const [signed, setSigned] = useState(false)
  const tiltRef = useRef(null)
  const sectionRef = useRef(null)
  // The 4K videos only play (and the frame watcher only runs) while the
  // section is on screen and the tab is visible.
  const onScreen = useRef(false)
  const started = useRef(false)
  const resumeWatch = useRef(() => {})
  const tiltReady = useRef(false) // mouse tilt waits for the entry swing
  const hireRef = useMagnet(MAGNET)
  const workRef = useMagnet(MAGNET)

  // (The music now fades out while scrolling through the Honest section.)

  // Hand off from the playing clip to the next one: start `next` from the top,
  // fade it in over the current one once it's really playing, then park the
  // old one. Used intro → loop, then between the two copies of the loop clip,
  // so the loop never relies on the browser's own (hitchy) wrap-around.
  const current = useRef(0) // index of the clip on top
  const handoff = useCallback((nextIdx) => {
    if (switching.current) return
    switching.current = true
    const prev = videos.current[current.current]
    const next = videos.current[nextIdx]
    next.currentTime = 0
    // Swap only once `next` has painted its first frame, so the cut never
    // shows a blank or stale frame.
    const shown = () =>
      new Promise((resolve) =>
        next.requestVideoFrameCallback ? next.requestVideoFrameCallback(() => resolve()) : resolve(),
      )
    next
      .play()
      .then(shown)
      .then(() => {
        next.style.transition = `opacity ${nextIdx > 0 && current.current > 0 ? SEAM_BLEND : 0}s linear`
        next.style.zIndex = '3'
        if (prev !== videos.current[0]) prev.style.zIndex = '2'
        next.style.opacity = '1'
        current.current = nextIdx
        setRevealed(true)
        setSigned(true)
        setTimeout(() => {
          prev.pause()
          // The intro stays underneath, paused on its last frame: the loop
          // is narrower, and the intro fills the strip on its left.
          if (prev !== videos.current[0]) {
            prev.style.transition = 'none'
            prev.style.opacity = '0'
          }
          switching.current = false
        }, SEAM_BLEND * 1000 + 30)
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
    first.play().catch(() => showAll())

    // Check every display frame so each handoff lands right at the end
    // (timeupdate only fires ~4× a second — too coarse for a clean loop).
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
      if (v && v.duration && v.currentTime >= (current.current === 0 ? INTRO_OUT : v.duration - 1 / 120) - 1 / 240) {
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

  // Without a playing video, show everything straight away.
  function showAll() {
    setRevealed(true)
    setSigned(true)
  }

  // Safety net in case the frame watcher missed the end.
  const handleEnded = (i) => {
    showAll()
    if (i === current.current) handoff(i === 1 ? 2 : 1)
  }

  // Entry: the copy swings in from a steep angle and settles at rest.
  useEffect(() => {
    const el = tiltRef.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!revealed) {
      tiltReady.current = false
      el.style.transition = 'none'
      el.style.transform = tiltPose(reduce ? TILT_REST : TILT_ENTRY)
      return
    }
    el.style.transition = reduce
      ? 'none'
      : `transform ${TILT_ENTRY_MS}ms cubic-bezier(0.33, 1, 0.68, 1) ${TILT_ENTRY_DELAY}ms`
    el.style.transform = tiltPose(TILT_REST)
    const timer = setTimeout(
      () => {
        el.style.transition = 'transform 300ms ease-out'
        tiltReady.current = true
      },
      reduce ? 0 : TILT_ENTRY_DELAY + TILT_ENTRY_MS,
    )
    return () => clearTimeout(timer)
  }, [revealed])

  // Then it tilts toward the cursor anywhere in the section (like the hero).
  const handleTiltMove = (e) => {
    const el = tiltRef.current
    if (!el || !tiltReady.current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    el.style.transform = tiltPose({
      x: TILT_REST.x - y * TILT_RANGE.x,
      y: TILT_REST.y + x * TILT_RANGE.y,
    })
  }
  const handleTiltLeave = () => {
    if (tiltRef.current && tiltReady.current) {
      tiltRef.current.style.transform = tiltPose(TILT_REST)
    }
  }

  // Staggered blur-in for each piece of copy.
  // (Shown state uses `filter: none`, not blur(0), so nothing is left with a
  // filter once it's in.)
  const reveal = (step) => ({
    opacity: revealed ? 1 : 0,
    filter: revealed ? 'none' : `blur(${u(12)})`,
    transform: revealed ? 'translateY(0)' : `translateY(${u(24)})`,
    transition:
      'opacity 700ms ease-out, filter 800ms ease-out, transform 700ms cubic-bezier(0.2, 0.8, 0.2, 1)',
    transitionDelay: revealed ? `${step * 110}ms` : '0ms',
  })

  return (
    <section
      ref={sectionRef}
      id="portfolio"
      className="relative h-screen w-full overflow-hidden bg-[#eef0f0]"
      style={{ '--u': 'min(100cqw / 1920, 100vh / 1080)' }}
      onMouseMove={handleTiltMove}
      onMouseLeave={handleTiltLeave}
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
          preload="auto"
          onEnded={() => handleEnded(i)}
          onError={showAll}
          className={i === 0 ? 'absolute inset-0 h-full w-full object-cover' : 'absolute max-w-none'}
          style={{
            ...(i === 0 ? null : LOOP_BOX),
            opacity: i === 0 ? 1 : 0,
            zIndex: i === 0 ? 1 : 0,
            transition: `opacity ${CROSSFADE}s linear`,
          }}
        />
      ))}

      {/* Role tagline — pinned to the viewport top-left */}
      <p
        className="pointer-events-none absolute z-10 leading-none whitespace-nowrap text-sm"
        style={{
          left: u(36),
          top: u(38),
          letterSpacing: '-0.045em',
          color: INK,
          ...reveal(0),
        }}
      >
        Funnel Builder &middot; AI Creatives Designer
      </p>

      {/* 1920 × 1080 artboard for the copy */}
      <div
        className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
        style={{ width: u(1920), height: u(1080) }}
      >

        {/* Headline, subtext and buttons tilt together */}
        <div
          ref={tiltRef}
          className="absolute inset-0 will-change-transform"
          style={{ transformOrigin: `${u(490)} ${u(540)}` }}
        >
          <h2
            className="absolute leading-none font-normal whitespace-nowrap"
            style={{ left: u(0), top: u(0), color: INK }}
          >
            <span
              className="absolute block"
              style={{ left: u(121), top: u(276), fontSize: u(53), letterSpacing: TIGHT, ...reveal(1) }}
            >
              I make getting your offer
            </span>
            <span
              className="absolute block"
              style={{ left: u(119), top: u(332), fontSize: u(52), letterSpacing: TIGHT, ...reveal(2) }}
            >
              <Bold size={79}>launch-ready</Bold> a whole
            </span>
            <span
              className="absolute block"
              style={{ left: u(119), top: u(418), fontSize: u(52), letterSpacing: TIGHT, ...reveal(3) }}
            >
              <Bold size={79}>lot easier</Bold> and the
            </span>
            <span
              className="absolute block"
              style={{ left: u(119), top: u(503), fontSize: u(52), letterSpacing: TIGHT, ...reveal(4) }}
            >
              <Bold size={79}>spotlight it deserves</Bold>
              <span style={{ fontSize: u(79) }}>.</span>
            </span>
          </h2>

          <p
            className="absolute whitespace-nowrap"
            style={{
              left: u(119),
              top: u(630),
              fontSize: u(30),
              lineHeight: 1,
              letterSpacing: '-0.042em',
              color: INK,
              ...reveal(5),
            }}
          >
            <strong className="font-bold">Done-for-you</strong> funnel and sales
            page for
            <br />
            your courses, programs, and digital services.
          </p>

          <div className="absolute inset-0" style={reveal(6)}>
            <a
              ref={hireRef}
              href="#contact"
              className="cta-ring absolute inline-flex items-center justify-center font-extrabold whitespace-nowrap text-white uppercase transition-[background-color] duration-200 hover:bg-brand-red-dark"
              style={{
                left: u(119),
                top: u(735),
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
              <Arrow direction="right" />
            </a>

            <a
              ref={workRef}
              href="#work"
              className="group absolute inline-flex items-center font-extrabold whitespace-nowrap uppercase"
              style={{
                left: u(549),
                top: u(755),
                width: u(310),
                paddingLeft: u(2),
                paddingBottom: u(12),
                borderBottom: `${u(3)} solid ${INK}`,
                gap: u(8),
                fontSize: u(27.5),
                lineHeight: 1,
                letterSpacing: '-0.035em',
                color: INK,
              }}
            >
              VIEW MY PORTFOLIO
              <Arrow direction="down" />
            </a>
          </div>
        </div>

        {/* Same gray as the band below, so the signature flows into it */}
        <Signature signed={signed} left={690} top={960} u={u} color="#222222" />
      </div>
    </section>
  )
}

function Bold({ size, children }) {
  return (
    <span
      className="font-extrabold"
      style={{ fontSize: u(size), color: RED, letterSpacing: '-0.06em' }}
    >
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
      className={`transition-transform duration-200 ${direction === 'down'
        ? 'group-hover:translate-y-0.5'
        : 'group-hover:translate-x-1'
        }`}
      style={{ width: '0.9em', height: '0.9em' }}
    >
      {direction === 'down' ? (
        <path d="M12 4v15m-7-6.5 7 7 7-7" />
      ) : (
        <path d="M4 12h15m-6.5-7 7 7-7 7" />
      )}
    </svg>
  )
}
