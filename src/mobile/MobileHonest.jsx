import { useEffect, useRef, useState } from 'react'
import portraitBig from '../assets/picsection3-full.webp'
import portraitKnowMe from '../assets/picsection3.5-full.webp'
import portraitCard from '../assets/picsection4-card.webp'
import yoga from '../assets/cards section 3.5/pic1.webp'
import biggestWhy from '../assets/cards section 3.5/pic2.webp'
import pets from '../assets/cards section 3.5/pic3.webp'
import travel from '../assets/cards section 3.5/pic4.webp'
import yogaBack from '../assets/cards section 3.5/back-yoga.webp'
import whyBack from '../assets/cards section 3.5/back-inspiration-card.webp'
import cityBack from '../assets/cards section 3.5/back-city-of-love-card.webp'
import petsBack from '../assets/cards section 3.5/back-lexy-card.webp'
import useHistoryBack from '../hooks/useHistoryBack'
import useInView from '../hooks/useInView'
import { observeNear, watchScroll } from '../hooks/nearScreen'
import { m } from './units'
import { bookCall, HIRE_URL } from '../booking'
import { ALT } from '../seo/content'

/*
 * Phone version of "Funnels Creatives" → "Know me Personally..." → "Let's be
 * honest...". On desktop this is one long pinned scroll animation on a 1920
 * artboard; here it is three stacked scenes in the same order:
 *   1. the light panel with the two intro cards,
 *   2. the "click the cards" scene (tap a card for its story),
 *   3. the dark "Let's be honest..." scene with the photo card and quotes.
 * The copy matches HonestSection.jsx (keep the two in step when editing it).
 */

const RED = '#d72638'

const MOTHERHOOD_STORY =
  "One of my biggest roles and greatest blessings is being a mom to my amazing son, CJ, who is autistic. He inspires me to keep growing, work harder, and build a future filled with more opportunities for us. He's a big part of why I show up, keep pushing, and give my best every day."

const PERSONAL_CARDS = [
  {
    image: yoga,
    size: [984, 1065],
    face: [54, 113],
    title: 'Yoga', alt: ALT.cardYoga,
    detailTitle: 'Yoga Is My Happy Place',
    story: "I absolutely love yoga! It's one of my favorite ways to slow down, move my body, clear my mind, and reconnect with myself. Between work, motherhood, and everything in between, yoga is my little reminder to pause, breathe, and find my balance.",
    back: yogaBack,
    pos: { left: 10, topPct: '56%', width: 112, rotate: -11, front: false },
  },
  {
    image: biggestWhy,
    size: [945, 1124],
    face: [97, 173],
    title: 'Ausome Parent', alt: ALT.cardWhy,
    story: MOTHERHOOD_STORY,
    back: whyBack,
    pos: { left: 14, topPct: '27%', width: 106, rotate: -8, front: false },
  },
  {
    image: travel,
    size: [1415, 1184],
    face: [398, 231],
    title: 'City of Love', alt: ALT.cardCity,
    story:
      "I'm from Iloilo City, the City of Love! But did you know it's also recognized as a UNESCO Creative City of Gastronomy? From La Paz Batchoy to Pancit Molo, this city has a food culture worth celebrating. If you're a foodie or planning to visit, I already have a few local favorites to share!",
    back: cityBack,
    pos: { right: 8, topPct: '24%', width: 146, rotate: -5, front: true },
  },
  {
    image: pets,
    size: [974, 1163],
    face: [0, 210],
    title: 'Lexy & Katana', alt: ALT.cardPets,
    story:
      "Meet Lexy, my half-Persian, half-British Shorthair kitty, and Katana, my adorable Shih Tzu! They're my little bundles of joy, professional attention-seekers, and sometimes the biggest distractions during work hours. Fellow fur parents, you get it!",
    back: petsBack,
    pos: { right: 10, topPct: '57%', width: 110, rotate: 12, front: false },
  },
]

// Tapping a card does what clicking it does on desktop (see HonestSection): the
// view pushes into the card while the rest blurs and the portrait grows less,
// like something farther away; then the card turns over to its story.
// The white face inside each card picture, in the picture's own pixels (every
// card has the same size; `face` above is its top-left corner).
const FACE = { w: 842, h: 948 }
const ZOOM_CARD_HEIGHT = 0.68
const ZOOM_MAX = 4
const PORTRAIT_DEPTH = 0.82
// Where a face's middle is, as fractions of its card picture.
const faceCentre = (card, width, height) => [
  (card.face[0] + FACE.w / 2) / width,
  (card.face[1] + FACE.h / 2) / height,
]

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const lerp = (a, b, t) => a + (b - a) * t
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const easeOut = (t) => 1 - (1 - t) ** 2.2

const INTRO_CARDS = [
  'Hey, I’m Jenesia Red! Your creative partner in making your next big launch a whole lot easier. I work with coaches, course creators, and digital entrepreneurs who have something valuable to share but aren’t always sure how to bring it all together and get it out into the world.',
  'If you’re sitting on an offer but don’t know where to start… If the thought of putting everything together feels like a project of its own… If you just want someone who knows what they’re doing to take one big piece of the process off your plate… You’re in the right place. Let’s turn that offer you’ve been working on into something you’re ready to launch.',
]

// Sharpens (blur-in) once, when it scrolls into view. See `.blur-reveal`.
function Reveal({ as: Tag = 'div', rise = false, delay = 0, className = '', style, children }) {
  const [ref, inView] = useInView({ threshold: 0.35, once: true })
  return (
    <Tag
      ref={ref}
      className={`blur-reveal ${className}`}
      data-shown={inView || undefined}
      data-rise={rise || undefined}
      style={{ '--reveal-delay': `${delay}ms`, ...style }}
    >
      {children}
    </Tag>
  )
}

export default function MobileHonest() {
  return (
    <div className="mobile-root" style={{ '--u': 'var(--m)' }}>
      {/* Intro fills natural height with extra bottom clearance so HIRE ME stays above Know me Personally */}
      <section style={{ marginTop: '-2px' }}>
        <div
          className="intro-panel relative overflow-hidden"
          style={{ padding: `${m(54)} ${m(20)} ${m(76)}` }}
        >
          <IntroScene />
        </div>
      </section>
      <KnowAndHonest />
    </div>
  )
}

/* 1 ─ "Funnels Creatives" on the light panel */
function IntroScene() {
  return (
    <div>
      <Reveal rise className="relative" style={{ height: m(252) }}>
        <img loading="lazy" decoding="async"
          src={portraitBig}
          alt={ALT.thoughtful}
          className="pointer-events-none absolute max-w-none select-none"
          style={{
            width: m(430),
            left: m(98),
            top: m(-10),
            maskImage: 'linear-gradient(to bottom, #000 84%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, #000 84%, transparent 100%)',
          }}
        />
        {/* "Funnels Creatives": the red script leans in over her sleeve */}
        <div
          aria-hidden="true"
          className="font-smooth pointer-events-none absolute select-none"
          style={{
            // Generous padding: the gradient is clipped to the text, and only
            // paints inside this box, so the script's long swashes (the "C" of
            // "Creatives") would be cut off at a tight edge. Position is offset
            // by the extra padding so the words don't move.
            left: m(-4),
            top: m(58),
            padding: `${m(26)} ${m(30)}`,
            lineHeight: 0.98,
            rotate: '-10deg',
            backgroundImage: `linear-gradient(90deg, ${RED}, #f0506a)`,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            mixBlendMode: 'multiply',
          }}
        >
          <span className="block" style={{ fontSize: m(40) }}>Funnels</span>
          <span className="block" style={{ fontSize: m(30), marginLeft: m(22), marginTop: m(-2) }}>Creatives</span>
        </div>
        <h2 className="sr-only">Funnels Creatives</h2>
      </Reveal>

      <div className="relative z-10" style={{ marginTop: m(-14) }}>
        {INTRO_CARDS.map((text, i) => (
          <Reveal
            key={i}
            rise
            delay={i * 120}
            className="text-white"
            style={{
              marginTop: i ? m(12) : 0,
              marginLeft: i ? m(18) : 0,
              marginRight: i ? 0 : m(18),
              padding: `${m(16)} ${m(18)}`,
              borderRadius: m(16),
              backgroundColor: '#595959',
              fontSize: m(11.5),
              lineHeight: 1.44,
              letterSpacing: '-0.02em',
              rotate: i ? '1.3deg' : '-1.3deg',
              boxShadow: `0 ${m(10)} ${m(24)} rgb(0 0 0 / 20%)`,
            }}
          >
            <p>{text}</p>
          </Reveal>
        ))}
      </div>

      <div className="flex justify-center" style={{ marginTop: m(28) }}>
        <a
          href={HIRE_URL}
          target="_blank"
          rel="noreferrer"
          onClick={bookCall}
          className="cta-ring inline-flex items-center justify-center bg-brand-red font-extrabold whitespace-nowrap text-white uppercase"
          style={{
            '--u': m(1.15),
            height: m(40),
            paddingInline: m(22),
            borderRadius: m(11),
            gap: m(8),
            fontSize: m(12),
            letterSpacing: '-0.02em',
            boxShadow: `0 ${m(8)} ${m(24)} rgba(0,0,0,0.14)`,
          }}
        >
          HIRE ME. LET&apos;S TALK
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" style={{ width: m(16), height: m(16) }}>
            <path d="M3 12h16m-6-7 7 7-7 7" />
          </svg>
        </a>
      </div>
    </div>
  )
}

/* 2 & 3 ─ "Know me Personally..." morphing into "Let's be honest..." */
function KnowAndHonest() {
  // The card the view is zoomed into, and the last one it was (its story stays
  // rendered while it flips back).
  const [zoomed, setZoomed] = useState(null)
  const [last, setLast] = useState(null)
  useHistoryBack(zoomed !== null, () => setZoomed(null))
  const card = PERSONAL_CARDS.find((c) => c.title === last)
  // The card whose back picture has arrived: a card only turns over once its
  // back can be shown whole.
  const [loaded, setLoaded] = useState(null)
  const flipped = zoomed && zoomed === loaded ? zoomed : null
  const cameraRef = useRef(null)
  const zoomedButton = useRef(null)
  const scrollWait = useRef(0)
  const wrapRef = useRef(null)
  const stageRef = useRef(null)
  const glowRef = useRef(null)
  const boxRef = useRef(null)
  const panelRef = useRef(null)
  const portraitRef = useRef(null)
  const knowLayerRef = useRef(null)
  const honestHeadRef = useRef(null)
  const honestQuote1Ref = useRef(null)
  const honestQuote2Ref = useRef(null)
  const honestQuote3Ref = useRef(null)
  const honestSignRef = useRef(null)
  const cardPhotoRef = useRef(null)

  const scrollerOf = () => {
    let el = wrapRef.current.parentElement
    while (el && !/(auto|scroll)/.test(getComputedStyle(el).overflowY)) el = el.parentElement
    return el ?? document.documentElement
  }

  const openCard = (title, button) => {
    const stage = stageRef.current
    const scroller = scrollerOf()
    // Not mid-zoom: the card's position would be measured wrong.
    if (cameraRef.current.getAnimations().some((a) => a.transitionProperty === 'scale')) return
    zoomedButton.current = button
    const offset = () => stage.getBoundingClientRect().top - scroller.getBoundingClientRect().top
    const show = () => {
      setLast(title)
      setZoomed(title)
    }
    if (offset() <= 1) return show()
    // The scene isn't fully on screen yet: bring it there first.
    cancelAnimationFrame(scrollWait.current)
    scroller.scrollBy({ top: offset(), behavior: 'smooth' })
    const wait = (frames) => {
      if (offset() <= 1 || !frames) show()
      else scrollWait.current = requestAnimationFrame(() => wait(frames - 1))
    }
    wait(90)
  }
  useEffect(() => () => cancelAnimationFrame(scrollWait.current), [])

  useEffect(() => {
    if (!zoomed) return
    const camera = cameraRef.current
    const stage = stageRef.current
    const portrait = portraitRef.current
    const button = zoomedButton.current
    const scroller = scrollerOf()
    const picture = button.querySelector('img')
    const data = PERSONAL_CARDS.find((c) => c.title === zoomed)
    const [cx, cy] = faceCentre(data, picture.naturalWidth, picture.naturalHeight)
    // The wrapper, not the button: the button is tilted until it's zoomed.
    const box = button.closest('[data-card]').getBoundingClientRect()
    const view = scroller.getBoundingClientRect()
    const frame = stage.getBoundingClientRect()
    const x = box.left + box.width * cx
    const y = box.top + box.height * cy
    const zoom = Math.min(
      ZOOM_MAX,
      (scroller.clientHeight * ZOOM_CARD_HEIGHT) / (box.height * (FACE.h / picture.naturalHeight)),
      (scroller.clientWidth * 0.8) / (box.width * (FACE.w / picture.naturalWidth)),
    )
    const behind = portrait.getBoundingClientRect()

    clearTimeout(Number(stage.dataset.unclip))
    stage.style.overflow = 'clip' // the zoomed scene stays within the screen
    camera.dataset.zoomed = ''
    Object.assign(camera.style, {
      transformOrigin: `${x - frame.left}px ${y - frame.top}px`,
      translate: `${view.left + scroller.clientWidth / 2 - x}px ${view.top + scroller.clientHeight / 2 - y}px`,
      scale: String(zoom),
    })
    Object.assign(portrait.style, {
      transformOrigin: `${x - behind.left}px 100%`,
      scale: String(PORTRAIT_DEPTH),
    })

    // Any tap, Escape, scrolling or resizing zooms back out.
    const close = () => setZoomed(null)
    const onClick = (event) => {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
    const onKey = (event) => event.key === 'Escape' && close()
    // More than a few pixels: the tail of the scroll that brought the scene in
    // (see openCard) mustn't close it.
    const from = scroller.scrollTop
    const onScroll = () => Math.abs(scroller.scrollTop - from) > 8 && close()
    document.addEventListener('click', onClick, true)
    document.addEventListener('keydown', onKey)
    scroller.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('keydown', onKey)
      scroller.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', close)
      delete camera.dataset.zoomed
      Object.assign(camera.style, { translate: '', scale: '' })
      portrait.style.scale = ''
      // Once it has zoomed back out.
      stage.dataset.unclip = String(setTimeout(() => { stage.style.overflow = '' }, 700))
    }
  }, [zoomed])

  // Fetch the card backs before anyone can tap: they are only put on the page
  // on a tap, which on mobile data left the card half drawn for seconds.
  useEffect(() => {
    const stopWatching = observeNear(
      wrapRef.current,
      (near) => {
        if (!near) return
        stopWatching()
        PERSONAL_CARDS.forEach((c) => {
          new Image().src = c.back
        })
      },
      1.5,
    )
    return stopWatching
  }, [])

  // Drive the desktop-style panel shrink morph directly on DOM refs for 60fps scroll.
  // The original girl (portraitKnowMe) stays in the shrinking white box as its
  // sides/top draw in, then hands over cleanly to picsection4-card.webp at swap.
  useEffect(() => {
    const wrap = wrapRef.current
    const stage = stageRef.current
    if (!wrap || !stage) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0

    const apply = () => {
      frame = 0
      const rect = wrap.getBoundingClientRect()
      const stageRect = stage.getBoundingClientRect()
      const travel = rect.height - stageRect.height
      const p = reduced ? 1 : travel > 0 ? clamp01(-rect.top / travel) : 0
      const shrinkP = clamp01((p - 0.12) / 0.78)
      const e = easeInOut(shrinkP)
      const eTop = easeOut(shrinkP)
      const mPx = stageRect.width / 390
      // Fit the settled "Let's be honest..." composition cleanly within any phone height.
      const hu = Math.min(mPx, stageRect.height / 790)
      const swapped = shrinkP >= 0.92

      // Start panel with a rounded bottom edge well above the music player (~18% from bottom),
      // then shrink into the 1:1 white card positioned like desktop's HonestSection.
      const startBottom = Math.round(stageRect.height * 0.18)
      const cardSize = Math.round(202 * hu)
      const targetInsetX = Math.round((stageRect.width - cardSize) / 2)
      const targetTop = Math.round(142 * hu)
      const targetBottom = Math.round(stageRect.height - (targetTop + cardSize))

      const insetX = Math.round(targetInsetX * e)
      const panelTop = Math.round(targetTop * eTop)
      const boxBottom = Math.round(lerp(startBottom, targetBottom, e))
      const rTop = Math.round(18 * hu * eTop)
      const rBottom = Math.round(lerp(28, 18, e) * (1 - e) + 18 * hu * e)

      // Clip box keeps sides and bottom crisp while allowing her head to rise above panelRef.
      Object.assign(boxRef.current.style, {
        left: `${insetX}px`,
        right: `${insetX}px`,
        top: '0px',
        bottom: `${boxBottom}px`,
        borderRadius: `0 0 ${rBottom}px ${rBottom}px`,
      })

      Object.assign(panelRef.current.style, {
        top: `${panelTop}px`,
        borderRadius: `${rTop}px ${rTop}px ${rBottom}px ${rBottom}px`,
        visibility: swapped ? 'hidden' : 'visible',
        backgroundColor: `color-mix(in srgb, var(--intro-panel-bg), white ${e * 100}%)`,
        // Recess the center bottom behind her opaque suit so Skia subpixel AA never leaks a light hairline.
        clipPath: 'polygon(0 0, 100% 0, 100% 100%, 84% 100%, 84% calc(100% - 6px), 16% calc(100% - 6px), 16% 100%, 0 100%)',
      })

      // Anchor the original girl 8px past the bottom clip edge so zero light sliver shows under her.
      // Keep minimum width >= 1.98x stage width so short viewports still cover the recessed clip bounds.
      const initW = Math.max(stageRect.height * 0.92, stageRect.width * 1.98)
      const endW = cardSize * 2.25
      Object.assign(portraitRef.current.style, {
        width: `${Math.round(lerp(initW, endW, e))}px`,
        bottom: '-8px',
        opacity: swapped ? '0' : '1',
      })

      // Crisp 100% opaque hand-over to picsection4-card.webp (clipped 3px at bottom to trim shadow fringe).
      Object.assign(cardPhotoRef.current.style, {
        left: `${targetInsetX}px`,
        top: `${Math.round(targetTop - cardSize * (206 / 518))}px`,
        width: `${cardSize}px`,
        opacity: swapped ? '1' : '0',
        clipPath: `inset(0 0 3px 0 round 0 0 ${Math.round(18 * hu)}px ${Math.round(18 * hu)}px)`,
      })

      if (glowRef.current) glowRef.current.style.opacity = String(e)

      const knowOpacity = clamp01(1 - p / 0.38)
      Object.assign(knowLayerRef.current.style, {
        opacity: String(knowOpacity),
        transform: `translateY(${-16 * mPx * (1 - knowOpacity)}px)`,
        pointerEvents: p > 0.25 ? 'none' : 'auto',
      })

      // Staggered desktop-matched copy reveal: heading, Q1 (left), Q2 (right), Q3 (center), xoxo,jen.
      const headFade = clamp01((p - 0.68) / 0.22)
      const q1Fade = clamp01((p - 0.72) / 0.22)
      const q2Fade = clamp01((p - 0.78) / 0.2)
      const q3Fade = clamp01((p - 0.84) / 0.16)

      if (honestHeadRef.current) {
        honestHeadRef.current.style.top = `${Math.round(52 * hu)}px`
        honestHeadRef.current.style.fontSize = `${38 * hu}px`
        honestHeadRef.current.style.opacity = String(headFade)
        honestHeadRef.current.style.transform = `translateY(${10 * hu * (1 - headFade)}px)`
      }

      if (honestQuote1Ref.current) {
        Object.assign(honestQuote1Ref.current.style, {
          top: `${Math.round(targetTop + cardSize - 10 * hu)}px`,
          left: `${Math.round(14 * mPx)}px`,
          fontSize: `${11.2 * hu}px`,
          opacity: String(q1Fade),
          transform: `translateY(${12 * hu * (1 - q1Fade)}px)`,
        })
      }

      if (honestQuote2Ref.current) {
        Object.assign(honestQuote2Ref.current.style, {
          top: `${Math.round(targetTop + cardSize + 72 * hu)}px`,
          right: `${Math.round(14 * mPx)}px`,
          fontSize: `${11.2 * hu}px`,
          opacity: String(q2Fade),
          transform: `translateY(${12 * hu * (1 - q2Fade)}px)`,
        })
      }

      if (honestQuote3Ref.current) {
        Object.assign(honestQuote3Ref.current.style, {
          top: `${Math.round(targetTop + cardSize + 184 * hu)}px`,
          fontSize: `${12.2 * hu}px`,
          opacity: String(q3Fade),
          transform: `translateY(${12 * hu * (1 - q3Fade)}px)`,
        })
      }

      if (honestSignRef.current) {
        Object.assign(honestSignRef.current.style, {
          top: `${Math.round(targetTop + cardSize + 258 * hu)}px`,
          left: '60%',
          fontSize: `${40 * hu}px`,
          opacity: String(q3Fade),
          transform: `translate(-50%, 0) rotate(-13deg) translateY(${10 * hu * (1 - q3Fade)}px)`,
        })
      }
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(apply)
    }

    apply()
    // Only while it is on (or near) the screen
    const stopWatching = watchScroll(wrap, onScroll)
    return () => {
      cancelAnimationFrame(frame)
      stopWatching()
    }
  }, [])

  return (
    <div id="honest" style={{ marginTop: '-2px' }}>
      {/* Full-viewport sticky morph zone: Know me Personally -> Let's be honest (all desktop copy positions retained) */}
      <div ref={wrapRef} className="relative" style={{ height: `calc(100dvh + ${m(420)})` }}>
        <div ref={stageRef} className="m-honest-stage sticky top-0 h-dvh overflow-x-clip">
          <div ref={cameraRef} className="m-camera absolute inset-0">
            {/* Ambient plum/rose glow behind the shrinking panel */}
            <div
              ref={glowRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                opacity: 0,
                backgroundImage:
                  'radial-gradient(ellipse 90% 280px at 77% 28%, #88445b, transparent 100%), radial-gradient(ellipse 110% 280px at 23% 24%, #9b5051, transparent 100%)',
                maskImage: 'linear-gradient(to bottom, transparent 0%, #000 18%, #000 84%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 18%, #000 84%, transparent 100%)',
              }}
            />

            {/* "Let's be honest..." heading above the shrunk card */}
            <h2
              ref={honestHeadRef}
              className="font-bestie pointer-events-none absolute inset-x-0 z-20 text-center leading-none font-normal text-white"
              style={{ letterSpacing: '-0.01em', opacity: 0 }}
            >
              Let&rsquo;s be honest...
            </h2>

            {/* Shrinking box: panelRef turns white and shrinks while portraitKnowMe stays inside it */}
            <div
              ref={boxRef}
              className="m-know-box pointer-events-none absolute z-10 overflow-hidden"
              style={{ left: 0, right: 0, top: 0, bottom: 0 }}
            >
              <div ref={panelRef} className="intro-panel absolute inset-x-0 bottom-0 top-0" />
              <img loading="lazy" decoding="async"
                ref={portraitRef}
                src={portraitKnowMe}
                alt={ALT.wink}
                className="m-know-portrait absolute left-1/2 max-w-none -translate-x-1/2 select-none"
              />
            </div>

            {/* Crisp opaque card photo (white card + rising head baked in), shown at hand-over */}
            <img loading="lazy" decoding="async"
              ref={cardPhotoRef}
              src={portraitCard}
              alt={ALT.chair}
              className="pointer-events-none absolute z-10 max-w-none select-none"
              style={{ opacity: 0 }}
            />

            {/* Staggered quotes retaining desktop line breaks & positions */}
            <blockquote
              ref={honestQuote1Ref}
              className="font-poppins pointer-events-none absolute z-20 text-center whitespace-nowrap text-white"
              style={{
                lineHeight: 1.15,
                letterSpacing: '-0.03em',
                textShadow: '0 2px 10px rgba(0, 0, 0, 0.7), 0 1px 3px rgba(0, 0, 0, 0.85)',
                opacity: 0,
              }}
            >
              &ldquo;You have the idea. You&rsquo;ve put in
              <br />
              the work to create your offer. But
              <br />
              turning everything into
              <br />
              something you&rsquo;re actually ready
              <br />
              to launch? That&rsquo;s where things
              <br />
              get overwhelming.&rdquo;
            </blockquote>

            <blockquote
              ref={honestQuote2Ref}
              className="font-poppins pointer-events-none absolute z-20 text-center whitespace-nowrap text-white"
              style={{ lineHeight: 1.16, letterSpacing: '-0.03em', opacity: 0 }}
            >
              &ldquo;You have a million things to figure out,
              <br />
              decisions to make, and details to pull
              <br />
              together. And somewhere in between,
              <br />
              you&rsquo;re expected to write, design, and build
              <br />
              a sales page, too.&rdquo;
            </blockquote>

            <blockquote
              ref={honestQuote3Ref}
              className="font-poppins pointer-events-none absolute inset-x-0 z-20 text-center whitespace-nowrap text-white"
              style={{ lineHeight: 1.18, letterSpacing: '-0.03em', opacity: 0 }}
            >
              &ldquo;You don&rsquo;t have to do
              <br />
              it all yourself.
              <br />
              <br />
              That&rsquo;s what Launch Ready
              <br />
              and Me is here for.&rdquo;
            </blockquote>

            <span
              ref={honestSignRef}
              className="font-smooth pointer-events-none absolute z-20 leading-none whitespace-nowrap text-brand-red"
              style={{ opacity: 0 }}
            >
              xoxo,jen
            </span>

            {/* "Know me Personally..." heading + 4 cards layered around the original portrait */}
            <div
              ref={knowLayerRef}
              className="absolute inset-0 z-20 overflow-hidden"
            >
              <div aria-hidden="true" className="m-know-tint pointer-events-none absolute inset-0" />
              <Reveal
                rise
                className="m-know-heading relative z-30"
                style={{ marginTop: `clamp(${m(62)}, 8.2dvh, ${m(76)})`, paddingLeft: m(22) }}
              >
                <h2
                  className="font-bestie leading-none font-normal whitespace-nowrap"
                  style={{ color: '#b3182f', fontSize: m(32), rotate: '-3deg', transformOrigin: 'left center' }}
                >
                  Know me Personally...
                </h2>
                <p className="font-bold text-[#202020]" style={{ marginTop: m(6), marginLeft: m(34), fontSize: m(12), rotate: '-1deg' }}>
                  Tap the cards
                </p>
              </Reveal>

              {/* 4 personal cards positioned around her just like desktop */}
              {PERSONAL_CARDS.map((c, i) => {
                const { left, right, topPct, width, rotate, front } = c.pos
                return (
                  <div
                    key={c.title}
                    data-card
                    data-focus={zoomed === c.title || undefined}
                    data-flip={flipped === c.title || undefined}
                    className="absolute"
                    style={{
                      left: left != null ? m(left) : undefined,
                      right: right != null ? m(right) : undefined,
                      top: topPct,
                      width: m(width),
                      zIndex: zoomed === c.title ? 40 : front ? 30 : 15,
                    }}
                  >
                    <Reveal rise delay={i * 75}>
                      <button
                        type="button"
                        aria-label={`${c.title}: tap to read the story`}
                        aria-pressed={zoomed === c.title}
                        onClick={(e) => openCard(c.title, e.currentTarget)}
                        className="m-card block w-full cursor-pointer"
                        style={{ '--spin': `${rotate}deg` }}
                      >
                        <span
                          className="m-card-face block"
                          style={{ transformOrigin: faceCentre(c, ...c.size).map((v) => `${v * 100}%`).join(' ') }}
                        >
                          <img loading="lazy" decoding="async" src={c.image} alt={c.alt} draggable="false" className="block w-full select-none" />
                        </span>
                      </button>
                    </Reveal>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* The card's back: swings in over the zoomed card, centred like it */}
      {card && (
        <div
          key={card.title}
          className="m-story pointer-events-none fixed inset-0 z-[60] flex items-center justify-center"
          data-shown={flipped === card.title || undefined}
          aria-hidden={zoomed !== card.title}
        >
          <div className="relative" style={{ width: `min(92vw, ${m(360)})` }}>
            <img fetchPriority="high" decoding="async"
              src={card.back}
              onLoad={() => setLoaded(card.title)}
              onError={() => setLoaded(card.title)}
              alt={`${card.title}: ${card.story}`}
              className="block w-full"
              style={{ filter: 'drop-shadow(0 5px 9px #30101835)' }}
            />
            <p className="absolute inset-x-0 text-center text-[#222]" style={{ top: `calc(100% + ${m(18)})`, fontSize: m(10), letterSpacing: '0.2em' }}>
              tap anywhere to go back &gt;
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
