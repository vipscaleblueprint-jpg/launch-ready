import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getSnapshot, keepPlaying, pauseMusic, playMusic, preloadMusic, subscribe } from '../audio/heroMusic'
import useMagnet from '../hooks/useMagnet'
import BurningText from './BurningText'
import FireCanvas from './FireCanvas'
import { bookCall, HIRE_URL } from '../booking'
import { ALT } from '../seo/content'

/*
 * The hero is laid out on a fixed 1920 × 1080 artboard — the same size as the
 * Canva design — so every position and size below is in Canva pixels.
 * `--u` is one artboard pixel; the artboard scales to fit the viewport
 * (like Canva's presentation view), anchored to the bottom so the portrait
 * always meets the bottom edge.
 */
const u = (n) => `calc(${n} * var(--u))`

// Staggered fade-in on load (see .hero-fade).
const fade = (ms) => ({ '--fade-delay': `${ms}ms` })

const SLAAAY = { left: 1050, top: 232, size: 40 }

// Magnet pull for the buttons (React Bits' spring and tilt; the strength is
// lowered for these wide buttons so a button never runs into its neighbour).
const MAGNET = {
  padding: 100,
  strength: 8,
  stiffness: 170,
  damping: 16,
  tilt: 6,
}

// Canva's watermark face is narrower than Anton; squeeze Anton to match.
const WATERMARK_SQUEEZE = 0.76

// Subtle grunge speckle used on the JENESIA / RED watermark.
const WATERMARK_TEXTURE = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'>
    <filter id='n'>
      <feTurbulence type='fractalNoise' baseFrequency='0.35' numOctaves='3' seed='7'/>
      <feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  14 0 0 0 -9.6'/>
    </filter>
    <rect width='160' height='160' fill='#f0f0f0'/>
    <rect width='160' height='160' filter='url(#n)'/>
  </svg>`,
)}")`

export default function HeroSection({ onViewPortfolio }) {
  const [portraitFailed, setPortraitFailed] = useState(false)
  // Everything blurs in together, once the portrait has loaded (or after a
  // short wait, so a slow connection doesn't hold the page back).
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 2500)
    return () => clearTimeout(id)
  }, [])
  // Sound switch: on, hovering a button plays the music (with lyrics); off,
  // the hero stays silent.
  const [soundOn, setSoundOn] = useState(false)
  // "Slaaay" catches fire while either button is hovered or focused.
  const [ctaActive, setCtaActive] = useState(false)
  const hireRef = useMagnet(MAGNET)
  const portfolioRef = useMagnet(MAGNET)
  const ctaHandlers = {
    onMouseEnter: () => setCtaActive(true),
    onMouseLeave: () => setCtaActive(false),
    onFocus: () => setCtaActive(true),
    onBlur: () => setCtaActive(false),
  }
  // Music plays while a button is hovered, pauses on leave, and (once the
  // portfolio button is clicked) keeps playing after the hero is gone.
  // The 1.4 MB track is only fetched once the sound is switched on (or the
  // player's play button is pressed), so it costs silent visitors nothing.
  useEffect(() => {
    if (soundOn) preloadMusic()
  }, [soundOn])

  useEffect(() => {
    if (ctaActive && soundOn) playMusic()
    else pauseMusic()
  }, [ctaActive, soundOn])

  // Browsers hold audio back until the first click/key press; say so when it matters.
  const soundLocked = useSyncExternalStore(subscribe, getSnapshot).locked



  const handleViewPortfolio = () => {
    // The click always starts the music, whether or not the vinyl toggle is on.
    keepPlaying()
    onViewPortfolio()
  }
  const watermarkRef = useRef(null)
  // Bumped on each click of the vinyl so the label flashes, then fades out.
  const [soundFlash, setSoundFlash] = useState(0)

  // The watermark tilts toward the cursor anywhere in the hero section.
  // (Mouse moves arrive faster than the screen repaints: the pose is worked out
  // once per frame, from the latest position.)
  const tiltFrame = useRef(0)
  const handleTiltMove = (e) => {
    if (!watermarkRef.current) return
    const { clientX, clientY, currentTarget } = e
    cancelAnimationFrame(tiltFrame.current)
    tiltFrame.current = requestAnimationFrame(() => {
      tiltFrame.current = 0
      const el = watermarkRef.current
      if (!el) return
      const rect = currentTarget.getBoundingClientRect()
      const x = (clientX - rect.left) / rect.width - 0.5
      const y = (clientY - rect.top) / rect.height - 0.5
      const rotateX = (-y * 16).toFixed(2)
      const rotateY = (x * 16).toFixed(2)
      el.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`
    })
  }

  const handleTiltLeave = () => {
    cancelAnimationFrame(tiltFrame.current)
    tiltFrame.current = 0
    const el = watermarkRef.current
    if (!el) return
    el.style.transform = 'perspective(800px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)'
  }

  const watermarkStyle = {
    fontSize: u(129.6),
    backgroundImage: WATERMARK_TEXTURE,
    backgroundSize: u(160),
  }

  return (
    <section
      id="hero"
      className="relative h-dvh w-screen shrink-0 overflow-hidden bg-white"
      data-ready={ready || undefined}
      style={{ '--u': 'min(100vw / 1920, 100vh / 1080)' }}
      onMouseMove={handleTiltMove}
      onMouseLeave={handleTiltLeave}
    >
      {/* 1920 × 1080 artboard */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 overflow-hidden"
        style={{ width: u(1920), height: u(1080) }}
      >
        {/* Headline */}
        <h1
          className="hero-fade font-bestie absolute z-10 leading-none font-normal whitespace-nowrap text-brand-red select-none"
          style={{ left: u(627), top: u(117), fontSize: u(103.3), ...fade(0) }}
        >
          Launch Ready!
        </h1>

        {/* Tagline */}
        <p
          className="hero-fade absolute z-10 leading-none font-black whitespace-nowrap text-[#2d3031]"
          style={{
            ...fade(0),
            left: u(666),
            top: u(265),
            fontSize: u(36),
            letterSpacing: '-0.05em',
          }}
        >
          Your Launch Deserves to
        </p>

        {/* "Slaaay" script + dotted underline */}
        <svg
          aria-hidden="true"
          viewBox="0 0 147 6"
          className="hero-fade pointer-events-none absolute overflow-visible"
          style={{
            ...fade(0),
            left: u(1106),
            top: u(294),
            width: u(147),
            height: u(6),
            transform: 'rotate(-2deg)',
          }}
        >
          <line
            x1="2.5"
            y1="3"
            x2="144.5"
            y2="3"
            stroke="#d72638"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray="0 8.6"
          />
        </svg>
        <span
          className="hero-fade absolute z-30 select-none"
          style={{
            ...fade(0),
            left: u(SLAAAY.left),
            top: u(SLAAAY.top),
            fontSize: u(SLAAAY.size),
            transform: 'rotate(-5deg)',
          }}
        >
          <BurningText
            burning={ctaActive}
            className="font-smooth bg-gradient-to-br from-[#fbc4cb] via-[#e4495c] via-45% to-[#d72638] bg-clip-text leading-none whitespace-nowrap text-transparent"
            style={{ padding: '0.3em 0.3em 0.5em', letterSpacing: '-0.04em' }}
          >
            Slaaay
          </BurningText>
        </span>

        {/* Background watermark (tilts toward the cursor anywhere in the hero) */}
        <div
          ref={watermarkRef}
          aria-hidden="true"
          className="hero-fade pointer-events-none absolute inset-0 select-none transition-transform duration-200 ease-out will-change-transform"
          style={fade(0)}
        >
          <span
            className="font-display absolute bg-clip-text leading-none text-transparent uppercase"
            style={{
              ...watermarkStyle,
              left: u(502),
              top: u(506),
              transform: `scaleX(${WATERMARK_SQUEEZE})`,
              transformOrigin: 'left',
            }}
          >
            JENESIA
          </span>
          <span
            className="font-display absolute bg-clip-text leading-none text-transparent uppercase"
            style={{
              ...watermarkStyle,
              right: u(1920 - 1280.4),
              top: u(620),
              transform: `scaleX(${WATERMARK_SQUEEZE})`,
              transformOrigin: 'right',
            }}
          >
            RED
          </span>
        </div>

        {/* Fire behind her (real-time shader; a subtle, semi-transparent glow that flares up while a button is hovered) */}
        <FireCanvas
          active={ctaActive}
          className="pointer-events-none absolute"
          style={{
            left: u(372),
            bottom: 0,
            width: u(1200),
            height: u(700),
            opacity: 0.6,
          }}
        />

        {/* Portrait cutout — placed exactly as in the Canva design */}
        {!portraitFailed ? (
          <div
            className="hero-fade pointer-events-none absolute select-none"
            style={{ left: u(442), top: u(57), width: u(956), ...fade(0) }}
          >
            {/* On hover she beats like a heart. */}
            <div
              className="portrait-beat relative"
              data-on={ctaActive || undefined}
            >
              <img
                src="/hero-portrait.webp"
                fetchPriority="high"
                decoding="async"
                alt={ALT.hero}
                onLoad={() => setReady(true)}
                onError={() => {
                  setPortraitFailed(true)
                  setReady(true)
                }}
                className="relative block w-full max-w-none"
                // Stays fully opaque underneath while the other pose fades in on
                // top, then switches off once it's covered — a plain crossfade
                // would be see-through halfway and show the fire between them.
                style={{
                  opacity: ctaActive ? 0 : 1,
                  transition: ctaActive ? 'opacity 0s linear 320ms' : 'opacity 0s',
                }}
              />
              {/* Same cutout, new pose: fades in while a button is hovered.
                  Always in the DOM so it's already loaded when needed. */}
              <img
                src="/hero-portrait-hover.webp"
                fetchPriority="low"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 block h-full w-full max-w-none transition-opacity duration-300 ease-out"
                style={{ opacity: ctaActive ? 1 : 0 }}
              />
            </div>
          </div>
        ) : (
          <div
            className="absolute flex flex-col items-center justify-center rounded-t-[200px] border border-b-0 border-dashed border-neutral-300 bg-neutral-50/85 text-center"
            style={{ left: u(700), top: u(340), width: u(520), bottom: 0 }}
          >
            <p className="text-sm font-bold text-neutral-800">Hero Portrait Slot</p>
            <p className="mt-1 text-xs text-neutral-500">Add your cutout at public/hero-portrait.webp</p>
          </div>
        )}

        {/* CTAs */}
        <a
          ref={hireRef}
          href={HIRE_URL}
          target="_blank"
          rel="noreferrer"
          {...ctaHandlers}
          onClick={(e) => {
            setCtaActive(false)
            bookCall(e)
          }}
          className="hero-fade cta-ring absolute inline-flex items-center justify-center bg-brand-red font-extrabold whitespace-nowrap text-white uppercase transition-[background-color] duration-200 hover:bg-brand-red-dark"
          style={{
            ...fade(0),
            left: u(563),
            top: u(842),
            width: u(391),
            height: u(73),
            borderRadius: u(14),
            // Inter's capitals sit high in the line; this centres them.
            paddingTop: u(4.5),
            fontSize: u(26),
            letterSpacing: '-0.02em',
            boxShadow: `0 ${u(8)} ${u(30)} rgba(0,0,0,0.12)`,
          }}
        >
          HIRE ME. LET&apos;S TALK!
        </a>

        <button
          ref={portfolioRef}
          type="button"
          onClick={handleViewPortfolio}
          {...ctaHandlers}
          className="hero-fade group absolute inline-flex cursor-pointer items-center justify-center border-solid border-brand-red bg-transparent font-bold whitespace-nowrap text-brand-red transition-[background-color,border-color,color] duration-200 hover:border-[#222222] hover:bg-[#222222] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
          style={{
            ...fade(0),
            left: u(979),
            top: u(842),
            width: u(378),
            height: u(73),
            borderWidth: u(3),
            borderRadius: u(14),
            paddingBottom: u(5),
            fontSize: u(26),
            letterSpacing: '-0.025em',
            gap: u(8),
            boxShadow: `0 ${u(8)} ${u(30)} rgba(0,0,0,0.08)`,
          }}
        >
          <span>view my portfolio</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-200 group-hover:translate-x-1"
            style={{ width: u(26), height: u(26), marginTop: u(4) }}
          >
            <path d="M4 12h15m-6.5-7 7 7-7 7" />
          </svg>
        </button>

        {/* Shown while hovering a button if the browser is still blocking audio */}
        <div
          role="status"
          className="pointer-events-none absolute flex items-center whitespace-nowrap text-white transition-opacity duration-200"
          style={{
            left: u(960 - 190),
            top: u(938),
            width: u(380),
            height: u(40),
            justifyContent: 'center',
            gap: u(10),
            borderRadius: u(20),
            fontSize: u(18),
            fontWeight: 600,
            letterSpacing: '-0.01em',
            background: 'rgba(24,24,24,0.88)',
            opacity: ctaActive && soundOn && soundLocked ? 1 : 0,
            boxShadow: `0 ${u(6)} ${u(20)} rgba(0,0,0,0.25)`,
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" style={{ width: u(20), height: u(20) }}>
            <path d="M4 9.5v5h3.4l4.3 3.6a.8.8 0 0 0 1.3-.6V6.5a.8.8 0 0 0-1.3-.6L7.4 9.5H4Z" />
            <path
              d="M16 9a4.2 4.2 0 0 1 0 6m2.4-8.4a7.6 7.6 0 0 1 0 10.8"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <span>Click anywhere to turn on sound</span>
        </div>
      </div>

      {/* Vinyl sound switch, top left */}
      <div className="hero-fade absolute z-40" style={{ ...fade(0), left: u(-21), top: u(-23.8) }}>
        <button
          type="button"
          onClick={() => {
            setSoundOn((v) => !v)
            setSoundFlash((n) => n + 1)
          }}
          aria-pressed={soundOn}
          aria-label={`Turn sound ${soundOn ? 'off' : 'on'}`}
          className={`vinyl-sound-toggle${soundOn ? ' is-playing' : ''}`}
        >
          <span className="vinyl-sound-deck" aria-hidden="true">
            <span className="vinyl-sound-record">
              <span className="vinyl-sound-word font-bestie text-brand-red">Launch Ready</span>
              <span className="vinyl-sound-center" />
            </span>
            <svg className="vinyl-sound-arm" viewBox="0 0 150 110" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="hero-arm-chrome" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#f4f4f4" />
                  <stop offset="0.45" stopColor="#a9a9a9" />
                  <stop offset="0.55" stopColor="#e6e6e6" />
                  <stop offset="1" stopColor="#7d7d7d" />
                </linearGradient>
                <radialGradient id="hero-arm-base" cx="0.35" cy="0.3" r="0.8">
                  <stop offset="0" stopColor="#fafafa" />
                  <stop offset="0.6" stopColor="#c4c4c4" />
                  <stop offset="1" stopColor="#8a8a8a" />
                </radialGradient>
              </defs>
              {/* Pivot base (fixed) */}
              <circle cx="128" cy="20" r="10" fill="url(#hero-arm-base)" stroke="#7a7a7a" strokeWidth="0.6" />
              <g className="vinyl-sound-tonearm">
                {/* Counterweight behind the pivot */}
                <path d="M133.5 13 140 4.6" stroke="#2b2b2b" strokeWidth="9" />
                <path d="M133.5 13 140 4.6" stroke="#555" strokeWidth="9" strokeDasharray="0.8 1.6" strokeOpacity="0.6" />
                {/* Bearing housing */}
                <circle cx="128" cy="20" r="5" fill="#2f2f2f" />
                <circle cx="128" cy="20" r="2.2" fill="url(#hero-arm-chrome)" />
                {/* Arm tube with a gentle S-bend into the headshell */}
                <path d="M128 20 C118 33 104 50 98 58 S92 66 90 67" stroke="#6b6b6b" strokeWidth="3.4" strokeLinecap="round" />
                <path d="M128 20 C118 33 104 50 98 58 S92 66 90 67" stroke="url(#hero-arm-chrome)" strokeWidth="2.4" strokeLinecap="round" />
                {/* Headshell, finger lift and cartridge */}
                <path d="M91.5 65.5 84 75" stroke="#1d1d1d" strokeWidth="6.5" strokeLinecap="round" />
                <path d="M90 64.5 96 61.5" stroke="#9a9a9a" strokeWidth="1.3" strokeLinecap="round" />
                <path d="M88.5 70.5 85.5 74.5" stroke="#c81021" strokeWidth="2.6" strokeLinecap="round" />
              </g>
            </svg>
          </span>
          {soundFlash > 0 && (
            <span key={soundFlash} className="vinyl-sound-label" aria-hidden="true">
              sound {soundOn ? 'on' : 'off'}
            </span>
          )}
        </button>
      </div>

      {/* Role tagline — pinned to the viewport corner, sized with the artboard */}
      <p
        className="hero-fade pointer-events-none absolute leading-none font-bold whitespace-nowrap text-[#2d3031]"
        style={{
          ...fade(0),
          right: u(46),
          bottom: u(33),
          fontSize: u(19),
          letterSpacing: '-0.045em',
        }}
      >
        Funnel Builder &middot; AI Creatives Designer
      </p>
    </section>
  )
}
