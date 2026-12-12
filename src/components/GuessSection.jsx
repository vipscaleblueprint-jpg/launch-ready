import { useEffect, useRef } from 'react'
import GlossyRope from './GlossyRope'
import photo from '../assets/picsection6.jpg'

const WIDTH = 1920
const HEIGHT = 1080
const PIN = 1560
const START_ZOOM = 1.11
const END_ZOOM = START_ZOOM * 1.015
const OPENING_TOP_CROP = 120
const RIGHT_PAN = WIDTH * 0.025
// Bare backdrop above the figures: the most the final wide shot may crop off.
const TOP_SPACE = 155

const u = (n) => `calc(${n} * var(--u))`
const clamp = (n, max = 1) => Math.min(max, Math.max(0, n))
const ease = (n) => {
  const t = clamp(n)
  return t * t * t * (10 + t * (6 * t - 15))
}
const mix = (a, b, t) => a + (b - a) * t

// Trace against the 1150 x 647 photo preview, then map to the shared scene.
const photoPoint = ([x, y]) => [(x / 1150) * WIDTH, (y / 647) * HEIGHT]
function composeShot(progress, viewHeight) {
  const topCrop = OPENING_TOP_CROP + Math.max(0, HEIGHT - viewHeight) * 0.67
  const openingY = clamp(HEIGHT * START_ZOOM - viewHeight, topCrop)
  const pan = ease((progress - 0.1) / 0.8)
  const zoom = mix(START_ZOOM, END_ZOOM, pan)
  // Last stretch: pull back to show the whole photo (shrinking it to fit on
  // screens too short for that).
  const pullback = ease((progress - 0.78) / 0.2)
  const wideZoom = Math.min(1, viewHeight / (HEIGHT - TOP_SPACE))
  const wideY = HEIGHT * wideZoom - viewHeight
  return {
    x: mix(RIGHT_PAN * pan, (WIDTH * wideZoom - WIDTH) / 2, pullback),
    y: mix(
      (openingY + viewHeight / 2) * (zoom / START_ZOOM) - viewHeight / 2,
      wideY < 0 ? wideY / 2 : wideY,
      pullback,
    ),
    zoom: mix(zoom, wideZoom, pullback),
  }
}

// Traced from the design mockup, in scene px: in from the left, under the
// joined hands, round the laptop, out to her fingertips, back around the legs,
// then up past the chair and off the top.
const ROPE = [
  [-63, 757], [-5, 727], [76, 712], [182, 701], [280, 709], [353, 728],
  [416, 765], [450, 806], [519, 847], [593, 858], [623, 896], [658, 962],
  [715, 999], [792, 1009], [881, 1014], [971, 1014], [1044, 1007], [1084, 977],
  [1101, 926], [1101, 869], [1091, 800], [1067, 752], [1033, 727], [1084, 746],
  [1150, 772], [1231, 792], [1328, 816], [1426, 831], [1515, 836], [1589, 832],
  [1623, 808], [1627, 769], [1611, 731], [1580, 708], [1532, 691], [1479, 658],
  [1418, 621], [1369, 580], [1330, 525], [1310, 466], [1314, 418], [1341, 393],
  [1385, 367], [1434, 322], [1475, 267], [1509, 210], [1537, 167], [1570, 122],
  [1601, 70], [1633, 11],
]
const HANDS = ROPE[9]

// Put the joined fingers back in front of the rope, including its shadow.
const HAND_OCCLUSION = [
  [323, 515], [331, 505], [344, 495], [355, 493], [367, 484],
  [373, 495], [364, 509], [358, 520], [360, 528], [352, 533],
  [346, 530], [339, 526], [331, 522],
].map(photoPoint).map((point) => point.join(',')).join(' ')

// The rope passes behind the upper sock.
const SOCK_OCCLUSION = [
  [1472, 704], [1486, 693], [1498, 682], [1513, 672], [1521, 662], [1517, 652],
  [1524, 642], [1545, 638], [1578, 641], [1592, 660], [1578, 674], [1553, 687],
  [1530, 702], [1512, 718], [1498, 733], [1474, 730],
].map((point) => point.join(',')).join(' ')
const OCCLUSIONS = [HAND_OCCLUSION, SOCK_OCCLUSION]

const CHIPS = [
  { label: 'this will work', at: [255, 461], stage: 0 },
  { label: 'roadblocks and challenges', at: [683, 328], stage: 0.3 },
  { label: 'I\u2019m making sales', at: [912, 107], stage: 0.68, litAtOpening: true },
].map((chip) => ({ ...chip, at: photoPoint(chip.at) }))

export default function GuessSection() {
  const wrapRef = useRef(null)
  const sectionRef = useRef(null)
  const sceneRef = useRef(null)
  const chipRefs = useRef([])

  useEffect(() => {
    const wrap = wrapRef.current
    const section = sectionRef.current
    const scene = sceneRef.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let lastFrame = 0
    let progress

    const update = (now) => {
      frame = 0
      const rect = section.getBoundingClientRect()
      if (!rect.width) return
      const unit = rect.width / WIDTH
      const viewHeight = rect.height / unit
      section.toggleAttribute('data-guess-extended', viewHeight < HEIGHT - 155 || viewHeight > HEIGHT)
      const reduced = motion.matches
      const target = reduced ? 1 : clamp(-wrap.getBoundingClientRect().top / (PIN * unit))
      const elapsed = Math.max(0, now - lastFrame)
      lastFrame = now
      // Ease toward the scroll position to soften mouse-wheel and trackpad steps.
      progress = progress === undefined || reduced
        ? target
        : mix(progress, target, 1 - Math.exp(-elapsed / 110))
      if (Math.abs(target - progress) < 0.0005) progress = target

      const { x, y, zoom } = composeShot(reduced ? 0 : progress, viewHeight)
      scene.style.transform = `translate3d(${-x * unit}px, ${-y * unit}px, 0) scale(${zoom})`
      const ropeProgress = clamp((progress - 0.025) / 0.675)
      scene.style.setProperty('--guess-rope-dash', `${ropeProgress} 2`)
      scene.style.setProperty('--guess-rope-visibility', ropeProgress > 0.001 ? 'visible' : 'hidden')
      // All the copy shows on the opening frame, clears for the pan, and returns
      // for the final wide shot.
      const copy = reduced ? 1 : Math.max(
        1 - ease((progress - 0.12) / 0.22),
        ease((progress - 0.88) / 0.12),
      )
      section.style.setProperty('--guess-intro', copy)
      section.style.setProperty('--guess-outro', copy)
      chipRefs.current.forEach((chip, i) => {
        const { at: [, chipY], stage, litAtOpening } = CHIPS[i]
        chip?.toggleAttribute('data-lit', progress >= stage || (litAtOpening && progress <= 0.1))
        // Don't show a label while the top of the screen would slice through it.
        chip?.toggleAttribute('data-clipped', chipY * zoom - y < 12)
      })
      if (progress !== target) frame = requestAnimationFrame(update)
    }
    const schedule = () => {
      if (frame) return
      lastFrame = performance.now()
      frame = requestAnimationFrame(update)
    }
    update(performance.now())
    window.addEventListener('scroll', schedule, { capture: true, passive: true })
    window.addEventListener('resize', schedule)
    motion.addEventListener('change', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule, { capture: true })
      window.removeEventListener('resize', schedule)
      motion.removeEventListener('change', schedule)
    }
  }, [])

  return (
    <div
      ref={wrapRef}
      className="guess-scroll relative w-full"
      style={{ '--u': `calc(100cqw / ${WIDTH})`, '--guess-pin': u(PIN) }}
    >
      <section
        ref={sectionRef}
        id="guess"
        aria-labelledby="guess-heading"
        className="guess-stage sticky top-0 isolate w-full overflow-hidden"
        style={{ '--guess-photo': `url("${photo}")` }}
      >
        <div
          ref={sceneRef}
          className="absolute top-0 left-0 origin-top-left overflow-hidden will-change-transform"
          style={{ width: u(WIDTH), height: u(HEIGHT) }}
        >
          <img
            src={photo}
            alt="Four poses of Jenesia Red, from reclining on the floor to reading in a chair"
            width={4175}
            height={2349}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full select-none"
          />
          <GlossyRope
            id="guess-rope"
            points={ROPE}
            occlusion={OCCLUSIONS}
            anchor={HANDS}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="guess-rope pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          />

          {CHIPS.map(({ label, at: [x, y] }, i) => (
            <span
              key={label}
              ref={(el) => (chipRefs.current[i] = el)}
              className="guess-chip font-poppins absolute inline-flex items-center bg-white font-semibold whitespace-nowrap"
              style={{ left: u(x), top: u(y) }}
            >
              <span aria-hidden="true" className="guess-chip-square shrink-0" />
              {label}
            </span>
          ))}
        </div>

        <div className="guess-copy guess-intro font-poppins absolute">
          <h2 id="guess-heading" className="font-smooth leading-none">Let me Guess...</h2>
          <p>You&rsquo;re juggling content, design, tech, funnels, and ads. The more you learn, the messier it gets.</p>
          <p>Deep down, you know your course could <em>change lives...</em></p>
          <p className="guess-intro-gap">
            That gap between &ldquo;this will work&rdquo; and &ldquo;I&rsquo;m making sales&rdquo;?
            <br />
            That&rsquo;s where most creators quit.
          </p>
        </div>

        <div className="guess-copy guess-outro font-poppins absolute">
          <p className="guess-outro-script font-bestie leading-none">But not you, You&rsquo;re still here</p>
          <p>That right there? That&rsquo;s what separates coaches who dabble from creators who scale.</p>
        </div>
      </section>
    </div>
  )
}
