import { useEffect, useRef, useState } from 'react'
import { setScrollFade } from '../audio/heroMusic'
import portraitBig from '../assets/picsection3.webp'
import portraitKnowMe from '../assets/picsection3.5.webp'
import yoga from '../assets/cards section 3.5/pic1.webp'
import biggestWhy from '../assets/cards section 3.5/pic2.webp'
import pets from '../assets/cards section 3.5/pic3.webp'
import travel from '../assets/cards section 3.5/pic4.webp'
import phoneVideo from '../assets/cards section 3.5/Intro4.webm'
import portraitCard from '../assets/picsection4.webp'
import { PANEL } from './panel'
import RedString from './RedString'
import { SPLIT, STRING, STRING_BOTTOM, STRING_TOP, stringTip } from './fateString'

/*
 * "Know me Personally..." → "Let's be honest..."
 *
 * The Funnels Creatives layout gives way to her smiling portrait and personal
 * cards. The section stays pinned as the cards clear and the
 * panel (turning white) shrinks with the portrait into the photo card of the
 * "Let's be honest..." layout (her
 * head rising above the card as it gets smaller), then the photo hands over
 *  to the card photo and the heading and quotes blur in. The shrink follows
 * the scroll; the hand-over and the blur-ins are triggered by it and play at
 * their own pace (reversing when you scroll back). A red string of fate grows down the right
 * side as you scroll and shrinks back as you scroll up.
 *
 * Everything is on a 1920 × 1500 artboard (Canva pixels; `--u` = one pixel).
 */
const u = (n) => `calc(${n} * var(--u))`

const HEIGHT = 1500 // the "Let's be honest..." layout
const FLIP = 1050 // scroll distance (Canva px) of the intro → "Know me Personally..." change
// …then the "Know me Personally..." layout stays pinned this long (Canva px)
// before the shrink starts, so there's time to take it in.
const KNOW_HOLD = 0
const SHRINK = 1000 // scroll distance (Canva px) over which the portrait shrinks
// …then the finished layout stays pinned a little longer, so the heading has
// time to blur in even when you scroll fast.
const HOLD = 320
const PIN = FLIP + KNOW_HOLD + SHRINK + HOLD

// White panel: full-width panel of the big-portrait section → photo card.
const PANEL_FROM = { left: PANEL.left, top: -40, right: 1920 - PANEL.right, bottom: 1052, rTop: 0, rBottom: PANEL.radius }
const PANEL_TO = { left: 701, top: 219, right: 1219, bottom: 741, rTop: 18, rBottom: 18 }

// Register the visible heads so the portrait changes don't jump across the panel.
const BIG = { left: 47, top: -31, width: 1712, hem: 1076.5 }
const BIG_ANCHOR = { x: 973, y: 84 }
const BIG_TO = { x: 978, y: 121 } // where her head ends up
const CARD = { left: PANEL_TO.left - 1, top: 13, width: PANEL_TO.right - PANEL_TO.left + 2 }
// The box (panel + photos) is clipped from here down, so heads can rise above.
const CLIP_TOP = -400
// Shrink progress at which the big portrait (by then in place) hands over to
// the card photo, and the copy around the photo blurs in.
const SWAP_AT = 0.9

// ── Intro layout (light-grey panel): Funnels Creatives ───────────────────────
const PANEL_GREY = 240 // #f0f0f0 while the layout shows, fading to white
// The music fades out as this section arrives: still full while the section's
// top is this far down the screen (0 = top, 1 = bottom), paused at the second.
const MUSIC_FADE_FROM = 0.31
const MUSIC_FADE_TO = 0.09
const INTRO_EXIT_START = 0.31
const POSE_AT = 0.61
const HOLD_END = 0.4
const ZOOM_FROM = 0.88
const SHOW_PHONE = false
// The personal cards clear as the portrait transitions into the photo card.
const KNOW_EXIT = 0.04
// Clicking a card zooms the page into it (its white face ends up this much of
// the screen's height, and the portrait behind grows this much less, for
// depth), then the card flips over to its story.
const ZOOM_CARD_HEIGHT = 0.68
// The white face inside each card picture, in the picture's own pixels (every
// card has the same size; `face` below is its top-left corner).
const FACE = { w: 842, h: 948 }
const ZOOM_MAX = 4
const PORTRAIT_DEPTH = 0.82

// The two cards are drawn flat (W × H — wide enough that the tilt
// foreshortens them like a real plane, not a stretched one) and then pinned
// to four corners (top-left, top-right, bottom-right, bottom-left; Canva px,
// measured from the design) with a perspective transform, so they tilt like it does.
const CARD_LEFT = {
  w: 1000,
  h: 476,
  quad: [[129, 145], [730, 183], [730, 524], [129, 565]],
}
const CARD_RIGHT = {
  w: 780,
  h: 278,
  quad: [[1349.7, 516], [1863.9, 502], [1863.9, 765], [1349.7, 731]],
}

// "Funnels Creatives" is drawn flat in this box (Canva px), then pinned to a
// quad that recedes to the right like the left card — near (left) edge tall,
// far (right) edge short — so the lettering visibly leans into the scene.
const LETTER = {
  x: 300,
  y: 520,
  w: 340,
  h: 480,
  quad: [[300, 485], [652, 585], [652, 915], [300, 1025]],
}

const BUTTON = { top: 920, w: 391, h: 73, cx: 965.5 }

// Both layouts are 1920 × 1080 Canva slides. On screens shorter than that, the
// whole slide (portrait included) scales down to fit, centred, so nothing is
// cut off. Both poses are drawn at the same scale with her eyes on the same
// spot, so only her expression changes between them.
const SLIDE_HEIGHT = 1080
const HAIRLINE = 141 // where her hairline sits on the slide
const PORTRAIT_SCALE = 0.987

// Maps the flat rectangle (0,0)–(w,h) onto four points as a CSS matrix3d
// (use with transform-origin 0 0). Everything in px.
function quadMatrix(w, h, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3
  const den = dx1 * dy2 - dx2 * dy1
  const g = (dx3 * dy2 - dx2 * dy3) / den
  const hh = (dx1 * dy3 - dx3 * dy1) / den
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3
  const d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${hh / h},0,0,1,0,${x0},${y0},0,1)`
}

// Hover tilt (like the hero's watermark): the cards and lettering lean toward
// the cursor, each about its own centre. Degrees at the screen edge.
const TILT = 7
const quadCentre = (quad) => [
  quad.reduce((sum, [x]) => sum + x, 0) / quad.length,
  quad.reduce((sum, [, y]) => sum + y, 0) / quad.length,
]
const tiltOrigin = (quad) => {
  const [x, y] = quadCentre(quad)
  return `${u(x)} ${u(y)}`
}
const TILT_CLASS = 'absolute inset-0 transition-transform duration-200 ease-out will-change-transform'

// Solid dark-grey card face.
const CARD_FACE = { backgroundColor: '#4d4d4d' }

// "Know me Personally..." layout.
// Placed so her eyes land exactly on the intro portrait's (both exports have
// the same pixel scale; this one just has more transparent space around her).
const KNOW_ME = { left: -528, top: -39, width: 5859 / 2, hem: 1038.5 }
// Sizes and overlaps follow the Canva mockup, measured from her face. `turn`
// and `spin` set each card's perspective, `slide` how far it comes out on hover.
const MOTHERHOOD_STORY = "One of my biggest roles and greatest blessings is being a mom to my amazing son, JM, who is autistic. He inspires me to keep growing, work harder, and build a future filled with more opportunities for us. He's a big part of why I show up, keep pushing, and give my best every day."

const PERSONAL_CARDS = [
  {
    image: yoga, face: [54, 113], title: 'Yoga', detailTitle: 'Yoga Is My Happy Place',
    description: 'A little movement, a little me-time.',
    story: MOTHERHOOD_STORY,
    icon: 'M12 2a2.6 2.6 0 1 0 0 5.2A2.6 2.6 0 0 0 12 2ZM9 9h6l2.5 5 3 2-1.5 2-4-2.5-1.5-3v4l3.5 2a1.5 1.5 0 0 1-.7 2.8h-3.4l2-1.5h-5.8l2 1.5H7.7a1.5 1.5 0 0 1-.7-2.8l3.5-2v-4l-1.5 3-4 2.5-1.5-2 3-2L9 9Z',
    x: 249, y: 770, width: 250, slide: -55, turn: 24, spin: -3,
  },
  {
    image: biggestWhy, face: [97, 173], title: 'My Biggest Why',
    description: 'Mom first, dreamer always.',
    story: MOTHERHOOD_STORY,
    icon: 'M12 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 9c-4.2 0-7 3.6-7 7.1C5 21 8.1 22 12 22s7-1 7-3.9c0-3.5-2.8-7.1-7-7.1Zm0 4c1.9-2 5 .3 2.8 2.7L12 20l-2.8-2.3C7 15.3 10.1 13 12 15Z',
    x: 345, y: 375, width: 243, slide: -65, turn: 16, spin: -3,
  },
  {
    image: travel, face: [398, 231], title: 'City of Love',
    description: 'A local with a love for good food.',
    story: "I'm from Iloilo City, the City of Love! But did you know it's also recognized as a UNESCO Creative City of Gastronomy? From La Paz Batchoy to Pancit Molo, this city has a food culture worth celebrating. If you're a foodie or planning to visit, I already have a few local favorites to share!",
    icon: 'M22 4.5c-.6-.9-2-.9-3-.5l-3.6 1.7-7.1-3.1-2.1 1 5.3 4-5.2 2.5-3.7-1.3L1 9.6l4 4.2 1.2.3 7-2.7-.8 7.8 2.2-1 2.9-8.5 3.3-1.8c1.5-.8 1.8-2.4 1.2-3.4Z',
    x: 1260, y: 326, width: 350, slide: 55, turn: -20, spin: -6,
  },
  {
    image: pets, face: [0, 210], title: 'Lexy & Katana',
    description: 'My furry little sidekicks.',
    story: "Meet Lexy, my half-Persian, half-British Shorthair kitty, and Katana, my adorable Shih Tzu! They're my little bundles of joy, professional attention-seekers, and sometimes the biggest distractions during work hours. Fellow fur parents, you get it!",
    icon: 'M12 11c-2.9 0-3 2.7-5.1 4.3-2.6 2-.8 5.2 1.6 5.2 1.4 0 2.1-.8 3.5-.8s2.1.8 3.5.8c2.4 0 4.2-3.2 1.6-5.2C15 13.7 14.9 11 12 11ZM3 7c1.2-.6 2.7.3 3.4 1.8.8 1.6.5 3.2-.7 3.8s-2.7-.2-3.5-1.8C1.5 9.2 1.8 7.6 3 7Zm5.7-4c1.3-.2 2.5 1.1 2.8 2.9.3 1.8-.4 3.4-1.7 3.6C8.5 9.7 7.2 8.4 7 6.6 6.7 4.8 7.4 3.2 8.7 3Zm6.6 0c1.3.2 2 1.8 1.7 3.6-.2 1.8-1.5 3.1-2.8 2.9-1.3-.2-2-1.8-1.7-3.6.3-1.8 1.5-3.1 2.8-2.9ZM21 7c1.2.6 1.5 2.2.8 3.8-.8 1.6-2.3 2.4-3.5 1.8s-1.5-2.2-.7-3.8C18.3 7.3 19.8 6.4 21 7Z',
    x: 1430, y: 756, width: 264, slide: 65, turn: -24, spin: -4,
  },
]

// Copy: sits in place blurred, and sharpens once you get to it and it's all
// on screen (blurring again when you scroll back past that point or the
// screen edge cuts it off). The
// copy around the photo shows up (blurred) late in the shrink, so it never
// sits over the big portrait, and sharpens with the hand-over (staggered,
// ms); the rest sharpens as it scrolls up into view.
const COPY = [
  { withSwap: true, delay: 150 }, // heading
  // First quote: hidden until then, then the original fade-up blur-in (it
  // sits over the photo, where a blurred preview looks odd).
  { withSwap: true, delay: 300, rise: true }, // first quote
  { withSwap: true, delay: 450 }, // second quote
  {}, // closing quote
  { delay: 250 }, // sign-off
]
// Shrink progress from which the copy around the photo shows, blurred.
const NEAR_AT = 0.7
// Copy below the photo sharpens once its middle is above this point of the
// screen (0 = top, 1 = bottom).
const ENTER_AT = 0.8

// The quotes and sign-off are set a little smaller than in Canva; each stays
// centred where it was.
const COPY_SCALE = 0.9
const s9 = (n) => u(n * COPY_SCALE)
// Top that keeps a block of `lines` lines (at Canva size) centred in place.
const keepCentre = (top, lineHeight, lines) => u(top + (lineHeight * lines * (1 - COPY_SCALE)) / 2)

// Shared look of the quotes (centred, tight Poppins Regular; the tracking
// keeps each line the width it had in Canva).
const QUOTE = 'blur-reveal font-poppins absolute text-center font-normal whitespace-nowrap'
const QUOTE_TRACKING = '-0.03em'

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const lerp = (a, b, t) => a + (b - a) * t
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const easeOut = (t) => 1 - (1 - t) ** 2.2

// Plays the phone video with its sound. A browser that refuses sound before the
// visitor has clicked anything gets it silent until they do.
function playPhone(video) {
  video.muted = false
  return video.play().catch((error) => {
    if (error.name !== 'NotAllowedError') throw error
    video.muted = true
    window.addEventListener('pointerdown', () => { video.muted = false }, { once: true })
    return video.play()
  })
}

// One word of "Funnels Creatives", on the flat plane pinned to LETTER.quad.
// Drawn at 200px, then scaled so the glyph bounds land exactly on the design's
// boxes (Funnels: 315–618 × 533–768; Creatives: 340–561 × 782–987).
const WORDS = {
  Funnels: 'translate(314.5 767.2) scale(0.2655 0.778)',
  Creatives: 'translate(341.1 974.3) scale(0.183 0.6347)',
}
function Lettering({ word, tiltRef, planeRef, blend }) {
  return (
    <div
      aria-hidden="true"
      ref={tiltRef}
      className={TILT_CLASS}
      style={{ mixBlendMode: blend, transformOrigin: tiltOrigin(LETTER.quad) }}
    >
      <div
        ref={planeRef}
        className="absolute top-0 left-0"
        style={{ width: u(LETTER.w), height: u(LETTER.h), transformOrigin: '0 0' }}
      >
        <svg
          viewBox={`${LETTER.x} ${LETTER.y} ${LETTER.w} ${LETTER.h}`}
          className="block h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id={`red-${word}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#d72638" />
              <stop offset="1" stopColor="#f0506a" />
            </linearGradient>
          </defs>
          <text transform={WORDS[word]} fill={`url(#red-${word})`} className="font-smooth" fontSize="200">
            {word}
          </text>
        </svg>
      </div>
    </div>
  )
}

export default function HonestSection() {
  const containerRef = useRef(null)
  const sectionRef = useRef(null)
  const panelRef = useRef(null)
  const boxRef = useRef(null)
  const cardRef = useRef(null)
  const bigRef = useRef(null)
  const stringRef = useRef(null)
  const copyRefs = useRef([])
  // Layers: the intro's (behind / in front of the portrait) and Know-me's.
  const backRef = useRef(null)
  const frontRef = useRef(null)
  const hireLayerRef = useRef(null)
  const knowBackRef = useRef(null)
  const phoneRef = useRef(null)
  const phonePausedByVisitor = useRef(false)
  // The card the page is zoomed into (its title), and its button.
  const [zoomed, setZoomed] = useState(null)
  const zoomedButton = useRef(null)
  const [phonePlaying, setPhonePlaying] = useState(false)
  const [phoneError, setPhoneError] = useState(false)

  const togglePhone = () => {
    const video = phoneRef.current
    if (!video.paused) {
      phonePausedByVisitor.current = true
      video.pause()
      return
    }

    phonePausedByVisitor.current = false
    setPhoneError(false)
    playPhone(video).catch((error) => {
      if (error.name !== 'AbortError') setPhoneError(true)
    })
  }
  const introPortraitRef = useRef(null)
  const knowImgRef = useRef(null)
  const leftCardRef = useRef(null)
  const rightCardRef = useRef(null)
  const letterRef = useRef(null)
  const creativesRef = useRef(null)
  const tiltRefs = useRef([])
  // The elements that enter with the personal cards.
  const knowPieces = useRef([])

  // Hover tilt: lean toward the cursor, anywhere in the section.
  const handleTilt = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    const transform = `perspective(${1400 * (rect.width / 1920)}px) rotateX(${(-y * TILT).toFixed(2)}deg) rotateY(${(x * TILT).toFixed(2)}deg)`
    for (const el of tiltRefs.current) if (el) el.style.transform = transform
    knowBackRef.current.style.setProperty('--tilt-x', `${(-y * TILT * 0.7).toFixed(2)}deg`)
    knowBackRef.current.style.setProperty('--tilt-y', `${(x * TILT * 0.7).toFixed(2)}deg`)
  }
  const handleTiltLeave = () => {
    for (const el of tiltRefs.current) if (el) el.style.transform = ''
    knowBackRef.current.style.removeProperty('--tilt-x')
    knowBackRef.current.style.removeProperty('--tilt-y')
  }

  // Push the camera into the clicked card. The card never leaves its place:
  // the whole section scales up around it, everything else blurs, and the
  // portrait grows less than the rest, like something farther away.
  useEffect(() => {
    if (!zoomed) return
    const container = containerRef.current
    const section = sectionRef.current
    const layer = knowBackRef.current
    const portrait = knowImgRef.current
    const button = zoomedButton.current
    const story = layer.querySelector(`[data-story="${CSS.escape(zoomed)}"]`)
    let scroller = container.parentElement
    while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement
    scroller ??= document.documentElement

    // Where the white face sits in the card, as fractions of the card.
    const flipper = button.firstElementChild
    const picture = flipper.firstElementChild
    const [faceX, faceY] = PERSONAL_CARDS.find((c) => c.title === zoomed).face
    const width = FACE.w / picture.naturalWidth
    const height = FACE.h / picture.naturalHeight
    const centreX = faceX / picture.naturalWidth + width / 2
    const centreY = faceY / picture.naturalHeight + height / 2
    const card = button.getBoundingClientRect()
    const view = scroller.getBoundingClientRect()
    const frame = section.getBoundingClientRect()
    const x = card.left + card.width * centreX
    const y = card.top + card.height * centreY
    const zoom = Math.min(
      ZOOM_MAX,
      (scroller.clientHeight * ZOOM_CARD_HEIGHT) / (card.height * height),
      (scroller.clientWidth * 0.8) / (card.width * width),
    )
    // The card's centre in the portrait's own coordinates, and its pivot.
    const box = portrait.getBoundingClientRect()
    const size = box.width / portrait.offsetWidth
    const [pivotX, pivotY] = getComputedStyle(portrait).transformOrigin.split(' ').map(parseFloat)

    clearTimeout(Number(container.dataset.unclip))
    container.style.overflow = 'clip' // no sideways scrolling while zoomed
    button.dataset.focus = ''
    section.dataset.zoomed = ''
    layer.style.zIndex = '5' // the card stays in front of her
    // The card turns over around the middle of its face, and the story on its
    // back is exactly that size.
    flipper.style.transformOrigin = `${centreX * 100}% ${centreY * 100}%`
    Object.assign(story.style, {
      left: `${button.offsetLeft + button.offsetWidth * centreX}px`,
      top: `${button.offsetTop + button.offsetHeight * centreY}px`,
      scale: String((button.offsetWidth * width) / story.offsetWidth),
    })
    story.dataset.shown = ''
    Object.assign(section.style, {
      transformOrigin: `${x - frame.left}px ${y - frame.top}px`,
      translate: `${view.left + scroller.clientWidth / 2 - x}px ${view.top + scroller.clientHeight / 2 - y}px`,
      scale: String(zoom),
    })
    Object.assign(portrait.style, {
      translate: `${((x - box.left) / size - pivotX) * size * (1 - PORTRAIT_DEPTH)}px ${((y - box.top) / size - pivotY) * size * (1 - PORTRAIT_DEPTH)}px`,
      scale: String(PORTRAIT_DEPTH),
    })

    // Any click, Escape, scrolling or resizing zooms back out.
    const close = () => setZoomed(null)
    const onClick = (event) => {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
    const onKey = (event) => event.key === 'Escape' && close()
    document.addEventListener('click', onClick, true)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, { capture: true, passive: true })
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, { capture: true })
      window.removeEventListener('resize', close)
      delete button.dataset.focus
      delete story.dataset.shown
      delete section.dataset.zoomed
      Object.assign(section.style, { translate: '', scale: '' })
      Object.assign(portrait.style, { translate: '', scale: '' })
      // Once it has zoomed back out.
      container.dataset.unclip = String(setTimeout(() => {
        container.style.overflow = ''
        layer.style.zIndex = ''
      }, 700))
    }
  }, [zoomed])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let frame = 0
    let phoneInView = false
    // Set/clear a data attribute only when it changes.
    const toggle = (el, key, on) => {
      if (!el || (key in el.dataset) === on) return
      if (on) el.dataset[key] = ''
      else delete el.dataset[key]
    }
    // The page panel that scrolls (the window, if none).
    let scroller = container.parentElement
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) {
      scroller = scroller.parentElement
    }
    scroller ??= document.scrollingElement
    const update = () => {
      frame = 0
      const rect = container.getBoundingClientRect()
      const unit = rect.width / 1920 // px per Canva px
      const pinPx = PIN * unit

      // Scroll progress, in Canva px since the section reached the top:
      // first the intro stretch (q: 0 → 1), then the shrink (p: 0 → 1).
      const scrolled = -rect.top / unit
      const q = clamp01(scrolled / FLIP)
      // Once it's time for the card photo, snap straight to the finished card:
      // resting just short of it left a white gap beside the chair.
      const shrunk = clamp01((scrolled - FLIP - KNOW_HOLD) / SHRINK)
      const p = shrunk >= SWAP_AT ? 1 : shrunk
      const e = easeInOut(p)
      const musicLevel = clamp01(
        (rect.top / scroller.clientHeight - MUSIC_FADE_TO) / (MUSIC_FADE_FROM - MUSIC_FADE_TO),
      )
      setScrollFade(musicLevel, musicLevel === 0)

      // Panel
      const L = lerp(PANEL_FROM.left, PANEL_TO.left, e)
      // The top edge comes down sooner, so her head rises above the panel
      // early in the shrink.
      const eTop = easeOut(p)
      const T = lerp(PANEL_FROM.top, PANEL_TO.top, eTop)
      const R = lerp(PANEL_FROM.right, PANEL_TO.right, e)
      const B = lerp(PANEL_FROM.bottom, PANEL_TO.bottom, e)
      const rTop = lerp(PANEL_FROM.rTop, PANEL_TO.rTop, eTop)
      const rBottom = lerp(PANEL_FROM.rBottom, PANEL_TO.rBottom, e)
      // The box: the white panel and both photos, clipped together to the
      // panel's sides and bottom (one clip edge, so no light seam can show
      // between the photo and the panel). Her head rises above the top.
      Object.assign(boxRef.current.style, {
        left: u(L),
        top: u(CLIP_TOP),
        width: u(R - L),
        height: u(B - CLIP_TOP),
        clipPath: `inset(0 round 0 0 ${u(rBottom)} ${u(rBottom)})`,
      })
      // Light grey while the layout shows, turning white as it shrinks
      // (and white at the very top, where the white panel above flows in).
      const grey = Math.round(lerp(PANEL_GREY, 255, e))
      Object.assign(panelRef.current.style, {
        top: u(T - CLIP_TOP),
        borderRadius: `${u(rTop)} ${u(rTop)} 0 0`,
        background: `linear-gradient(to bottom, #fff 0, rgb(${grey},${grey},${grey}) ${u(100)})`,
      })

      const knowPose = q >= POSE_AT
      const knowScene = knowPose && p < KNOW_EXIT
      const introEntered = rect.top < scroller.clientHeight * 0.78
      const introExit = clamp01((q - INTRO_EXIT_START) / (POSE_AT - INTRO_EXIT_START))
      const introScale = lerp(1, 1.5, easeOut(introExit))
      for (const layer of [backRef.current, frontRef.current, hireLayerRef.current]) {
        Object.assign(layer.style, {
          left: u(-L),
          top: u(-CLIP_TOP),
          opacity: introEntered ? '1' : '0',
          visibility: knowPose ? 'hidden' : 'visible',
        })
        layer.style.setProperty('--intro-exit-scale', String(introScale))
        toggle(layer, 'introEntered', introEntered)
      }
      Object.assign(knowBackRef.current.style, {
        left: u(-L),
        top: u(-CLIP_TOP),
        opacity: knowPose ? '1' : '0',
        visibility: knowPose ? 'visible' : 'hidden',
      })
      for (const el of knowPieces.current) toggle(el, 'off', !knowScene)
      hireLayerRef.current.inert = !introEntered || knowPose
      knowBackRef.current.inert = !knowScene
      if (SHOW_PHONE && knowScene !== phoneInView) {
        phoneInView = knowScene
        const video = phoneRef.current
        if (!phoneInView) {
          video.pause()
        } else if (!phonePausedByVisitor.current) {
          playPhone(video).catch((error) => {
            if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') setPhoneError(true)
          })
        }
      }
      // Fit the slide to the visible height: pinned at the top of the page
      // panel, only its first `viewH / unit` Canva px are visible.
      const viewH = scroller.clientHeight / unit
      const fit = Math.min(viewH, PANEL_FROM.bottom) / SLIDE_HEIGHT
      const introZoom = lerp(ZOOM_FROM, 1, easeOut(clamp01(q / HOLD_END)))
      for (const layer of [backRef.current, frontRef.current]) {
        Object.assign(layer.style, {
          transformOrigin: `${u(960)} 0`,
          transform: `scale(${fit}) translateY(${u(SLIDE_HEIGHT)}) scale(${introZoom}) translateY(${u(-SLIDE_HEIGHT)})`,
        })
      }
      for (const layer of [knowBackRef.current, hireLayerRef.current]) {
        Object.assign(layer.style, {
          transformOrigin: `${u(960)} 0`,
          transform: `scale(${fit})`,
        })
      }
      // The portraits sit on the same slide, measured from the visible artwork
      // (hairline to jacket hem) rather than the PNGs' transparent bounds.
      // A portrait's head x, shifted from where it sits on the artboard.
      const headShift = (BIG_ANCHOR.x - 960) * (fit - 1)
      // Pin each flat face (cards, lettering) onto its four corners (px at this size).
      for (const [ref, face] of [
        [leftCardRef, CARD_LEFT],
        [rightCardRef, CARD_RIGHT],
        [letterRef, LETTER],
        [creativesRef, LETTER],
      ]) {
        const quad = face.quad.map(([x, y]) => [x * unit, y * unit])
        ref.current.style.transform = quadMatrix(face.w * unit, face.h * unit, quad)
      }
      knowImgRef.current.hidden = !knowPose
      introPortraitRef.current.hidden = knowPose
      // (after the hand-over to the card photo, the big one is hidden)
      bigRef.current.style.opacity = p >= SWAP_AT ? '0' : '1'
      Object.assign(introPortraitRef.current.style, {
        left: u(BIG.left - L),
        top: u(BIG.top - CLIP_TOP),
        transformOrigin: `${u(BIG_ANCHOR.x - BIG.left)} ${u(BIG_ANCHOR.y - BIG.top)}`,
        transform: `translate(${u(headShift)}, ${u(HAIRLINE * fit - BIG_ANCHOR.y)}) scale(${PORTRAIT_SCALE * fit})`,
      })
      cardRef.current.style.left = u(CARD.left - L)
      const headY = lerp(HAIRLINE * fit, BIG_TO.y, e)
      // Her jacket hem rides the panel's bottom edge (or the screen's, while
      // the panel still reaches below it), so no white shows under her at any
      // point of the shrink. The 2px overlap hides the seam.
      const hemY = Math.min(B, SLIDE_HEIGHT * fit) + 2
      const s = (hemY - headY) / (KNOW_ME.hem - BIG_ANCHOR.y)
      const dx = lerp(headShift, BIG_TO.x - BIG_ANCHOR.x, e)
      const dy = headY - BIG_ANCHOR.y
      Object.assign(bigRef.current.style, {
        left: u(BIG.left - L),
        top: u(BIG.top - CLIP_TOP),
        transform: `translate(${u(dx)}, ${u(dy)}) scale(${s})`,
      })

      // Photo hand-over: an instant cut (see .photo-in / .photo-out).
      const swapped = p >= SWAP_AT
      toggle(sectionRef.current, 'swapped', swapped)

      // Copy
      const vh = window.innerHeight
      // How much further the page can scroll (copy at the very end of the
      // page must still be able to come in).
      const scrollLeft = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop
      COPY.forEach((cfg, i) => {
        const el = copyRefs.current[i]
        if (!el) return
        const box = el.getBoundingClientRect()
        const centerY = (box.top + box.bottom) / 2
        // Copy that can't scroll up past ENTER_AT (too near the end of the
        // page) sharpens just before the page bottoms out instead.
        const endY = centerY - scrollLeft // where it ends up at the bottom
        const reached = cfg.withSwap
          ? swapped
          : centerY < Math.max(vh * ENTER_AT, endY + 80 * unit)
        // Only sharp while it's all on screen: blurred while the screen edge
        // cuts it off, at the bottom or the top.
        const whole = box.top >= 0 && box.bottom <= vh
        toggle(el, 'shown', reached && whole)
        toggle(el, 'near', !cfg.rise && (!cfg.withSwap || p >= NEAR_AT))
      })

      // String: measured as if the section weren't pinned, so it only grows
      // as the page actually moves on.
      stringRef.current?.reveal(stringTip(rect.top + pinPx, unit))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    // Scrolling happens inside the page panel, so listen in the capture phase.
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const copyRef = (i) => (el) => {
    copyRefs.current[i] = el
    if (!el) return
    el.style.setProperty('--reveal-delay', `${COPY[i].delay ?? 0}ms`)
    if (COPY[i].rise) el.dataset.rise = ''
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ '--u': 'calc(100cqw / 1920)', height: u(PIN + HEIGHT) }}
    >
      <section
        ref={sectionRef}
        id="honest"
        className="honest-camera sticky top-0 w-full text-white"
        style={{ height: u(HEIGHT) }}
        onMouseMove={handleTilt}
        onMouseLeave={handleTiltLeave}
      >
        {/* Red string of fate (under the panel, so it appears as the panel
            shrinks) */}
        <RedString
          ref={stringRef}
          points={STRING}
          top={STRING_TOP}
          bottom={STRING_BOTTOM}
          clip={[STRING_TOP - 40, SPLIT]}
          style={{
            top: u(STRING_TOP),
            width: u(1920),
            height: u(STRING_BOTTOM - STRING_TOP),
          }}
        />

        {/* White panel that shrinks into the photo card, with the big
            portrait shrinking on it and the card photo it hands over to */}
        <div ref={boxRef} className="pointer-events-none absolute">
          <div ref={panelRef} className="absolute right-0 bottom-0 left-0 bg-white" />

          {/* Intro, behind her: two tilted cards and the lettering */}
          <div
            ref={backRef}
            className="pointer-events-none absolute"
            style={{ width: u(1920), height: u(HEIGHT), opacity: 0 }}
          >
            <div
              className="intro-scene-piece absolute inset-0"
              style={{ transformOrigin: tiltOrigin(CARD_LEFT.quad) }}
            >
              <div
                ref={(el) => (tiltRefs.current[0] = el)}
                className={TILT_CLASS}
                style={{ transformOrigin: tiltOrigin(CARD_LEFT.quad) }}
              >
              <article
                ref={leftCardRef}
                className="absolute top-0 left-0 text-white"
                style={{
                  width: u(CARD_LEFT.w),
                  height: u(CARD_LEFT.h),
                  transformOrigin: '0 0',
                  borderRadius: u(26),
                  ...CARD_FACE,
                }}
              >
                <p
                  className="absolute"
                  style={{
                    insetInline: u(72),
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: u(34),
                    lineHeight: u(46),
                    letterSpacing: '-0.03em',
                  }}
                >
                  Hey, I&rsquo;m Jenesia Red! Your creative partner in
                  making your next big launch a whole lot easier. I
                  work with coaches, course creators, and digital
                  entrepreneurs who have something valuable to
                  share but aren&rsquo;t always sure how to bring it all
                  together and get it out into the world.
                </p>
              </article>
              </div>
            </div>

            <div
              className="intro-scene-piece absolute inset-0"
              style={{ transformOrigin: tiltOrigin(CARD_RIGHT.quad) }}
            >
              <div
                ref={(el) => (tiltRefs.current[1] = el)}
                className={TILT_CLASS}
                style={{ transformOrigin: tiltOrigin(CARD_RIGHT.quad) }}
              >
              <article
                ref={rightCardRef}
                className="absolute top-0 left-0 text-white"
                style={{
                  width: u(CARD_RIGHT.w),
                  height: u(CARD_RIGHT.h),
                  transformOrigin: '0 0',
                  borderRadius: u(24),
                  ...CARD_FACE,
                }}
              >
                <p
                  className="absolute"
                  style={{
                    insetInline: u(65),
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: u(24),
                    lineHeight: u(30),
                    letterSpacing: '-0.03em',
                  }}
                >
                  If you&rsquo;re sitting on an offer but don&rsquo;t know where to start&hellip;
                  If the thought of putting everything together feels like a
                  project of its own&hellip;
                  If you just want someone who knows what they&rsquo;re doing to
                  take one big piece of the process off your plate&hellip;
                  You&rsquo;re in the right place. Let&rsquo;s turn that offer you&rsquo;ve been
                  working on into something you&rsquo;re ready to launch.
                </p>
              </article>
              </div>
            </div>

            <div
              className="intro-scene-piece absolute inset-0"
              style={{ transformOrigin: tiltOrigin(LETTER.quad) }}
            >
              <Lettering
                word="Funnels"
                tiltRef={(el) => (tiltRefs.current[2] = el)}
                planeRef={letterRef}
                blend="multiply"
              />
            </div>
          </div>

          <div
            ref={knowBackRef}
            inert
            className="pointer-events-none absolute"
            style={{ width: u(1920), height: u(HEIGHT), opacity: 0 }}
          >
              <div
                ref={(el) => (knowPieces.current[0] = el)}
                className="know-heading scene-enter"
                data-off=""
                style={{ '--delay': '0ms' }}
              >
                <h2 className="font-smooth">Know me Personally...</h2>
                <p>Click the Cards</p>
              </div>
              {PERSONAL_CARDS.map((card, i) => (
                <button
                  key={card.title}
                  ref={(el) => (knowPieces.current[i + 2] = el)}
                  type="button"
                  className="know-card scene-enter"
                  data-off=""
                  style={{
                    left: u(card.x),
                    top: u(card.y),
                    width: u(card.width),
                    '--card-slide': u(card.slide),
                    '--turn': `${card.turn}deg`,
                    '--spin': `${card.spin}deg`,
                    '--delay': `${145 + i * 75}ms`,
                  }}
                  aria-label={card.title}
                  aria-pressed={zoomed === card.title}
                  onClick={(event) => {
                    // Not mid-zoom: the card's position would be measured wrong.
                    if (sectionRef.current.getAnimations().some((a) => a.transitionProperty === 'scale')) return
                    zoomedButton.current = event.currentTarget
                    setZoomed(card.title)
                  }}
                >
                  <span className="know-card-face">
                    <img src={card.image} alt="" draggable="false" />
                  </span>
                </button>
              ))}
              {/* The back of each card: it flips to this once the page has zoomed in */}
              {PERSONAL_CARDS.map((card) => (
                <div key={card.title} className="know-story" data-story={card.title}>
                  <header>
                    <span className="know-story-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="currentColor"><path d={card.icon} /></svg>
                    </span>
                    <div>
                      <h3>{card.detailTitle ?? card.title}</h3>
                      <p>{card.description}</p>
                    </div>
                  </header>
                  <p className="know-story-text">{card.story}</p>
                </div>
              ))}
              {SHOW_PHONE && (
                <div
                  ref={(el) => (knowPieces.current[1] = el)}
                  className="know-phone scene-enter"
                  data-off=""
                  style={{ '--delay': '120ms' }}
                >
                  <video
                    ref={phoneRef}
                    src={phoneVideo}
                    preload="none"
                    loop
                    playsInline
                    onPlaying={() => setPhonePlaying(true)}
                    onPause={() => setPhonePlaying(false)}
                    onError={() => setPhoneError(true)}
                  />
                  <button
                    type="button"
                    className="know-phone-control"
                    aria-label={phonePlaying ? 'Pause phone video' : 'Play phone video'}
                    onClick={togglePhone}
                  >
                    <span aria-hidden="true">{phonePlaying ? '\u2161' : '\u25B6'}</span>
                  </button>
                  {phoneError && <span className="know-phone-error" role="status">Video unavailable</span>}
                </div>
              )}
          </div>

          {/* The portrait: the Funnels pose, which changes to the Know-me one */}
          <img
            ref={introPortraitRef}
            src={portraitBig}
            alt="Portrait of Jenesia Red"
            className="intro-portrait absolute max-w-none select-none"
            style={{ width: u(BIG.width) }}
          />
          <div
            ref={bigRef}
            className="photo-out absolute"
            style={{
              width: u(BIG.width),
              aspectRatio: '3424 / 2217',
              transformOrigin: `${u(BIG_ANCHOR.x - BIG.left)} ${u(BIG_ANCHOR.y - BIG.top)}`,
            }}
          >
            {/* The smiling, hand-on-chin portrait */}
            <img
              ref={knowImgRef}
              hidden
              src={portraitKnowMe}
              alt="Jenesia Red smiling, hand at her chin"
              className="know-portrait absolute max-w-none select-none"
              style={{ left: u(KNOW_ME.left), top: u(KNOW_ME.top), width: u(KNOW_ME.width), transformOrigin: `${u(BIG_ANCHOR.x - BIG.left - KNOW_ME.left)} ${u(BIG_ANCHOR.y - BIG.top - KNOW_ME.top)}` }}
            />
          </div>
          <img
            ref={cardRef}
            src={portraitCard}
            alt="Jenesia Red"
            className="photo-in absolute max-w-none select-none"
            style={{ top: u(CARD.top - CLIP_TOP), width: u(CARD.width) }}
          />

          {/* Blur the portrait under the hire button. */}
          <div
            ref={hireLayerRef}
            className="pointer-events-none absolute"
            style={{ width: u(1920), height: u(HEIGHT), opacity: 0 }}
          >
            <div aria-hidden="true" className="hire-backdrop-blur absolute inset-x-0" />
            <a
              href="#contact"
              className="cta-ring pointer-events-auto absolute inline-flex items-center justify-center bg-brand-red font-extrabold whitespace-nowrap text-white uppercase transition-[background-color] duration-200 hover:bg-brand-red-dark"
              style={{
                left: u(BUTTON.cx - BUTTON.w / 2),
                top: u(BUTTON.top),
                width: u(BUTTON.w),
                height: u(BUTTON.h),
                borderRadius: u(14),
                paddingTop: u(4.5),
                fontSize: u(27),
                letterSpacing: '-0.02em',
                boxShadow: `0 ${u(8)} ${u(30)} rgba(0,0,0,0.12)`,
              }}
            >
              HIRE ME. LET&apos;S TALK!
            </a>
          </div>

          {/* "Creatives" crosses her sleeve above the blur. */}
          <div
            ref={frontRef}
            className="pointer-events-none absolute"
            style={{ width: u(1920), height: u(HEIGHT), opacity: 0 }}
          >
            <div
              className="intro-scene-piece absolute inset-0"
              style={{ transformOrigin: tiltOrigin(LETTER.quad) }}
            >
              <Lettering
                word="Creatives"
                tiltRef={(el) => (tiltRefs.current[3] = el)}
                planeRef={creativesRef}
              />
            </div>
          </div>

        </div>


        <h2
          ref={copyRef(0)}
          className="blur-reveal font-bestie absolute left-0 text-center leading-none font-normal whitespace-nowrap"
          style={{
            top: u(64.4),
            width: u(1920),
            fontSize: u(51),
            letterSpacing: '-0.01em',
          }}
        >
          Let&rsquo;s be honest...
        </h2>

        <blockquote
          ref={copyRef(1)}
          className={QUOTE}
          style={{
            left: u(293.2),
            top: keepCentre(693.9, 33.6, 6),
            width: u(600),
            fontSize: s9(31.6),
            lineHeight: s9(33.6),
            letterSpacing: QUOTE_TRACKING,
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
          ref={copyRef(2)}
          className={QUOTE}
          style={{
            left: u(956),
            top: keepCentre(879.1, 25.5, 5),
            width: u(600),
            fontSize: s9(24.7),
            lineHeight: s9(25.5),
            letterSpacing: QUOTE_TRACKING,
          }}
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
          ref={copyRef(3)}
          className={QUOTE}
          style={{
            left: u(667),
            top: keepCentre(1148.7, 30.4, 5),
            width: u(600),
            fontSize: s9(28),
            lineHeight: s9(30.4),
            letterSpacing: QUOTE_TRACKING,
          }}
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

        {/* Sign-off (red, tilted as in Canva) */}
        <span
          ref={copyRef(4)}
          className="blur-reveal font-smooth absolute leading-none whitespace-nowrap text-brand-red"
          style={{
            left: u(1115),
            top: u(1318),
            fontSize: s9(76),
            transform: 'translate(-50%, -50%) rotate(-13deg)',
            padding: '0.25em 0.2em',
          }}
        >
          xoxo,jen
        </span>
      </section>
    </div>
  )
}
