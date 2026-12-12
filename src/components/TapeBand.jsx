import useInView from '../hooks/useInView'

/*
 * A strip of danger-style tape with the words sliding along it forever. The
 * line is written twice and slides by exactly one copy, so the loop is
 * seamless. Decorative: hidden from screen readers.
 */
const WORDS = [
  'FUNNELS', 'SLAAAY', 'NO HALF-ASSING', 'BIG LAUNCH', 'NO CHAOS',
  'JUST STRATEGY', 'NO GUESSWORK', 'RESULTS', 'AUTOMATIONS', 'DIGITAL MAGIC',
]
const LINE = `${WORDS.join(' \u2022 ')} \u2022`

// `top` is the tape's centre in Canva px (`--u`), `angle` in degrees.
export default function TapeBand({ top, angle = 0, reverse = false }) {
  // Paused while off screen, so it costs nothing there.
  const [ref, inView] = useInView({ threshold: 0 })
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="tape font-display"
      style={{ top: `calc(${top} * var(--u))`, rotate: `${angle}deg` }}
    >
      <div className="tape-track" data-reverse={reverse || undefined} style={{ animationPlayState: inView ? undefined : 'paused' }}>
        <span>{LINE}</span>
        <span>{LINE}</span>
      </div>
    </div>
  )
}
