import { useEffect, useState, useSyncExternalStore } from 'react'
import { getSnapshot, keepPlaying, pauseMusic, playMusic, preloadMusic, subscribe } from '../audio/heroMusic'
import BurningText from '../components/BurningText'
import FireCanvas from '../components/FireCanvas'
import VinylToggle from './VinylToggle'
import { m } from './units'
import { bookCall, HIRE_URL } from '../booking'
import { ALT } from '../seo/content'

/*
 * Phone version of the hero. The desktop hero is a 1920 × 1080 artboard; here
 * the same pieces (script headline, "Slaaay", the watermark, fire, the
 * portrait and both buttons) are stacked for a portrait screen. Sizes are in
 * `m` units (1 = a pixel on a 390-wide phone, see ./units.js).
 */

// Subtle grunge speckle used on the JENESIA / RED watermark (as on desktop).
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

const fade = (ms) => ({ '--fade-delay': `${ms}ms` })

export default function MobileHero({ onViewPortfolio }) {
  const [portraitFailed, setPortraitFailed] = useState(false)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 2500)
    return () => clearTimeout(id)
  }, [])

  const [soundOn, setSoundOn] = useState(false)
  const [soundFlash, setSoundFlash] = useState(0)
  // A pressed button lights "Slaaay" and switches her to the second pose.
  const [ctaActive, setCtaActive] = useState(false)
  const ctaHandlers = {
    onPointerDown: () => setCtaActive(true),
    onPointerUp: () => setCtaActive(false),
    onPointerCancel: () => setCtaActive(false),
    onPointerLeave: () => setCtaActive(false),
    onFocus: () => setCtaActive(true),
    onBlur: () => setCtaActive(false),
  }

  useEffect(() => {
    if (soundOn) preloadMusic()
  }, [soundOn])

  // With sound on, the music plays while a button is held.
  useEffect(() => {
    if (ctaActive && soundOn) playMusic()
    else pauseMusic()
  }, [ctaActive, soundOn])

  // The hero is removed the moment the visitor moves on: don't leave a held-button
  // tune running (no-op once "view my portfolio" has committed to the music).
  useEffect(() => () => pauseMusic(), [])

  const soundLocked = useSyncExternalStore(subscribe, getSnapshot).locked

  const handleViewPortfolio = () => {
    // The click always starts the music, whether or not the vinyl toggle is on.
    keepPlaying()
    onViewPortfolio()
  }

  const watermark = {
    fontSize: m(104),
    backgroundImage: WATERMARK_TEXTURE,
    backgroundSize: m(140),
    transform: 'scaleX(0.74)',
  }

  return (
    <section
      id="hero"
      className="mobile-root mobile-hero relative h-full w-full overflow-hidden bg-white"
      data-ready={ready || undefined}
      style={{ '--u': 'calc(var(--m) * 0.85)' }}
    >
      {/* Headline group */}
      <div
        className="absolute inset-x-0 z-10 flex flex-col items-center text-center"
        style={{ top: `calc(${m(48)} + env(safe-area-inset-top, 0px) + max(0px, (100dvh - ${m(760)}) * 0.22))` }}
      >
        <h1
          className="hero-fade font-bestie leading-none font-normal whitespace-nowrap text-brand-red select-none"
          style={{ fontSize: m(48), ...fade(0) }}
        >
          Launch Ready!
        </h1>
        <p
          className="hero-fade flex items-baseline justify-center leading-none font-black whitespace-nowrap text-[#2d3031] select-none"
          style={{ marginTop: m(10), fontSize: m(15), letterSpacing: '-0.05em', ...fade(0) }}
        >
          Your Launch Deserves to
          <span className="relative inline-block" style={{ marginLeft: m(6), transform: 'rotate(-5deg)' }}>
            <BurningText
              burning={ctaActive}
              className="font-smooth bg-gradient-to-br from-[#fbc4cb] via-[#e4495c] via-45% to-[#d72638] bg-clip-text leading-none whitespace-nowrap text-transparent"
              style={{ padding: '0.7em 0.5em 0.6em', margin: '-0.7em -0.5em -0.6em', fontSize: m(26), letterSpacing: '-0.04em' }}
            >
              Slaaay
            </BurningText>
            <svg
              aria-hidden="true"
              viewBox="0 0 147 6"
              className="pointer-events-none absolute overflow-visible"
              style={{ left: m(4), top: m(27), width: m(74), height: m(4) }}
            >
              <line x1="2.5" y1="3" x2="144.5" y2="3" stroke="#d72638" strokeWidth="5" strokeLinecap="round" strokeDasharray="0 9" />
            </svg>
          </span>
        </p>
        <p
          className="hero-fade leading-none font-bold text-[#2d3031]/80"
          style={{ marginTop: m(16), fontSize: 'var(--fs-caption)', letterSpacing: '-0.02em', ...fade(0) }}
        >
          Funnel Builder &middot; AI Creatives Designer
        </p>
      </div>

      {/* Watermark behind her */}
      <div aria-hidden="true" className="hero-fade pointer-events-none absolute inset-0 select-none" style={fade(0)}>
        <span
          className="font-display absolute bg-clip-text leading-none text-transparent uppercase"
          style={{ ...watermark, left: m(6), bottom: m(438), transformOrigin: 'left' }}
        >
          JENESIA
        </span>
        <span
          className="font-display absolute bg-clip-text leading-none text-transparent uppercase"
          style={{ ...watermark, right: m(6), bottom: m(308), transformOrigin: 'right' }}
        >
          RED
        </span>
      </div>

      <FireCanvas
        active={ctaActive}
        className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2"
        style={{ width: m(540), height: m(440), opacity: 0.62 }}
      />

      {/* Portrait: sits on the bottom edge, buttons over her boots */}
      {!portraitFailed ? (
        <div
          className="hero-fade m-hero-portrait pointer-events-none absolute bottom-0 select-none"
          style={fade(0)}
        >
          <div className="portrait-beat relative" data-on={ctaActive || undefined}>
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
              style={{
                opacity: ctaActive ? 0 : 1,
                transition: ctaActive ? 'opacity 0s linear 320ms' : 'opacity 0s',
              }}
            />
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
      ) : null}

      {/* Buttons */}
      <div
        className="absolute inset-x-0 z-20 flex flex-col items-center"
        style={{ bottom: `calc(${m(26)} + env(safe-area-inset-bottom, 0px))`, gap: m(14) }}
      >
        <a
          href={HIRE_URL}
          target="_blank"
          rel="noreferrer"
          {...ctaHandlers}
          onClick={(e) => {
            setCtaActive(false)
            bookCall(e)
          }}
          className="hero-fade cta-ring inline-flex items-center justify-center bg-brand-red font-extrabold whitespace-nowrap text-white uppercase active:bg-brand-red-dark"
          style={{
            ...fade(0),
            width: m(250),
            height: m(45),
            borderRadius: m(12),
            fontSize: 'var(--fs-button)',
            letterSpacing: '-0.02em',
            boxShadow: `0 ${m(8)} ${m(24)} rgba(0,0,0,0.2)`,
          }}
        >
          HIRE ME. LET&apos;S TALK!
        </a>
        <button
          type="button"
          onClick={handleViewPortfolio}
          {...ctaHandlers}
          className="hero-fade inline-flex cursor-pointer items-center justify-center border-solid border-brand-red bg-white/65 backdrop-blur-md font-bold whitespace-nowrap text-brand-red active:bg-[#222] active:text-white"
          style={{
            ...fade(0),
            width: m(250),
            height: m(42),
            borderWidth: m(2.5),
            borderRadius: m(12),
            gap: m(8),
            fontSize: 'var(--fs-button)',
            letterSpacing: '-0.025em',
            boxShadow: `0 ${m(8)} ${m(24)} rgba(0,0,0,0.12)`,
          }}
        >
          <span>view my portfolio</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{ width: m(18), height: m(18) }}>
            <path d="M4 12h15m-6.5-7 7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Browsers hold audio back until the first tap */}
      <div
        role="status"
        className="pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 rounded-full bg-[#181818]/90 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-opacity duration-200"
        style={{ top: `calc(${m(8)} + env(safe-area-inset-top, 0px))`, opacity: ctaActive && soundOn && soundLocked ? 1 : 0 }}
      >
        Tap anywhere to turn on sound
      </div>

      <div className="hero-fade absolute z-40" style={{ ...fade(0), left: m(-14), top: `calc(${m(-16)} + env(safe-area-inset-top, 0px))` }}>
        <VinylToggle
          soundOn={soundOn}
          flash={soundFlash}
          onToggle={() => {
            setSoundOn((v) => !v)
            setSoundFlash((n) => n + 1)
          }}
        />
      </div>
    </section>
  )
}
