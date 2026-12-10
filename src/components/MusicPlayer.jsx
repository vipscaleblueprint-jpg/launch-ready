import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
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
const MINI = 64 // minimised disc size (px)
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
  const [collapsed, setCollapsed] = useState(false)
  const discRef = useRef(null)
  useSpin(discRef, playing)

  if (!committed) return null

  const ctl = (label, onClick, icon, big = false) => (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      tabIndex={playing && !collapsed ? 0 : -1}
      className={`grid shrink-0 cursor-pointer place-items-center rounded-full text-[#d62236] transition-[background-color,scale] duration-150 hover:bg-[#d62236]/12 active:scale-90 focus-visible:outline-2 focus-visible:outline-[#d62236] ${big ? 'size-10' : 'size-8'}`}
    >
      {icon}
    </button>
  )

  return (
    <div
      role="region"
      aria-label="Music player"
      className="mp-enter fixed bottom-4 left-4 z-50 max-sm:bottom-3 max-sm:left-3 max-sm:scale-[0.85] max-sm:origin-bottom-left"
    >
      <div
        className="mp-card mp-glass relative overflow-hidden"
        data-paused={playing ? undefined : ''}
        data-collapsed={collapsed ? '' : undefined}
        style={{
          width: collapsed ? MINI : CARD_W,
          height: collapsed ? MINI : CARD_H,
          borderRadius: collapsed ? MINI / 2 : 24,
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
            {ctl('Minimise music player', () => setCollapsed(true), <CloseIcon className="size-[18px]" />)}
          </div>
        </div>

        {/* Paused: big play button over the full cover */}
        <button
          type="button"
          onClick={togglePlayback}
          aria-label="Play music"
          tabIndex={playing || collapsed ? -1 : 0}
          className="mp-play absolute inset-0 grid cursor-pointer place-items-center"
        >
          <PlayIcon className="size-12 text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]" />
        </button>

        {/* Minimised: the whole disc opens the card again */}
        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Open music player"
            className="absolute inset-0 z-10 cursor-pointer rounded-full"
          />
        )}
      </div>
    </div>
  )
}
