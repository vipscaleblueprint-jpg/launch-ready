import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  LEVEL_BINS,
  TRACK_TITLE,
  getLevels,
  getPosition,
  getSnapshot,
  seekTo,
  subscribe,
  toggleMute,
  togglePlayback,
} from '../audio/heroMusic'

/*
 * Floating "now playing" pill that appears once the visitor enters the
 * portfolio (the music keeps playing from the hero). Controls: play/pause,
 * a seekable progress bar, mute, and collapse to a small disc.
 * The equaliser bars are driven by the real audio, and the vinyl spins only
 * while the music plays.
 */
const BAR_COUNT = 18

const fmt = (s) => {
  const t = Math.max(0, Math.floor(s))
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}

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
const VolumeIcon = ({ muted, ...p }) => (
  <Icon {...p}>
    <path d="M4 9.5v5h3.4l4.3 3.6a.8.8 0 0 0 1.3-.6V6.5a.8.8 0 0 0-1.3-.6L7.4 9.5H4Z" />
    {muted ? (
      <path
        d="m16 9.5 5 5m0-5-5 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    ) : (
      <path
        d="M16 9a4.2 4.2 0 0 1 0 6m2.4-8.4a7.6 7.6 0 0 1 0 10.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    )}
  </Icon>
)

function Vinyl({ playing, className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`mp-vinyl relative shrink-0 rounded-full ${className}`}
      style={{ animationPlayState: playing ? 'running' : 'paused' }}
    >
      <span className="absolute inset-[34%] rounded-full bg-brand-red shadow-[inset_0_0_0_2px_rgba(0,0,0,0.25)]" />
      <span className="absolute inset-[47%] rounded-full bg-[#111]" />
    </div>
  )
}

export default function MusicPlayer() {
  const { committed, playing, muted, duration } = useSyncExternalStore(
    subscribe,
    getSnapshot,
  )
  const [collapsed, setCollapsed] = useState(false)
  const [time, setTime] = useState(0)
  // While dragging the bar we show the drag position and seek on release.
  const [scrub, setScrub] = useState(null)
  const barRefs = useRef([])
  const levels = useRef(new Uint8Array(LEVEL_BINS))

  // Clock (a few times a second) and equaliser (every frame while playing).
  useEffect(() => {
    if (!committed) return
    let raf = 0
    let lastTick = 0
    const smooth = new Array(BAR_COUNT).fill(0)
    const frame = (now) => {
      if (now - lastTick > 200) {
        lastTick = now
        setTime(getPosition())
      }
      getLevels(levels.current)
      for (let i = 0; i < BAR_COUNT; i++) {
        // Spread the lower ~60% of the spectrum (where the music lives) over the bars.
        const bin = 1 + Math.floor((i / BAR_COUNT) * LEVEL_BINS * 0.6)
        const v = levels.current[bin] / 255
        smooth[i] += (v - smooth[i]) * 0.35
        const el = barRefs.current[i]
        if (el) el.style.transform = `scaleY(${0.12 + smooth[i] * 0.88})`
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [committed, collapsed])

  if (!committed) return null

  const shown = scrub ?? time
  const progress = duration ? Math.min(shown / duration, 1) : 0

  const commitScrub = () => {
    if (scrub !== null) seekTo(scrub)
    setScrub(null)
  }

  const playButton = (
    <button
      type="button"
      onClick={togglePlayback}
      aria-label={playing ? 'Pause music' : 'Play music'}
      className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white text-[#161616] shadow-[0_4px_14px_rgba(0,0,0,0.35)] transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95"
    >
      {playing ? <PauseIcon /> : <PlayIcon className="size-5 translate-x-px" />}
    </button>
  )

  const iconButton = (label, onClick, children) => (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-white/60 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
    >
      {children}
    </button>
  )

  return (
    <div
      role="region"
      aria-label="Music player"
      className="mp-enter fixed bottom-4 left-4 z-50 flex items-center rounded-full border border-white/10 bg-[#141414]/85 p-2 text-white shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl max-sm:bottom-3 max-sm:left-3"
    >
      <Vinyl playing={playing} className="size-12" />

      {collapsed ? (
        <div className="flex items-center gap-1 pr-1 pl-2">
          {playButton}
          {iconButton(
            'Expand music player',
            () => setCollapsed(false),
            <Icon className="size-4">
              <path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Icon>,
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3 pr-1 pl-3">
          <div className="w-44 min-w-0 max-sm:w-32">
            <div className="flex items-center gap-1.5 text-[10px] leading-none font-bold tracking-[0.14em] uppercase">
              <span
                className={`flex h-2.5 items-end gap-[2px] ${playing ? 'text-brand-red' : 'text-white/35'}`}
                aria-hidden="true"
              >
                {Array.from({ length: 3 }, (_, i) => (
                  <i
                    key={i}
                    className="mp-eq-mini block w-[2px] rounded-full bg-current"
                    style={{
                      animationDelay: `${i * 0.18}s`,
                      animationPlayState: playing ? 'running' : 'paused',
                    }}
                  />
                ))}
              </span>
              <span className={playing ? 'text-white/60' : 'text-white/40'}>
                {playing ? 'Now playing' : 'Paused'}
              </span>
            </div>
            <p className="mt-1 truncate text-[15px] leading-tight font-bold">{TRACK_TITLE}</p>

            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={Math.max(duration, 1)}
                step={0.1}
                value={shown}
                disabled={!duration}
                aria-label="Seek"
                aria-valuetext={`${fmt(shown)} of ${fmt(duration)}`}
                onChange={(e) => setScrub(Number(e.target.value))}
                onPointerUp={commitScrub}
                onKeyUp={commitScrub}
                onBlur={commitScrub}
                className="mp-range min-w-0 flex-1"
                style={{ '--p': `${progress * 100}%` }}
              />
              <span className="shrink-0 text-[10px] leading-none font-medium text-white/50 tabular-nums">
                {fmt(shown)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <div
              className="flex h-9 w-[54px] items-center gap-[2px] max-sm:hidden"
              aria-hidden="true"
            >
              {Array.from({ length: BAR_COUNT }, (_, i) => (
                <span
                  key={i}
                  ref={(el) => (barRefs.current[i] = el)}
                  className="h-full w-[2px] origin-center rounded-full bg-gradient-to-t from-brand-red to-[#ff9a5a]"
                  style={{ transform: 'scaleY(0.12)' }}
                />
              ))}
            </div>
            {playButton}
            {iconButton(
              muted ? 'Unmute music' : 'Mute music',
              toggleMute,
              <VolumeIcon muted={muted} className="size-[18px]" />,
            )}
            {iconButton(
              'Collapse music player',
              () => setCollapsed(true),
              <Icon className="size-4">
                <path d="m15 5-7 7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </Icon>,
            )}
          </div>
        </div>
      )}
    </div>
  )
}
