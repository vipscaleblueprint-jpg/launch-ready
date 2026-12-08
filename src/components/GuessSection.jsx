import { useEffect, useRef } from 'react'
import GlossyRope from './GlossyRope'

/*
 * "Let me Guess...": the four-pose photo across a light grey floor, three
 * stage chips ("this will work" → "roadblocks and challenges" → "I'm making
 * sales"), and a glossy red rope that runs through the held hands.
 *
 * Once the photo fills the screen (the section's bottom reaches the bottom of
 * the screen), the section pins: scrolling then only grows the rope, and the
 * page moves on once the rope has reached the end. Laid out on a 1920 × 1253
 * artboard (Canva px; `--u` = one px).
 *
 * The copy sits in place blurred and sharpens once you get to it (and it's
 * all on screen), like the section before.
 */
const u = (n) => `calc(${n} * var(--u))`

const HEIGHT = 1253
const RED = '#d62839'
const INK = '#262626'
const BODY = 26.2 // body copy size

// The four-pose photo. Until it's added, a placeholder marks where it goes:
// import it here (a transparent PNG laid out on the full 1920 × 1253 artboard)
// and set PHOTO_SRC to it.
const PHOTO_SRC = null
const PHOTO = { left: 0, top: 300, width: 1920, height: HEIGHT - 300 }

// Stage chips: white tags with a square that turns red, and a red glow, once
// the rope has passed them (see .guess-chip).
const CHIPS = [
  { label: 'this will work', left: 352, top: 858, width: 214 },
  { label: 'roadblocks and challenges', left: 940, top: 646, width: 348 },
  { label: 'I’m making sales', left: 1526, top: 409, width: 243 },
]

// The rope: in from the left edge, through the first pair of held hands, up
// across the floor and through the second pair, then out at the right edge.
const ROPE = [
  [-40, 770], [150, 865], [330, 942], [470, 960], [594, 935], [700, 885],
  [850, 832], [1050, 795], [1220, 760], [1360, 705], [1500, 620],
  [1600, 557], [1683, 517], [1790, 495], [1880, 485], [1990, 478],
]
// Scroll distance (Canva px) the section stays pinned while the rope grows.
const PIN = 1100

export default function GuessSection() {
  const wrapRef = useRef(null)
  const sectionRef = useRef(null)
  const ropeRef = useRef(null)
  const chipRefs = useRef([])

  useEffect(() => {
    const wrap = wrapRef.current
    const section = sectionRef.current
    if (!wrap || !section) return
    let frame = 0
    // How far along the rope (0–1) it reaches each chip's middle.
    let chipAt = null
    const toggle = (el, key, on) => {
      if ((key in el.dataset) === on) return
      if (on) el.dataset[key] = ''
      else delete el.dataset[key]
    }
    const update = () => {
      frame = 0
      const rect = section.getBoundingClientRect()
      const vh = window.innerHeight
      const unit = rect.width / 1920

      // Rope: grows only while the section is pinned, with the scroll.
      // (It pins once it has scrolled up by its overflow past the screen.)
      const pinnedAt = rect.height - vh
      const scrolled = -wrap.getBoundingClientRect().top - pinnedAt
      const grown = scrolled / (PIN * unit)
      ropeRef.current?.grow(grown)

      // Chips light up once the rope has passed them.
      chipAt ??= ropeRef.current ? CHIPS.map((c) => ropeRef.current.fractionAtX(c.left + c.width / 2)) : null
      chipRefs.current.forEach((el, i) => el && chipAt && toggle(el, 'lit', grown >= chipAt[i]))

      // Copy: sharp once its middle is above 85% of the screen (or the page
      // can't scroll it any higher) and it's all on screen.
      for (const el of section.querySelectorAll('.blur-reveal')) {
        const box = el.getBoundingClientRect()
        const centerY = (box.top + box.bottom) / 2
        const whole = box.top >= 0 && box.bottom <= vh
        const reached = centerY < vh * 0.85 || rect.bottom <= vh + 2
        toggle(el, 'shown', reached && whole)
      }
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // Blurred in place until reached (see .blur-reveal); `delay` staggers.
  const reveal = (delay = 0) => ({ '--reveal-delay': `${delay}ms` })

  return (
    <div
      ref={wrapRef}
      className="relative w-full"
      style={{ '--u': 'calc(100cqw / 1920)', height: u(HEIGHT + PIN) }}
    >
      <section
        ref={sectionRef}
        id="guess"
        className="sticky w-full overflow-hidden"
        style={{
          // Pinned with its bottom at the bottom of the screen
          top: `calc(100vh - ${u(HEIGHT)})`,
          height: u(HEIGHT),
          color: INK,
          // Light grey floor with a soft shadowed sweep, as in Canva
          background: `radial-gradient(ellipse 60% 45% at 62% 62%, #d9d9d9 0%, rgba(217,217,217,0) 70%),
            radial-gradient(ellipse 45% 35% at 20% 35%, #e2e2e2 0%, rgba(226,226,226,0) 70%), #efefef`,
        }}
      >
        {/* Four-pose photo (placeholder for now) */}
        {PHOTO_SRC ? (
          <img
            src={PHOTO_SRC}
            alt="Jenesia in four poses, linked hand in hand"
            className="absolute max-w-none select-none"
            style={{ left: u(PHOTO.left), top: u(PHOTO.top), width: u(PHOTO.width) }}
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute font-poppins"
            style={{
              left: u(PHOTO.left + 40),
              top: u(PHOTO.top + 120),
              width: u(PHOTO.width - 80),
              height: u(PHOTO.height - 160),
              border: `${u(3)} dashed rgba(0,0,0,0.14)`,
              borderRadius: u(28),
              background: 'rgba(255,255,255,0.25)',
              color: 'rgba(0,0,0,0.3)',
              fontSize: u(22),
              letterSpacing: '0.02em',
              padding: `${u(24)} ${u(32)}`,
            }}
          >
            Photo placeholder — four poses, hand in hand
          </div>
        )}

        {/* The rope, over the photo and under the chips and copy */}
        <GlossyRope
          ref={ropeRef}
          id="guess-rope"
          points={ROPE}
          viewBox={`0 0 1920 ${HEIGHT}`}
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        />

        <h2
          className="blur-reveal font-smooth absolute leading-none font-normal whitespace-nowrap"
          style={{ left: u(170), top: u(123), fontSize: u(78), letterSpacing: '-0.05em', color: RED, ...reveal(0) }}
        >
          Let me Guess...
        </h2>

        <div
          className="blur-reveal font-poppins absolute whitespace-nowrap"
          style={{ left: u(171), top: u(262), fontSize: u(BODY), letterSpacing: '-0.025em', ...reveal(150) }}
        >
          You&rsquo;re juggling content, design, tech, funnels, and ads. The more
          you learn, the messier it gets.
        </div>
        <div
          className="blur-reveal font-poppins absolute whitespace-nowrap"
          style={{ left: u(171), top: u(321), fontSize: u(BODY), letterSpacing: '-0.025em', ...reveal(300) }}
        >
          Deep down, you know your course could{' '}
          <em
            style={{
              textDecorationLine: 'underline',
              textDecorationStyle: 'dotted',
              textDecorationColor: RED,
              textDecorationThickness: u(2.5),
              textUnderlineOffset: u(6),
            }}
          >
            change lives...
          </em>
        </div>

        {/* Stage chips */}
        {CHIPS.map((chip, i) => (
          <span
            key={chip.label}
            data-rise=""
            className="blur-reveal absolute"
            style={{
              left: u(chip.left),
              top: u(chip.top),
              width: u(chip.width),
              height: u(62),
              ...reveal(150 * i),
            }}
          >
            <span
              ref={(el) => (chipRefs.current[i] = el)}
              className="guess-chip font-poppins flex h-full w-full items-center bg-white font-semibold whitespace-nowrap"
              style={{
                paddingLeft: u(24),
                gap: u(15),
                borderRadius: u(10),
                fontSize: u(20),
                letterSpacing: '-0.04em',
              }}
            >
              <span className="guess-chip-square block shrink-0" style={{ width: u(23), height: u(23) }} />
              {chip.label}
            </span>
          </span>
        ))}

        {/* Right-hand copy */}
        <div className="absolute text-right" style={{ right: u(123), top: u(940) }}>
          <p
            className="blur-reveal font-poppins whitespace-nowrap"
            style={{ fontSize: u(BODY), lineHeight: u(32), letterSpacing: '-0.025em', ...reveal(0) }}
          >
            That gap between &ldquo;this will work&rdquo; and &ldquo;I&rsquo;m making
            sales&rdquo;? That&rsquo;s where most creators quit.
          </p>
          <p
            className="blur-reveal font-bestie leading-none whitespace-nowrap"
            style={{ marginTop: u(44), fontSize: u(51), color: RED, ...reveal(200) }}
          >
            But not you, You&rsquo;re still here
          </p>
          <p
            className="blur-reveal font-poppins whitespace-nowrap"
            style={{
              marginTop: u(36.5),
              fontSize: u(BODY),
              lineHeight: u(27),
              letterSpacing: '-0.025em',
              ...reveal(400),
            }}
          >
            That right there? That&rsquo;s what separates coaches who dabble
            <br />
            from creators who scale.
          </p>
        </div>
      </section>
    </div>
  )
}
