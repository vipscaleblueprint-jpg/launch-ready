import { useEffect, useState, useSyncExternalStore } from 'react'
import { getPosition, getSnapshot, subscribe } from '../audio/heroMusic'
import { LYRICS } from '../audio/lyrics'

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
    if (!hero) {
      setVisible(false)
      return
    }
    const io = new IntersectionObserver(([e]) => setVisible(e.intersectionRatio > 0.35), {
      threshold: [0, 0.35, 1],
    })
    io.observe(hero)
    return () => io.disconnect()
  }, [])
  return visible
}

function lyricText(text) {
  return text.split(/(\*\*.*?\*\*)/g).map((part, index) =>
    part.startsWith('**') ? <strong key={index}>{part.slice(2, -2)}</strong> : part,
  )
}

export default function Lyrics() {
  const { playing } = useSyncExternalStore(subscribe, getSnapshot)
  const onLanding = useHeroVisible()
  const active = playing && onLanding
  const [index, setIndex] = useState(() => lineAt(getPosition()))

  useEffect(() => {
    if (!active) return
    let raf
    const tick = () => {
      setIndex(lineAt(getPosition()))
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [active])

  if (!active || index == null) return null

  return (
    <div className="lyrics-window pointer-events-none fixed bottom-[14vh] left-10 z-50 max-sm:left-4">
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {LYRICS[index].text.replaceAll('**', '')}
      </span>
      <div className="lyrics-stack" aria-hidden="true">
        {LYRICS.map((line, i) => (
          <p
            key={line.at}
            className="lyric-line"
            data-active={i === index ? '' : undefined}
            style={{
              '--line-offset': i - index,
              opacity: Math.abs(i - index) > 2 ? 0 : i === index ? 1 : 0.45,
            }}
          >
            <span>{lyricText(line.text)}</span>
          </p>
        ))}
      </div>
    </div>
  )
}
