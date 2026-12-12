import portrait from '../assets/picsection2.webp'
import useInView from '../hooks/useInView'
import { PANEL } from './panel'

/*
 * "It worked every single time": a white panel on the dark page with a
 * tilted copy card, a dotted line leading to the portrait, and three proof
 * pills. Laid out on a 1920 × 1080 artboard (Canva pixels; `--u` = one pixel).
 */
const u = (n) => `calc(${n} * var(--u))`
const RED = '#d72638'

// The copy card is laid out flat (760 × 411) and then put in perspective so
// its corners land exactly where they are in Canva.
const CARD_W = 760
const CARD_H = 411
const CARD_TRANSFORM = `translate(${u(195)}, ${u(227.5)}) scale(1.06972) perspective(${u(1856)}) rotateX(var(--proof-tilt-x, 0deg)) rotateY(calc(21.39deg + var(--proof-tilt-y, 0deg))) skewY(1.992deg)`

// Dotted line from the card to the portrait, traced from the design.
const LINE = [
  [796, 636], [824, 683], [860, 709], [891, 716], [927, 700], [963, 678],
  [989, 675], [1016, 680], [1079, 709], [1124, 725], [1159, 727], [1213, 698],
]

const PILLS = [
  { label: '8+ Years Tested', left: 1036, width: 225 },
  { label: '$3M+ Generated Sales', left: 1271.5, width: 284.5 },
  { label: 'High Conversion', left: 1565, width: 225.5 },
]

// Catmull-Rom → cubic Bézier, for a smooth curve through the traced points.
function smoothPath(points) {
  let d = `M${points[0][0]} ${points[0][1]}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    d += `C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`
  }
  return d
}
const LINE_PATH = smoothPath(LINE)

export default function ProofSection() {
  const [ref, inView] = useInView({ threshold: 0.35 })

  const tiltCard = (event) => {
    if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const section = event.currentTarget
    const bounds = section.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width - 0.5
    const y = (event.clientY - bounds.top) / bounds.height - 0.5
    section.style.setProperty('--proof-tilt-x', `${-y * 10}deg`)
    section.style.setProperty('--proof-tilt-y', `${x * 16}deg`)
  }

  const resetTilt = ({ currentTarget }) => {
    currentTarget.style.removeProperty('--proof-tilt-x')
    currentTarget.style.removeProperty('--proof-tilt-y')
  }

  // Blur-in entrance, staggered by step. Once in, `filter: none` (a leftover
  // blur(0) would stop the glass pills from blurring what's behind them).
  const enter = (step, extra = '') => ({
    opacity: inView ? 1 : 0,
    filter: inView ? 'none' : `blur(${u(12)})`,
    transform: `${extra} translateY(${inView ? '0px' : u(30)})`.trim(),
    transition:
      'opacity 700ms ease-out, filter 800ms ease-out, transform 800ms cubic-bezier(0.2, 0.8, 0.2, 1)',
    transitionDelay: `${step * 120}ms`,
  })

  return (
    <section
      ref={ref}
      id="proof"
      className="relative w-full"
      onPointerMove={tiltCard}
      onPointerLeave={resetTilt}
      style={{ '--u': 'calc(100cqw / 1920)', height: u(1080) }}
    >
      {/* White panel; continues as HonestSection's shrinking panel */}
      <div
        className="proof-panel absolute"
        style={{
          left: u(PANEL.left),
          right: u(PANEL.right),
          top: u(27),
          // HonestSection's shrinking panel overlaps this edge (no seam)
          bottom: 0,
          borderTopLeftRadius: u(PANEL.radius),
          borderTopRightRadius: u(PANEL.radius),
        }}
      />

      {/* Portrait with the curved "It worked every Single Time" lettering */}
      <img
        src={portrait}
        alt="Jenesia seated on the floor — it worked every single time"
        className="absolute max-w-none mix-blend-multiply select-none"
        style={{ left: u(1011), top: u(106), width: u(802), ...enter(1) }}
      />

      {/* Dotted connector, drawn on when the section comes into view */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1920 1080"
        className="pointer-events-none absolute inset-0 h-full w-full"
        data-drawn={inView || undefined}
      >
        <defs>
          <linearGradient id="proof-line" gradientUnits="userSpaceOnUse" x1="796" y1="0" x2="1213" y2="0">
            <stop offset="0" stopColor="#c8192c" />
            <stop offset="0.35" stopColor="#6e0c16" />
            <stop offset="0.6" stopColor="#1c1c1c" />
            <stop offset="0.82" stopColor="#1c1c1c" />
            <stop offset="1" stopColor="#1c1c1c" stopOpacity="0.15" />
          </linearGradient>
          <mask id="proof-line-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
            <path
              d={LINE_PATH}
              pathLength="1"
              className="draw-on"
              fill="none"
              stroke="#fff"
              strokeWidth="12"
              strokeLinecap="round"
              style={{ '--draw-dur': '1.4s', '--draw-delay': '0.5s' }}
            />
          </mask>
        </defs>
        <path
          d={LINE_PATH}
          fill="none"
          stroke="url(#proof-line)"
          strokeWidth="3.2"
          strokeDasharray="7 6"
          mask="url(#proof-line-mask)"
        />
      </svg>

      {/* Copy card in perspective */}
      <div className="absolute top-0 left-0" style={enter(0)}>
        <article
          className="proof-perspective-card absolute top-0 left-0 bg-white text-[#232323]"
          style={{
            width: u(CARD_W),
            height: u(CARD_H),
            transformOrigin: '0 0',
            transform: CARD_TRANSFORM,
            border: `${u(2.2)} solid #555555`,
            borderRadius: u(18),
            boxShadow: `0 ${u(8)} ${u(24)} rgba(0,0,0,0.06)`,
          }}
        >
          {/* Avatars + 100+ badge */}
          <div className="absolute flex items-center" style={{ left: u(31), top: u(34.5) }}>
            {['#c9b49a', '#4b5563', '#8a6a52'].map((tone, i) => (
              <span
                key={tone}
                className="block rounded-full"
                style={{
                  width: u(43),
                  height: u(43),
                  marginLeft: i ? u(-10.25) : 0,
                  background: `radial-gradient(circle at 50% 35%, #f3ddca 0 28%, ${tone} 29%)`,
                  boxShadow: `0 0 0 ${u(2)} #fff`,
                }}
              />
            ))}
            <span
              className="flex items-center justify-center font-bold"
              style={{
                marginLeft: u(10),
                width: u(40),
                height: u(32),
                borderRadius: u(7),
                fontSize: u(15),
                letterSpacing: '-0.03em',
                color: RED,
                backgroundColor: '#f1c6ce',
              }}
            >
              100+
            </span>
          </div>

          <p
            className="absolute"
            style={{
              left: u(39),
              top: u(105),
              width: u(690),
              fontSize: u(25),
              lineHeight: u(30.75),
              letterSpacing: '-0.035em',
            }}
          >
            Now you just need to plug into the exact landing page system
            I&rsquo;ve used to help 100+ creators sell their offers,
            consistently and confidently.
          </p>

          <span
            className="absolute block"
            style={{
              left: u(38.5),
              top: u(216),
              width: u(651.5),
              height: u(2),
              background: `linear-gradient(90deg, ${RED}, #e57885)`,
            }}
          />

          <div
            className="absolute"
            style={{
              left: u(38.5),
              top: u(246.2),
              fontSize: u(17),
              lineHeight: u(22),
              letterSpacing: '-0.02em',
            }}
          >
            <p>
              You already have the idea.
              <br />
              The offer.The expertise.
            </p>
            <p style={{ marginTop: u(21) }}>
              But turning it all into something you&rsquo;re ready to launch?
              That&rsquo;s another story.
            </p>
            <p style={{ marginTop: u(22) }}>
              You don&rsquo;t have to figure out every Funnel, Sequences, and
              Design on your own.
            </p>
          </div>
        </article>
      </div>

      {/* Proof pills: frosted glass, lift and shine on hover */}
      {PILLS.map((pill, i) => (
        <span
          key={pill.label}
          className="absolute"
          style={{
            left: u(pill.left),
            top: u(871.8),
            width: u(pill.width),
            height: u(43.6),
            ...enter(3 + i),
          }}
        >
          <span
            className="glass-pill flex h-full w-full items-center justify-center rounded-full font-bold whitespace-nowrap text-white"
            style={{ fontSize: u(21.9), letterSpacing: '-0.03em' }}
          >
            {pill.label}
          </span>
        </span>
      ))}
    </section>
  )
}
