import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getLevels, getPosition, getSnapshot, LEVEL_BINS, subscribe } from '../audio/heroMusic'
import { LYRICS } from '../audio/lyrics'

/*
 * Instagram-style lyrics, lower left: only the line being sung, in big bold
 * capitals, each word lighting up as it's sung (the rest dimmed). The word
 * being sung pops on the beat (driven by the bass level of the music).
 * Shown only on the landing page (while the hero is on screen) and only
 * while the music plays.
 */
const MAX_LINE = 4 // a line's words are spread over at most this many seconds
const SING = 0.85 // words finish lighting up at 85% of the line's time

function lineAt(t) {
  for (let i = LYRICS.length - 1; i >= 0; i--) {
    const line = LYRICS[i]
    if (line.at > t) continue
    const end = line.for != null ? line.at + line.for : (LYRICS[i + 1]?.at ?? Infinity)
    return t < end ? i : null
  }
  return null
}

function useHeroVisible() {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const hero = document.getElementById('hero')
    if (!hero) return
    const io = new IntersectionObserver(([e]) => setVisible(e.intersectionRatio > 0.35), {
      threshold: [0, 0.35, 1],
    })
    io.observe(hero)
    return () => io.disconnect()
  }, [])
  return visible
}

export default function Lyrics() {
  const { playing } = useSyncExternalStore(subscribe, getSnapshot)
  const onLanding = useHeroVisible()
  const active = playing && onLanding
  const [t, setT] = useState(0)
  const boxRef = useRef(null)

  // Song clock + beat pulse.
  useEffect(() => {
    if (!active) return
    const levels = new Uint8Array(LEVEL_BINS)
    let beat = 0
    let raf
    const tick = () => {
      setT(getPosition())
      getLevels(levels)
      const bass = (levels[0] + levels[1] + levels[2] + levels[3]) / (4 * 255)
      // fast attack, quick release, emphasised peaks
      const target = Math.max(0, (bass - 0.45) / 0.55) ** 1.5
      beat = target > beat ? target : beat * 0.86
      boxRef.current?.style.setProperty('--beat', beat.toFixed(3))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active])

  const index = active ? lineAt(t) : null
  const line = index != null ? LYRICS[index] : null
  if (!line?.text) return null

  const words = line.text.split(/\s+/)
  const next = LYRICS[index + 1]?.at ?? line.at + MAX_LINE
  const span = Math.min(line.for ?? next - line.at, MAX_LINE) * SING
  const sung = Math.min(words.length, Math.floor(((t - line.at) / span) * words.length) + 1)

  return (
    <div
      ref={boxRef}
      aria-live="polite"
      className="pointer-events-none fixed bottom-[14vh] left-10 z-50 max-w-[min(480px,80vw)]"
    >
      <p
        key={index}
        className="lyric-line text-[clamp(22px,2vw,36px)] leading-[1.08] font-black tracking-[-0.02em] text-black uppercase"
      >
        {words.map((w, i) => (
          <span
            key={i}
            className="inline-block transition-opacity duration-100"
            style={{
              opacity: i < sung ? 1 : 0.35,
              transform: i === sung - 1 ? 'scale(calc(1 + 0.14 * var(--beat, 0)))' : undefined,
              transformOrigin: 'center bottom',
            }}
          >
            {w}&nbsp;
          </span>
        ))}
      </p>
    </div>
  )
}
