import { useCallback, useEffect, useRef, useState } from 'react'
import introAv1 from '../assets/Jenesia Red - Rebranding(1) Red Bg Intro-2.mp4'
import loopAv1 from '../assets/loop-light-seamless.mp4'
import introH264 from '../assets/desktop-intro-h264.mp4'
import loopH264 from '../assets/desktop-loop-h264.mp4'
import useMagnet from '../hooks/useMagnet'
import useParallax from '../hooks/useParallax'
import Signature from './Signature'
import { bookCall, HIRE_URL } from '../booking'


/*
 * Main section, shown after the intro hero. The video plays from the start,
 * then crossfades to the separate loop clip, which then loops by cutting
 * between two copies of itself; the intro only plays once.
 * The copy is laid over it on the same 1920 × 1080 artboard as the Canva
 * design (all numbers are Canva pixels, `--u` = one pixel).
 */
const u = (n) => `calc(${n} * var(--u))`

// The clips are AV1 (10-bit, so the red gradient stays smooth). Safari can only
// play that on newer chips, so elsewhere it gets H.264 copies: rebuild those
// if the clips change.
const AV1 = document.createElement('video').canPlayType('video/mp4; codecs="av01.0.09M.10"') !== ''
const introVideo = AV1 ? introAv1 : introH264
const loopVideo = AV1 ? loopAv1 : loopH264

// Second in the video at which the copy fades in…
const REVEAL_AT = 1
// …and at which the signature starts writing itself.
const SIGN_AT = 3.5

// Seconds of blend from the intro into the loop: the frames match, the blend
// hides the change in compression grain.
const BLEND = 0.2
// loop-light-seamless.mp4 is "…Red Bg Loop-1(2).mp4" with its last 0.6s
// motion-warped back into its first frame, easing to a stop, so it only ever
// plays forward and repeats with a plain cut. Rebuild it if that clip changes.
// The video frame. She's framed large on the right: her head just under the
// top of the screen and her face about 80% of the way across, whatever the
// screen's shape, with the frame always covering it. (`0.162` and `0.738` are
// where the top of her head and her face sit within the frame.)
const FRAME_W = 'max(222.2vh, 100cqw)'
const FRAME_H = `calc(${FRAME_W} * 0.5625)`
const FRAME_LEFT = `clamp(100cqw - ${FRAME_W}, 80.7cqw - ${FRAME_W} * 0.738, 0px)`
const FRAME_TOP = `calc(1.9vh - ${FRAME_H} * 0.162)`
const INTRO_BOX = { width: FRAME_W, height: FRAME_H, left: FRAME_LEFT, top: FRAME_TOP }
// The loop clip is the intro with its left 296 of 3840 px cropped off, so it's
// drawn at the intro's size and lined up with its right edge. (Numbers are on a
// 3840 × 2160 frame; the files themselves can be any size.)
const VS = `${FRAME_W} / 3840`
const LOOP_BOX = {
  width: `calc(3544 * ${VS})`,
  height: FRAME_H,
  left: `calc(${FRAME_LEFT} + 296 * ${VS})`,
  top: FRAME_TOP,
  // Feather the left edge into the intro frame underneath, so no line shows.
  maskImage: `linear-gradient(to right, transparent, #000 calc(420 * ${VS}))`,
}

// Scroll parallax: the share of the scroll each layer lags behind the page by
// (0 = moves with the page, 1 = stays put), and how quickly the copy fades out.
const PARALLAX_VIDEO = 0.5
const PARALLAX_COPY = 0.25
const PARALLAX_FADE = 1.5

// Resting angle of the copy (flat, as in the design), the much
// steeper angle it swings in from when it first appears, and how far the
// cursor can push it either way. Degrees.
const TILT_REST = { x: 0, y: 0 }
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
  // The videos only play (and the frame watcher only runs) while the
  // section is on screen and the tab is visible.
  const onScreen = useRef(false)
  const started = useRef(false)
  const resumeWatch = useRef(() => {})
  const tiltReady = useRef(false) // mouse tilt waits for the entry swing
  const hireRef = useMagnet(MAGNET)
  const workRef = useMagnet(MAGNET)
  useParallax(sectionRef)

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
    if (next.currentTime !== 0) next.currentTime = 0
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
          // The intro stays underneath, paused on its last frame: the loop
          // is narrower, and the intro fills the strip on its left.
          if (prev !== videos.current[0]) {
            prev.style.transition = 'none'
            prev.style.opacity = '0'
            // Rewound now, so it starts without a seek next time round.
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
      // The loop cuts on its very last frame.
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
  // (Mouse moves arrive faster than the screen repaints: the pose is worked out
  // once per frame, from the latest position.)
  const tiltFrame = useRef(0)
  const handleTiltMove = (e) => {
    if (!tiltRef.current || !tiltReady.current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { clientX, clientY, currentTarget } = e
    cancelAnimationFrame(tiltFrame.current)
    tiltFrame.current = requestAnimationFrame(() => {
      tiltFrame.current = 0
      const el = tiltRef.current
      if (!el) return
      const rect = currentTarget.getBoundingClientRect()
      const x = (clientX - rect.left) / rect.width - 0.5
      const y = (clientY - rect.top) / rect.height - 0.5
      el.style.transform = tiltPose({
        x: TILT_REST.x - y * TILT_RANGE.x,
        y: TILT_REST.y + x * TILT_RANGE.y,
      })
    })
  }
  const handleTiltLeave = () => {
    cancelAnimationFrame(tiltFrame.current)
    tiltFrame.current = 0
    if (tiltRef.current && tiltReady.current) {
      tiltRef.current.style.transform = tiltPose(TILT_REST)
    }
  }

  // Staggered fade-in for each piece of copy.
  const reveal = (step) => ({
    opacity: revealed ? 1 : 0,
    transform: revealed ? 'translateY(0)' : `translateY(${u(24)})`,
    transition:
      'opacity 700ms ease-out, transform 700ms cubic-bezier(0.2, 0.8, 0.2, 1)',
    transitionDelay: revealed ? `${step * 110}ms` : '0ms',
  })

  return (
    <section
      ref={sectionRef}
      id="portfolio"
      className="portfolio-section relative h-dvh w-full overflow-hidden bg-[#222]"
      style={{ '--u': 'min(100cqw / 1920, 100vh / 1080)' }}
      onMouseMove={handleTiltMove}
      onMouseLeave={handleTiltLeave}
    >
      {/* Background layer: trails furthest behind the scroll */}
      <div
        className="absolute inset-0 z-0 will-change-[translate]"
        style={{ translate: `0 calc(var(--scrolled, 0px) * ${PARALLAX_VIDEO})` }}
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
          onError={showAll}
          className="absolute max-w-none object-fill"
          style={{
            ...(i === 0 ? INTRO_BOX : LOOP_BOX),
            opacity: i === 0 ? 1 : 0,
            zIndex: i === 0 ? 1 : 0,
          }}
        />
      ))}
      </div>

      {/* 1920 × 1080 artboard for the copy */}
      <div
        className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
        style={{ width: u(1920), height: u(1080) }}
      >

        {/* Headline, subtext and buttons tilt together */}
        <div
          ref={tiltRef}
          className="absolute inset-0 will-change-[transform,translate,opacity]"
          // `translate`, not `transform`: the tilt owns `transform`.
          style={{
            transformOrigin: `${u(490)} ${u(540)}`,
            translate: `0 calc(var(--scrolled, 0px) * ${PARALLAX_COPY})`,
            opacity: `calc(1 - var(--progress, 0) * ${PARALLAX_FADE})`,
          }}
        >
          <h2
            className="absolute leading-none font-normal whitespace-nowrap"
            style={{ left: u(0), top: u(0), color: INK }}
          >
            <span
              className="absolute block"
              style={{ left: u(88), top: u(183), fontSize: u(60), letterSpacing: TIGHT, ...reveal(1) }}
            >
              I make getting your offer
            </span>
            <span
              className="absolute block"
              style={{ left: u(86), top: u(247), fontSize: u(59), letterSpacing: TIGHT, ...reveal(2) }}
            >
              <Bold size={101.5}>Launch-Ready</Bold> a whole
            </span>
            <span
              className="absolute block"
              style={{ left: u(86), top: u(340), fontSize: u(59), letterSpacing: TIGHT, ...reveal(3) }}
            >
              <Bold size={89}>lot easier</Bold> and the
            </span>
            <span
              className="absolute block"
              style={{ left: u(86), top: u(435), fontSize: u(59), letterSpacing: TIGHT, ...reveal(4) }}
            >
              <Bold size={103.5}>Spotlight it Deserves</Bold>
            </span>
          </h2>

          <p
            className="absolute whitespace-nowrap"
            style={{
              left: u(87),
              top: u(585),
              fontSize: u(33.6),
              lineHeight: 1,
              letterSpacing: '-0.042em',
              color: INK,
              ...reveal(5),
            }}
          >
            <strong className="font-bold">Done-for-you</strong> funnel and sales
            page for
            <br />
            your courses, programs, and services.
          </p>

          <div className="absolute inset-0" style={reveal(6)}>
            <a
              ref={hireRef}
              href={HIRE_URL}
              target="_blank"
              rel="noreferrer"
              onClick={bookCall}
              className="absolute inline-flex items-center justify-center font-extrabold whitespace-nowrap text-white uppercase transition-[background-color] duration-200 hover:bg-brand-red-dark"
              style={{
                left: u(86),
                top: u(696),
                width: u(426),
                height: u(79),
                borderRadius: u(13),
                paddingLeft: u(12),
                paddingBottom: u(4),
                gap: u(8),
                fontSize: u(29.4),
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
                left: u(564),
                top: u(721),
                width: u(346),
                paddingLeft: u(2),
                paddingBottom: u(14),
                borderBottom: `${u(1.5)} solid ${INK}`,
                gap: u(8),
                fontSize: u(29.4),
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

      </div>

      {/* The signature, on its own artboard pinned to the bottom edge, so it
          runs off the section whatever the screen's shape. Same gray as the
          band below, so it flows into it. */}
      <div
        className="pointer-events-none absolute bottom-0 left-1/2 z-10 -translate-x-1/2"
        style={{ width: u(1920), height: u(1080) }}
      >
        <Signature signed={signed} left={657} top={851} u={(n) => u(n * 1.105)} color="#222222" />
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
