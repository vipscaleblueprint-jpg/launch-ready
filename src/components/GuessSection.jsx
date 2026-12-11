import { useEffect, useRef } from 'react'
import GlossyRope from './GlossyRope'
import photo from '../assets/picsection6.png'

const WIDTH = 1920
const HEIGHT = 1080
const PIN = 1560
const START_ZOOM = 1.43

const u = (n) => `calc(${n} * var(--u))`
const clamp = (n, max = 1) => Math.min(max, Math.max(0, n))
const ease = (n) => {
  const t = clamp(n)
  return t * t * t * (10 + t * (6 * t - 15))
}
const mix = (a, b, t) => a + (b - a) * t

// Trace against the 1150 x 647 photo preview, then map to the shared scene.
const photoPoint = ([x, y]) => [(x / 1150) * WIDTH, (y / 647) * HEIGHT]
const THIRD_POSE = photoPoint([724, 274])
const FOURTH_POSE = photoPoint([1023, 135])

function framePose([x, y], zoom, viewHeight, screenX, screenY) {
  return {
    x: clamp(x * zoom - WIDTH * screenX, WIDTH * (zoom - 1)),
    y: clamp(y * zoom - viewHeight * screenY, Math.max(0, HEIGHT * zoom - viewHeight)),
    zoom,
  }
}

function composeShot(progress, viewHeight) {
  const openingY = clamp(HEIGHT * START_ZOOM - viewHeight - 28 * START_ZOOM, 402 * START_ZOOM)
  const third = framePose(THIRD_POSE, 1.55, viewHeight, 0.66, 0.38)
  const fourth = framePose(FOURTH_POSE, 1.72, viewHeight, 0.81, 0.24)
  const pan = ease((progress - 0.1) / 0.65)
  // A single curve carries the opening frame past the third pose and into the fourth.
  const x = mix(mix(0, third.x, pan), mix(third.x, fourth.x, pan), pan)
  const y = mix(mix(openingY, third.y, pan), mix(third.y, fourth.y, pan), pan)
  const zoom = mix(mix(START_ZOOM, third.zoom, pan), mix(third.zoom, fourth.zoom, pan), pan)

  // Use the spare space above the seated pose to keep the wide shot full bleed.
  const pullback = ease((progress - 0.82) / 0.18)
  const wideZoom = Math.min(1, viewHeight / (HEIGHT - 155))
  const wideY = HEIGHT * wideZoom - viewHeight
  return {
    x: mix(x, (WIDTH * wideZoom - WIDTH) / 2, pullback),
    y: mix(y, wideY < 0 ? wideY / 2 : wideY, pullback),
    zoom: mix(zoom, wideZoom, pullback),
  }
}

const ROPE = [
  [-28, 413], [82, 435], [167, 462], [225, 496], [290, 535],
  [348, 513], [377, 537], [425, 570], [488, 578], [545, 554],
  [568, 522], [540, 493], [523, 468], [588, 474], [653, 436],
  [705, 414], [775, 424], [836, 401], [894, 354], [914, 310],
  [894, 271], [923, 239], [978, 223], [1030, 234], [1100, 245], [1175, 215],
].map(photoPoint)

// Put the joined fingers back in front of the rope, including its shadow.
const HAND_OCCLUSION = [
  [323, 515], [331, 505], [344, 495], [355, 493], [367, 484],
  [373, 495], [364, 509], [358, 520], [360, 528], [352, 533],
  [346, 530], [339, 526], [331, 522],
].map(photoPoint).map((point) => point.join(',')).join(' ')

const CHIPS = [
  { label: 'this will work', at: [188, 439], stage: 0 },
  { label: 'roadblocks and challenges', at: [522, 360], stage: 0.3 },
  { label: 'I\u2019m making sales', at: [926, 116], stage: 0.68 },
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

      const { x, y, zoom } = composeShot(progress, viewHeight)
      scene.style.transform = `translate3d(${-x * unit}px, ${-y * unit}px, 0) scale(${zoom})`
      const ropeProgress = clamp((progress - 0.025) / 0.675)
      scene.style.setProperty('--guess-rope-dash', `${ropeProgress} 2`)
      scene.style.setProperty('--guess-rope-visibility', ropeProgress > 0.001 ? 'visible' : 'hidden')
      section.style.setProperty('--guess-intro', reduced ? 1 : 1 - ease((progress - 0.12) / 0.22))
      section.style.setProperty('--guess-outro', reduced ? 1 : ease((progress - 0.88) / 0.12))
      chipRefs.current.forEach((chip, i) => chip?.toggleAttribute('data-lit', progress >= CHIPS[i].stage))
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
            width={4839}
            height={2723}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full select-none"
          />
          <GlossyRope
            id="guess-rope"
            points={ROPE}
            occlusion={HAND_OCCLUSION}
            anchor={ROPE[5]}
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
        </div>

        <div className="guess-copy guess-outro font-poppins absolute">
          <p>That gap between &ldquo;this will work&rdquo; and &ldquo;I&rsquo;m making sales&rdquo;? That&rsquo;s where most creators quit.</p>
          <p className="guess-outro-script font-bestie leading-none">But not you, You&rsquo;re still here</p>
          <p>That right there? That&rsquo;s what separates coaches who dabble from creators who scale.</p>
        </div>
      </section>
    </div>
  )
}
