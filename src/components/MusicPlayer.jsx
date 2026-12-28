import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import useMobile, { MOBILE_QUERY } from '../hooks/useMobile'
import {
  TRACK_TITLE,
  getSnapshot,
  seekTo,
  subscribe,
  togglePlayback,
} from '../audio/heroMusic'

/*
 * Floating music card that appears once the visitor enters the portfolio
 * (the music keeps playing from the hero).
 *
 * Playing: the cover art spins as a disc, half out of the top of the card,
 * over a little sound wave and the controls (back to the start, pause,
 * minimise). Paused: the disc stops, turns back upright and opens out
 * into the full cover filling the card, with a big play button over it.
 * Minimised, it's a small spinning disc that opens the card again.
 */
const ARTIST = 'Grizzy Bub, Nice1ne'
const CARD_W = 168
const CARD_H = 134
const DISC_R = 70 // disc radius (px); its centre is the card's top edge
const MINI = 76 // minimised box size (px)
const PAUSED = 74 // paused card size (px); it opens up again on hover
const SPIN = 360 / 3.2 // degrees per second

function Icon({ children, className = 'size-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  )
}

const PlayIcon = (p) => (
  <Icon {...p}>
    <path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5Z" />
  </Icon>
)
const PauseIcon = (p) => (
  <Icon {...p}>
    <rect x="6.5" y="5" width="4" height="14" rx="1.2" />
    <rect x="13.5" y="5" width="4" height="14" rx="1.2" />
  </Icon>
)
const BackIcon = (p) => (
  <Icon {...p}>
    <rect x="5" y="5.5" width="2.6" height="13" rx="1" />
    <path d="M19 6.6v10.8a1 1 0 0 1-1.55.83l-8.1-5.4a1 1 0 0 1 0-1.66l8.1-5.4A1 1 0 0 1 19 6.6Z" />
  </Icon>
)
const NoteIcon = (p) => (
  <Icon {...p}>
    <path d="M10 18.2a3 3 0 1 1-2-2.83V6.2a1 1 0 0 1 .76-.97l9-2.25A1 1 0 0 1 19 4v11.2a3 3 0 1 1-2-2.83V7.28l-7 1.75v9.17Z" />
  </Icon>
)
const ExpandIcon = (p) => (
  <Icon {...p}>
    <path d="M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </Icon>
)
const CloseIcon = (p) => (
  <Icon {...p}>
    <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
  </Icon>
)

// Spins `el` while `playing`; when paused, eases it back upright.
function useSpin(ref, playing) {
  const angle = useRef(0)
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const frame = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (playing) {
        if (!reduced) angle.current = (angle.current + SPIN * dt) % 360
      } else {
        // Shortest way back to upright.
        const to = angle.current > 180 ? 360 : 0
        angle.current += (to - angle.current) * Math.min(1, dt * 14)
        if (Math.abs(to - angle.current) < 0.05) angle.current = 0
      }
      if (ref.current) ref.current.style.rotate = `${angle.current}deg`
      if (playing || angle.current !== 0) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [playing, ref])
}

export default function MusicPlayer() {
  const { committed, playing } = useSyncExternalStore(subscribe, getSnapshot)
  const mobile = useMobile()
  // Phones start as the small disc in the top corner, so it stays clear of the page; a tap opens the card.
  const [collapsed, setCollapsed] = useState(() => matchMedia(MOBILE_QUERY).matches)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const expanded = hovered || focused
  const minimised = collapsed && !expanded
  const discRef = useRef(null)
  useSpin(discRef, playing && !minimised)
  const small = !playing && !expanded

  // A pause (including the section fade) closes the card even if the pointer
  // or keyboard focus is still over it. A fresh hover can open it again.
  useEffect(() => {
    if (!playing) {
      setHovered(false)
      setFocused(false)
    }
  }, [playing])

  const minimise = () => {
    setCollapsed(true)
    setHovered(false)
    setFocused(false)
  }

  if (!committed) return null

  const ctl = (label, onClick, icon, big = false) => (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      tabIndex={playing && !minimised ? 0 : -1}
      className={`grid shrink-0 cursor-pointer place-items-center rounded-full text-[#d62236] transition-[background-color,scale] duration-150 hover:bg-[#d62236]/12 active:scale-90 focus-visible:outline-2 focus-visible:outline-[#d62236] ${big ? 'size-10' : 'size-8'}`}
    >
      {icon}
    </button>
  )

  return (
    <div
      role="region"
      aria-label="Music player"
      // Phones: a tap fires a sticky "hover", which would pop the card open on top of the
      // page; there the small disc opens only from its own expand button.
      onMouseEnter={() => !mobile && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={(event) => {
        if (event.target.matches(':focus-visible')) setFocused(true)
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
      className={
        mobile
          ? 'mp-enter fixed left-3 z-50 origin-top-left scale-[0.85] transition-[top] duration-300'
          : 'mp-enter fixed bottom-4 left-4 z-50'
      }
      // Phones: top-left, in line with the "Let's talk" button. The card clips the disc, so
      // nothing sticks out above it and it can sit right at the top.
      style={mobile ? { top: 8 } : undefined}
    >
      <div
        className="mp-card mp-glass relative overflow-hidden"
        data-paused={playing ? undefined : ''}
        data-collapsed={minimised ? '' : undefined}
        data-small={small ? '' : undefined}
        style={{
          width: small ? PAUSED : minimised ? MINI : CARD_W,
          height: small ? PAUSED : minimised ? MINI : CARD_H,
          borderRadius: small ? 22 : minimised ? 18 : 24,
          '--r': `${DISC_R}px`,
        }}
      >
        {/* Cover: a disc while playing, the whole card when paused */}
        <div className="mp-cover absolute">
          {/* On-brand cover art: the page's red/magenta glow on dark, with grooves
              and the "Launch Ready" script */}
          <div ref={discRef} className="mp-art grid size-full place-items-center">
            <span className="mp-art-word font-bestie leading-none text-brand-red">Launch Ready</span>
          </div>
        </div>
        {/* Disc hub */}
        <span aria-hidden="true" className="mp-hub absolute left-1/2 rounded-full" />

        {/* Details */}
        <div className="mp-details absolute inset-x-0 bottom-0 flex flex-col items-center px-3 pb-2 text-center">
          <span aria-hidden="true" className="flex h-4 items-center gap-[2px] text-[#d62236]/70">
            {[0.5, 1, 0.7, 0.9, 0.45].map((h, i) => (
              <i
                key={i}
                className="mp-eq-mini block w-[1.5px] rounded-full bg-current"
                style={{ height: `${h * 100}%`, animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
          <div className="mt-0.5 flex items-center gap-2">
            {ctl('Back to the start', () => seekTo(0), <BackIcon className="size-[18px]" />)}
            {ctl('Pause music', togglePlayback, <PauseIcon className="size-6" />, true)}
            {ctl('Minimise music player', minimise, <CloseIcon className="size-[18px]" />)}
          </div>
        </div>

        {/* Paused: big play button over the full cover */}
        <button
          type="button"
          onClick={togglePlayback}
          aria-label="Play music"
          tabIndex={playing || minimised ? -1 : 0}
          className="mp-play absolute inset-0 grid cursor-pointer place-items-center"
        >
          <PlayIcon className={`${small ? 'size-[31px]' : 'size-10'} text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]`} />
        </button>

        {/* Minimised: a small cover box. Note while playing, play triangle
            when paused; tapping it toggles playback. */}
        {minimised && (
          <>
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={playing ? 'Pause music' : 'Play music'}
              className="mp-mini absolute inset-0 z-10 grid cursor-pointer place-items-center"
            >
              {playing ? (
                <NoteIcon className="mp-note size-8 text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.45)]" />
              ) : (
                <PlayIcon className="size-6 text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.45)]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Open music player"
              className="mp-expand absolute top-1 right-1 z-20 grid size-6 cursor-pointer place-items-center rounded-full bg-black/35 text-white"
            >
              <ExpandIcon className="size-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
