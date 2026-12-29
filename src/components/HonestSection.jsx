import { useEffect, useRef, useState } from 'react'
import { setScrollFade } from '../audio/heroMusic'
import useHistoryBack from '../hooks/useHistoryBack'
import useMagnet from '../hooks/useMagnet'
import portraitBig from '../assets/picsection3-full.webp'
import portraitKnowMe from '../assets/picsection3.5-full.webp'
import yoga from '../assets/cards section 3.5/pic1.webp'
import biggestWhy from '../assets/cards section 3.5/pic2.webp'
import pets from '../assets/cards section 3.5/pic3.webp'
import travel from '../assets/cards section 3.5/pic4.webp'
import yogaBack from '../assets/cards section 3.5/back-yoga.webp'
import whyBack from '../assets/cards section 3.5/back-inspiration-card.webp'
import cityBack from '../assets/cards section 3.5/back-city-of-love-card.webp'
import petsBack from '../assets/cards section 3.5/back-lexy-card.webp'
import phoneVideo from '../assets/cards section 3.5/Intro4.webm'
// The card photo with the white card baked in under her (from picsection4.webp),
// so the card's edges come from this one picture: a separate white panel under
// it showed as a light hairline round the bottom edge at some zoom levels.
import portraitCard from '../assets/picsection4-card.webp'
import { PANEL } from './panel'
import RedString from './RedString'
import { SPLIT, STRING, STRING_BOTTOM, STRING_TOP, stringTip } from './fateString'
import { PLATE_HEIGHT } from './plate'
import { bookCall, HIRE_URL } from '../booking'
import { ALT } from '../seo/content'
import { watchScroll } from '../hooks/nearScreen'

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
// The intro ("Funnels Creatives") stays pinned this long (Canva px) before it
// starts to change, so a scroll doesn't run straight on past it.
const INTRO_HOLD = 600
const FLIP = 1050 // scroll distance (Canva px) of the intro → "Know me Personally..." change
// …then the "Know me Personally..." layout stays pinned this long (Canva px)
// before the shrink starts, so there's time to take it in.
const KNOW_HOLD = 700
const SHRINK = 1000 // scroll distance (Canva px) over which the portrait shrinks
// …then the finished layout stays pinned a little longer, so the heading has
// time to blur in even when you scroll fast.
const HOLD = 320
const PIN = INTRO_HOLD + FLIP + KNOW_HOLD + SHRINK + HOLD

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
// the card photo, and the copy around the photo comes in.
const SWAP_AT = 0.9
// The shrink is over within this much of SHRINK, so a card that already looks
// finished doesn't linger with the big pose still in it.
const SHRINK_END = 0.7

// ── Intro layout (light-grey panel): Funnels Creatives ───────────────────────
// The music fades out as this section arrives: still full while the section's
// top is this far down the screen (0 = top, 1 = bottom), paused at the second.
const MUSIC_FADE_FROM = 0.31
const MUSIC_FADE_TO = 0.09
// The slide holds still for this much scroll before the cards start to leave.
const INTRO_EXIT_START = 0.12
const POSE_AT = 0.61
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
// A card whose back is a finished design (`back`: the picture and its width ÷
// height) turns over to that picture, this much taller than the card's face.
const BACK_SIZE = 1.12
const PORTRAIT_DEPTH = 0.82

// The two cards are drawn flat (w × h) and then pinned to four corners
// (top-left, top-right, bottom-right, bottom-left; Canva px) with a perspective
// transform, so they tilt like the design. Their shapes and lettering are
// measured from it: `left`/`top` place the text block on the flat card, and
// `stretch` widens the glyphs to the design's line widths. `lines` keeps its
// line breaks.
const CARD_LEFT = {
  w: 571,
  h: 318,
  quad: [[356, 196], [813, 248], [813, 464], [356, 506]],
  // Even padding all round, at the text's natural proportions, so it follows
  // the card's perspective instead of looking squeezed inside it. The right
  // padding is wider because her hair crosses the card's right edge.
  left: 50,
  font: 20,
  leading: 30.5,
  top: 67.5,
  stretch: 1,
  lines: [
    'Hey, I’m Jenesia Red! Your creative partner in',
    'making your next big launch a whole lot easier.',
    'I work with coaches, course creators, and',
    'digital entrepreneurs who have something',
    'valuable to share but aren’t always sure how to',
    'bring it all together and get it out into the world.',
  ],
}
const CARD_RIGHT = {
  w: 615,
  h: 295,
  quad: [[1130, 391], [1592, 350], [1592, 632], [1130, 583]],
  // Same even padding all round; clear of her hair, which crosses the left edge.
  left: 48,
  font: 20,
  leading: 28,
  top: 49.5,
  stretch: 1,
  lines: [
    'If you’re sitting on an offer but don’t know where to start…',
    'If the thought of putting everything together feels like a',
    'project of its own…',
    'If you just want someone who knows what they’re doing to',
    'take one big piece of the process off your plate…',
    'You’re in the right place. Let’s turn that offer you’ve been',
    'working on into something you’re ready to launch.',
  ],
}

// "Funnels Creatives" is drawn flat in this box (Canva px), then pinned to a
// quad that recedes to the right like the left card — near (left) edge tall,
// far (right) edge short — so the lettering visibly leans into the scene.
const LETTER = {
  x: 300,
  y: 520,
  w: 340,
  h: 480,
  quad: [[444, 484], [761, 551], [715, 814], [377, 873]],
}
// "Creatives" is the same flat plane, pinned to a quad of its own (it sits
// closer to her sleeve and leans a little less than "Funnels").
const CREATIVES = { ...LETTER, quad: [[384, 467], [706, 535], [780, 821], [493, 890]] }

const BUTTON = { top: 789, w: 360, h: 66, cx: 934 }

// Both layouts are 1920 × 1080 Canva slides. On screens shorter than that, the
// whole slide (portrait included) scales down to fit, centred, so nothing is
// cut off. Both poses are drawn at the same scale with her eyes on the same
// spot, so only her expression changes between them.
const SLIDE_HEIGHT = 1080
// The big portrait on the slide, for both poses: where BIG_ANCHOR (her hairline)
// lands, and its size relative to BIG. Measured from the design.
const POSE = { x: 951, y: 204, scale: 0.676 }
// The "Funnels Creatives" slide has her closer: bigger, higher and a touch to
// the left, so only a sliver of her legs shows. As the cards leave she eases
// back to POSE, where the Know-me portrait takes over.
// (`squeeze`: the Canva photo is a touch narrower than its natural proportions.)
const INTRO_POSE = { x: 942.5, y: 195.4, scale: 0.744, squeeze: 0.945 }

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
const CARD_FACE = { backgroundColor: '#595959' }

// "Know me Personally..." layout.
// Placed so her eyes land exactly on the intro portrait's (both exports have
// the same pixel scale; this one just has more transparent space around her).
// The "-full" file adds her seated legs below the jacket, from the Canva export.
const KNOW_ME = { left: -528, top: -39, width: 5859 / 2, hem: 1038.5 }
// Positions follow the Canva mockup, with each card's 3D angle nudged a few
// degrees from it, differently for each. `lean` tips the top of a card back (or forward,
// if negative), `turn` swings a side away, `spin` rotates it flat, and `depth`
// is its perspective distance (smaller = stronger). `front` puts it over her
// instead of behind; `slide` is how far it comes out on hover.
const MOTHERHOOD_STORY = "One of my biggest roles and greatest blessings is being a mom to my amazing son, CJ, who is autistic. He inspires me to keep growing, work harder, and build a future filled with more opportunities for us. He's a big part of why I show up, keep pushing, and give my best every day."

const PERSONAL_CARDS = [
  {
    image: yoga, face: [54, 113], title: 'Yoga', alt: ALT.cardYoga, detailTitle: 'Yoga Is My Happy Place',
    description: 'A little movement, a little me-time.',
    story: "I absolutely love yoga! It's one of my favorite ways to slow down, move my body, clear my mind, and reconnect with myself. Between work, motherhood, and everything in between, yoga is my little reminder to pause, breathe, and find my balance.",
    back: { src: yogaBack, ratio: 1400 / 1322 },
    icon: 'M12 2a2.6 2.6 0 1 0 0 5.2A2.6 2.6 0 0 0 12 2ZM9 9h6l2.5 5 3 2-1.5 2-4-2.5-1.5-3v4l3.5 2a1.5 1.5 0 0 1-.7 2.8h-3.4l2-1.5h-5.8l2 1.5H7.7a1.5 1.5 0 0 1-.7-2.8l3.5-2v-4l-1.5 3-4 2.5-1.5-2 3-2L9 9Z',
    x: 460, y: 797, width: 178, slide: -55, lean: 15, turn: 11, spin: -11, depth: 450,
  },
  {
    image: biggestWhy, face: [97, 173], title: 'Ausome Parent', alt: ALT.cardWhy,
    description: 'Mom first, dreamer always.',
    story: MOTHERHOOD_STORY,
    back: { src: whyBack, ratio: 1400 / 1313 },
    icon: 'M12 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 9c-4.2 0-7 3.6-7 7.1C5 21 8.1 22 12 22s7-1 7-3.9c0-3.5-2.8-7.1-7-7.1Zm0 4c1.9-2 5 .3 2.8 2.7L12 20l-2.8-2.3C7 15.3 10.1 13 12 15Z',
    x: 528, y: 475, width: 166, slide: -65, lean: 9, turn: -20, spin: -8, depth: 450,
  },
  {
    image: travel, face: [398, 231], title: 'City of Love', alt: ALT.cardCity,
    description: 'A local with a love for good food.',
    story: "I'm from Iloilo City, the City of Love! But did you know it's also recognized as a UNESCO Creative City of Gastronomy? From La Paz Batchoy to Pancit Molo, this city has a food culture worth celebrating. If you're a foodie or planning to visit, I already have a few local favorites to share!",
    back: { src: cityBack, ratio: 1400 / 1310 },
    icon: 'M22 4.5c-.6-.9-2-.9-3-.5l-3.6 1.7-7.1-3.1-2.1 1 5.3 4-5.2 2.5-3.7-1.3L1 9.6l4 4.2 1.2.3 7-2.7-.8 7.8 2.2-1 2.9-8.5 3.3-1.8c1.5-.8 1.8-2.4 1.2-3.4Z',
    x: 1196, y: 430, width: 254, slide: 55, lean: 12, turn: -14, spin: -5, depth: 940, front: true,
  },
  {
    image: pets, face: [0, 210], title: 'Lexy & Katana', alt: ALT.cardPets,
    description: 'My furry little sidekicks.',
    story: "Meet Lexy, my half-Persian, half-British Shorthair kitty, and Katana, my adorable Shih Tzu! They're my little bundles of joy, professional attention-seekers, and sometimes the biggest distractions during work hours. Fellow fur parents, you get it!",
    back: { src: petsBack, ratio: 1400 / 1302 },
    icon: 'M12 11c-2.9 0-3 2.7-5.1 4.3-2.6 2-.8 5.2 1.6 5.2 1.4 0 2.1-.8 3.5-.8s2.1.8 3.5.8c2.4 0 4.2-3.2 1.6-5.2C15 13.7 14.9 11 12 11ZM3 7c1.2-.6 2.7.3 3.4 1.8.8 1.6.5 3.2-.7 3.8s-2.7-.2-3.5-1.8C1.5 9.2 1.8 7.6 3 7Zm5.7-4c1.3-.2 2.5 1.1 2.8 2.9.3 1.8-.4 3.4-1.7 3.6C8.5 9.7 7.2 8.4 7 6.6 6.7 4.8 7.4 3.2 8.7 3Zm6.6 0c1.3.2 2 1.8 1.7 3.6-.2 1.8-1.5 3.1-2.8 2.9-1.3-.2-2-1.8-1.7-3.6.3-1.8 1.5-3.1 2.8-2.9ZM21 7c1.2.6 1.5 2.2.8 3.8-.8 1.6-2.3 2.4-3.5 1.8s-1.5-2.2-.7-3.8C18.3 7.3 19.8 6.4 21 7Z',
    x: 1380, y: 780, width: 172, slide: 65, lean: 6, turn: 17, spin: 12, depth: 450,
  },
]

// Copy: sits in place blurred, and sharpens once you get to it and it's all
// on screen (blurring again when you scroll back past that point or the
// screen edge cuts it off). The
// copy around the photo comes in with the card photo (staggered, ms), so it
// never sits over the big portrait or beside the big pose; the rest sharpens
// as it scrolls up into view.
const COPY = [
  { withSwap: true, delay: 150 }, // heading
  // First quote: hidden until then, then the original fade-up blur-in (it
  // sits over the photo, where a blurred preview looks odd).
  { withSwap: true, delay: 300, rise: true }, // first quote
  // The rest stay hidden (not even a blurred preview) until the first quote is
  // in, so nothing below it shows before it does.
  { afterFirst: true }, // second quote
  { afterFirst: true }, // closing quote
  { afterFirst: true, delay: 250 }, // sign-off
]
// How long the first quote takes to come in (its delay + fade, ms). The copy
// after it stays hidden until then, so it is all read in order.
const FIRST_QUOTE_IN = 850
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

// Moves a card's layer to another of the card layers, ahead of the next card in
// the list. moveBefore keeps its running transitions, hover and focus.
function moveCard(layer, parent) {
  const next = [...parent.children].find((el) => Number(el.dataset.order) > Number(layer.dataset.order)) ?? null
  if (parent.moveBefore) parent.moveBefore(layer, next)
  else parent.insertBefore(layer, next)
}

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
// Drawn at 200px, then scaled so the glyph bounds land exactly on boxes that
// match the design's footprint (Funnels: 308–575 × 528–761; Creatives:
// 322–482 × 779–960). The design's script is narrower, hence the squeeze.
const WORDS = {
  Funnels: 'translate(307.6 760.2) scale(0.2340 0.7714)',
  Creatives: 'translate(322.8 948.8) scale(0.1325 0.5604)',
}
function Lettering({ word, plane, tiltRef, planeRef, blend }) {
  return (
    <div
      aria-hidden="true"
      ref={tiltRef}
      className={TILT_CLASS}
      style={{ mixBlendMode: blend, transformOrigin: tiltOrigin(plane.quad) }}
    >
      <div
        ref={planeRef}
        className="absolute top-0 left-0"
        style={{ width: u(plane.w), height: u(plane.h), transformOrigin: '0 0' }}
      >
        <svg
          viewBox={`${plane.x} ${plane.y} ${plane.w} ${plane.h}`}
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

function CardText({ card }) {
  return (
    <p
      className="absolute whitespace-nowrap"
      style={{
        left: u(card.left),
        top: u(card.top),
        transform: `scaleX(${card.stretch})`,
        transformOrigin: '0 0',
        fontSize: u(card.font),
        lineHeight: u(card.leading),
        letterSpacing: '-0.03em',
      }}
    >
      {card.lines.map((line) => (
        <span key={line} className="block w-fit">{line}</span>
      ))}
    </p>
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
  const hireRef = useMagnet({ strength: 8 })
  const knowBackRef = useRef(null)
  const knowFrontRef = useRef(null)
  const phoneRef = useRef(null)
  const phonePausedByVisitor = useRef(false)
  // The card the page is zoomed into (its title), and its button.
  const [zoomed, setZoomed] = useState(null)
  const zoomedButton = useRef(null)
  useHistoryBack(zoomed !== null, () => setZoomed(null))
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
    for (const layer of [knowBackRef.current, knowFrontRef.current]) {
      layer.style.setProperty('--tilt-x', `${(-y * TILT * 0.7).toFixed(2)}deg`)
      layer.style.setProperty('--tilt-y', `${(x * TILT * 0.7).toFixed(2)}deg`)
    }
  }
  const handleTiltLeave = () => {
    for (const el of tiltRefs.current) if (el) el.style.transform = ''
    for (const layer of [knowBackRef.current, knowFrontRef.current]) {
      layer.style.removeProperty('--tilt-x')
      layer.style.removeProperty('--tilt-y')
    }
  }

  // Push the camera into the clicked card. The card never leaves its place:
  // the whole section scales up around it, everything else blurs, and the
  // portrait grows less than the rest, like something farther away.
  useEffect(() => {
    if (!zoomed) return
    const container = containerRef.current
    const section = sectionRef.current
    const portrait = knowImgRef.current
    const button = zoomedButton.current
    const layer = button.parentElement // this card's own (see personalCards)
    const story = layer.querySelector(`[data-story="${CSS.escape(zoomed)}"]`)
    let scroller = container.parentElement
    while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement
    scroller ??= document.documentElement

    // Where the white face sits in the card, as fractions of the card.
    const flipper = button.firstElementChild
    const picture = flipper.firstElementChild
    const { face: [faceX, faceY], front, back } = PERSONAL_CARDS.find((c) => c.title === zoomed)
    const home = front ? knowFrontRef.current : knowBackRef.current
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
    clearTimeout(Number(layer.dataset.drop))
    container.style.overflow = 'clip' // no sideways scrolling while zoomed
    button.dataset.focus = ''
    section.dataset.zoomed = ''
    // The card comes out in front of everything: it paints after her in the
    // page as well as by z-index.
    if (home !== knowFrontRef.current) moveCard(layer, knowFrontRef.current)
    layer.style.zIndex = '5'
    // The card turns over around the middle of its face, and the story on its
    // back is exactly that size.
    flipper.style.transformOrigin = `${centreX * 100}% ${centreY * 100}%`
    Object.assign(story.style, {
      left: `${button.offsetLeft + button.offsetWidth * centreX}px`,
      top: `${button.offsetTop + button.offsetHeight * centreY}px`,
      scale: String(
        back
          ? (button.offsetHeight * height * BACK_SIZE) / story.offsetHeight
          : (button.offsetWidth * width) / story.offsetWidth,
      ),
    })
    story.dataset.shown = ''
    Object.assign(section.style, {
      transformOrigin: `${x - frame.left}px ${y - frame.top}px`,
      translate: `${view.left + scroller.clientWidth / 2 - x}px ${view.top + scroller.clientHeight / 2 - y}px`,
      scale: String(zoom),
    })
    Object.assign(portrait.style, {
      translate: `${((x - box.left) / size - pivotX) * (1 - PORTRAIT_DEPTH)}px ${((y - box.top) / size - pivotY) * (1 - PORTRAIT_DEPTH)}px`,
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
      // The card goes back behind her while it's edge-on, halfway through
      // flipping back, so it never visibly jumps.
      layer.dataset.drop = String(setTimeout(() => {
        layer.style.zIndex = ''
        if (layer.parentElement !== home) moveCard(layer, home)
      }, 260))
      // Once it has zoomed back out.
      container.dataset.unclip = String(setTimeout(() => { container.style.overflow = '' }, 700))
    }
  }, [zoomed])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let frame = 0
    // When the first quote started coming in (null while it is not showing).
    let firstQuoteAt = null
    let quoteTimer = 0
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

      // Scroll progress, in Canva px since the section reached the top:
      // first the intro stretch (q: 0 → 1), then the shrink (p: 0 → 1).
      // (less the intro's hold, so everything below counts from its end)
      const scrolled = -rect.top / unit - INTRO_HOLD
      const q = clamp01(scrolled / FLIP)
      // Once it's time for the card photo, snap straight to the finished card:
      // resting just short of it left a white gap beside the chair.
      const shrunk = clamp01((scrolled - FLIP - KNOW_HOLD) / (SHRINK * SHRINK_END))
      const p = shrunk >= SWAP_AT ? 1 : shrunk
      const e = easeInOut(p)
      const musicLevel = clamp01(
        (rect.top / scroller.clientHeight - MUSIC_FADE_TO) / (MUSIC_FADE_FROM - MUSIC_FADE_TO),
      )
      setScrollFade(musicLevel, musicLevel === 0)

      // Fit the slide to the visible height: on taller 16:10 laptops (MacBook Air)
      // extend the starting panel bottom to the viewport floor so no dark strip peeks under it.
      const viewH = scroller.clientHeight / unit
      const panelFromBottom = Math.max(PANEL_FROM.bottom, viewH)
      const fit = Math.min(viewH, panelFromBottom) / SLIDE_HEIGHT

      // Panel
      const L = lerp(PANEL_FROM.left, PANEL_TO.left, e)
      // The top edge comes down sooner, so her head rises above the panel
      // early in the shrink.
      const eTop = easeOut(p)
      const T = lerp(PANEL_FROM.top, PANEL_TO.top, eTop)
      const R = lerp(PANEL_FROM.right, PANEL_TO.right, e)
      const B = lerp(panelFromBottom, PANEL_TO.bottom, e)
      const rTop = lerp(PANEL_FROM.rTop, PANEL_TO.rTop, eTop)
      const rStartBottom = viewH > PANEL_FROM.bottom ? 0 : PANEL_FROM.rBottom
      const rBottom = lerp(rStartBottom, PANEL_TO.rBottom, e)
      // The box: the white panel and both photos, clipped together to the
      // panel's sides and bottom (one clip edge, so no light seam can show
      // between the photo and the panel). Her head rises above the top.
      Object.assign(boxRef.current.style, {
        left: u(L),
        // Placed by its right edge (not by a width), like ProofSection's panel
        // above, so both snap to the same pixel: a width left the edge on a
        // half pixel, and a 1px blended column kinked the panel at the join.
        right: u(1920 - R),
        top: u(CLIP_TOP),
        height: u(B - CLIP_TOP),
        // overflow clip, not clip-path: it snaps to whole pixels like the panel above
        borderRadius: `0 0 ${u(rBottom)} ${u(rBottom)}`,
      })
      // Match the panel above, then fade to white as the panel shrinks.
      Object.assign(panelRef.current.style, {
        top: u(T - CLIP_TOP),
        borderRadius: `${u(rTop)} ${u(rTop)} 0 0`,
        // Once the card photo is in, it carries the white card itself.
        visibility: p >= SWAP_AT ? 'hidden' : '',
        backgroundColor: `color-mix(in srgb, var(--intro-panel-bg), white ${e * 100}%)`,
      })

      const knowPose = q >= POSE_AT
      const knowScene = knowPose && p < KNOW_EXIT
      const introEntered = rect.top < scroller.clientHeight * 0.78
      const introExit = clamp01((q - INTRO_EXIT_START) / (POSE_AT - INTRO_EXIT_START))
      for (const layer of [backRef.current, frontRef.current, hireLayerRef.current]) {
        Object.assign(layer.style, {
          left: u(-L),
          top: u(-CLIP_TOP),
          opacity: introEntered ? String(layer === hireLayerRef.current ? 1 : 1 - introExit) : '0',
          visibility: knowPose ? 'hidden' : 'visible',
        })
        toggle(layer, 'introEntered', introEntered)
      }
      for (const layer of [knowBackRef.current, knowFrontRef.current]) {
        Object.assign(layer.style, {
          left: u(-L),
          top: u(-CLIP_TOP),
          opacity: knowPose ? '1' : '0',
          visibility: knowPose ? 'visible' : 'hidden',
        })
        layer.inert = !knowScene
      }
      for (const el of knowPieces.current) toggle(el, 'off', !knowScene)
      hireLayerRef.current.inert = !introEntered || knowPose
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
      // (layers below reuse the `fit` computed above for `panelFromBottom`)
      for (const layer of [backRef.current, frontRef.current]) {
        layer.style.setProperty('--intro-exit-distance', u(960 * easeInOut(introExit)))
        Object.assign(layer.style, {
          transformOrigin: `${u(960)} 0`,
          transform: `scale(${fit})`,
        })
      }
      Object.assign(hireLayerRef.current.style, {
        transformOrigin: `${u(960)} 0`,
        transform: `scale(${fit})`,
      })
      // (the Know-me pieces each scale themselves: see .know-slide)
      for (const layer of [knowBackRef.current, knowFrontRef.current]) layer.style.setProperty('--fit', fit)
      // The portraits sit on the same slide: where her head is on it.
      const headX = 960 + (POSE.x - 960) * fit
      const headY = POSE.y * fit
      // The Funnels pose is closer; it eases back to POSE as the cards exit.
      const settle = easeInOut(introExit)
      const introX = 960 + (lerp(INTRO_POSE.x, POSE.x, settle) - 960) * fit
      const introY = lerp(INTRO_POSE.y, POSE.y, settle) * fit
      const introSize = lerp(INTRO_POSE.scale, POSE.scale, settle) * fit
      // Held for the whole intro pose (no gradual widening as you scroll). The
      // Know-me photo is at natural proportions, as in the mockup, so the cards
      // around her sit where the design puts them; the change happens at the
      // photo cut, where her expression changes anyway.
      const introSqueeze = INTRO_POSE.squeeze
      // Pin each flat face (cards, lettering) onto its four corners (px at this size).
      for (const [ref, face] of [
        [leftCardRef, CARD_LEFT],
        [rightCardRef, CARD_RIGHT],
        [letterRef, LETTER],
        [creativesRef, CREATIVES],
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
        transform: `translate(${u(introX - BIG_ANCHOR.x)}, ${u(introY - BIG_ANCHOR.y)}) scale(${introSize * introSqueeze}, ${introSize})`,
      })
      cardRef.current.style.left = u(CARD.left - L)
      // The big portrait eases in a straight line from its pose on the slide to
      // the card photo's size and spot, so it only ever gets smaller. At the
      // card her jacket hem meets the panel's bottom edge (2px over, to hide
      // the seam); until then her legs cover it.
      const cardSize = (PANEL_TO.bottom + 2 - BIG_TO.y) / (KNOW_ME.hem - BIG_ANCHOR.y)
      const size = lerp(POSE.scale * fit, cardSize, e)
      const x = lerp(headX, BIG_TO.x, e)
      const y = lerp(headY, BIG_TO.y, e)
      Object.assign(bigRef.current.style, {
        left: u(BIG.left - L),
        top: u(BIG.top - CLIP_TOP),
        transform: `translate(${u(x - BIG_ANCHOR.x)}, ${u(y - BIG_ANCHOR.y)}) scale(${size})`,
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
        if (cfg.rise) {
          // Scrolled off the top counts as in; waiting below (or cut off by
          // the bottom of a short screen) does not.
          if (!reached || (!whole && box.top >= 0)) {
            firstQuoteAt = null
            clearTimeout(quoteTimer)
          } else if (!whole) {
            firstQuoteAt = -Infinity
          } else if (firstQuoteAt === null) {
            firstQuoteAt = performance.now()
            // Look again once it is in, in case nothing scrolls until then.
            quoteTimer = setTimeout(onScroll, FIRST_QUOTE_IN + 20)
          }
        }
        const firstQuoteIn = firstQuoteAt !== null && performance.now() - firstQuoteAt >= FIRST_QUOTE_IN
        toggle(el, 'shown', reached && whole && (!cfg.afterFirst || firstQuoteIn))
        toggle(el, 'near', !cfg.rise && !cfg.withSwap)
        toggle(el, 'late', Boolean(cfg.afterFirst) && !firstQuoteIn)
      })

      // String: measured as if the section weren't pinned, so it only grows
      // as the page actually moves on.
      // Measured from the bottom of the scroll stretch (where the section ends
      // up once unpinned), the same point the next section measures its part
      // of the string from, so the two halves always meet.
      const platePinned = rect.bottom <= window.innerHeight - PLATE_HEIGHT * unit
      stringRef.current?.setVisible(!platePinned)
      stringRef.current?.reveal(stringTip(rect.bottom - HEIGHT * unit, unit))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    // Scrolling happens inside the page panel; only listen while the section is
    // on (or near) the screen.
    const stopWatching = watchScroll(container, onScroll)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(quoteTimer)
      stopWatching()
    }
  }, [])

  const copyRef = (i) => (el) => {
    copyRefs.current[i] = el
    if (!el) return
    el.style.setProperty('--reveal-delay', `${COPY[i].delay ?? 0}ms`)
    if (COPY[i].rise) el.dataset.rise = ''
  }

  // The personal cards behind her (or in front). Each has a layer of its own,
  // with its back, so a clicked card can come forward without the others.
  const personalCards = (front) => (
    PERSONAL_CARDS.map((card, i) => Boolean(card.front) === front && (
      <div key={card.title} data-order={i} className="know-slide absolute inset-0">
        <button
          ref={(el) => (knowPieces.current[i + 2] = el)}
          type="button"
          className="know-card scene-enter"
          data-off=""
          style={{
            left: u(card.x),
            top: u(card.y),
            width: u(card.width),
            '--card-slide': u(card.slide),
            '--lean': `${card.lean}deg`,
            '--turn': `${card.turn}deg`,
            '--spin': `${card.spin}deg`,
            '--depth': u(card.depth),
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
            <img loading="lazy" decoding="async" src={card.image} alt={card.alt} draggable="false" />
          </span>
        </button>
        {/* The card's back: it flips to this once the page has zoomed in */}
        {card.back ? (
          <div
            className="know-story know-story-image"
            data-story={card.title}
            style={{ width: 394 * card.back.ratio, height: 394, margin: `-197px 0 0 ${-197 * card.back.ratio}px` }}
          >
            <img loading="lazy" decoding="async" src={card.back.src} alt={`${card.detailTitle ?? card.title}: ${card.story}`} draggable="false" />
            <p className="know-story-back">click anywhere to go back &gt;</p>
          </div>
        ) : (
          <div className="know-story" data-story={card.title}>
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
            <p className="know-story-back">click anywhere to go back &gt;</p>
          </div>
        )}
      </div>
    ))
  )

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
        <div ref={boxRef} className="pointer-events-none absolute overflow-clip">
          <div ref={panelRef} className="intro-panel absolute right-0 bottom-0 left-0" />

          {/* Intro, behind her: two tilted cards and the lettering */}
          <div
            ref={backRef}
            className="pointer-events-none absolute"
            style={{ width: u(1920), height: u(HEIGHT), opacity: 0 }}
          >
            <div
              className="intro-scene-piece absolute inset-0"
              style={{ '--intro-exit-direction': -1 }}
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
                  <CardText card={CARD_LEFT} />
                </article>
              </div>
            </div>

            <div
              className="intro-scene-piece absolute inset-0"
              style={{ '--intro-exit-direction': 1 }}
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
                  <CardText card={CARD_RIGHT} />
                </article>
              </div>
            </div>

            <div
              className="intro-scene-piece absolute inset-0"
              style={{ '--intro-exit-direction': -1 }}
            >
              <Lettering
                word="Funnels"
                plane={LETTER}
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
            <div className="know-slide absolute inset-0">
              <div
                ref={(el) => (knowPieces.current[0] = el)}
                className="know-heading scene-enter"
                data-off=""
                style={{ '--delay': '0ms' }}
              >
                <h2 className="font-bestie">Know me Personally...</h2>
                <p>Click the Cards</p>
              </div>
            </div>
            {personalCards(false)}
            {SHOW_PHONE && (
              <div className="know-slide absolute inset-0">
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
              </div>
            )}
          </div>

          {/* The portrait: the Funnels pose, which changes to the Know-me one */}
          <img loading="lazy" decoding="async"
            ref={introPortraitRef}
            src={portraitBig}
            alt={ALT.thoughtful}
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
            <img loading="lazy" decoding="async"
              ref={knowImgRef}
              hidden
              src={portraitKnowMe}
              alt={ALT.wink}
              className="know-portrait absolute max-w-none select-none"
              style={{ left: u(KNOW_ME.left), top: u(KNOW_ME.top), width: u(KNOW_ME.width), transformOrigin: `${u(BIG_ANCHOR.x - BIG.left - KNOW_ME.left)} ${u(BIG_ANCHOR.y - BIG.top - KNOW_ME.top)}` }}
            />
          </div>

          <div aria-hidden="true" className="know-blur-tint pointer-events-none absolute inset-0" />

          {/* The cards in front of her */}
          <div
            ref={knowFrontRef}
            inert
            className="pointer-events-none absolute"
            style={{ width: u(1920), height: u(HEIGHT), opacity: 0 }}
          >
            {personalCards(true)}
          </div>
          <img loading="lazy" decoding="async"
            ref={cardRef}
            src={portraitCard}
            alt={ALT.chair}
            className="photo-in absolute max-w-none select-none"
            style={{ top: u(CARD.top - CLIP_TOP), width: u(CARD.width) }}
          />

          {/* The hire button, over her */}
          <div
            ref={hireLayerRef}
            className="pointer-events-none absolute"
            style={{ width: u(1920), height: u(HEIGHT), opacity: 0 }}
          >
            <a
              ref={hireRef}
              href={HIRE_URL}
              target="_blank"
              rel="noreferrer"
              onClick={bookCall}
              className="cta-ring pointer-events-auto absolute inline-flex items-center justify-center bg-brand-red font-extrabold whitespace-nowrap text-white uppercase transition-[background-color] duration-200 hover:bg-brand-red-dark"
              style={{
                left: u(BUTTON.cx - BUTTON.w / 2),
                top: u(BUTTON.top),
                width: u(BUTTON.w),
                height: u(BUTTON.h),
                borderRadius: u(12),
                paddingTop: u(2),
                fontSize: u(26),
                letterSpacing: '-0.02em',
                boxShadow: `0 ${u(8)} ${u(30)} rgba(0,0,0,0.12)`,
              }}
            >
              HIRE ME. LET&apos;S TALK
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={3.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ width: u(23), height: u(23), marginLeft: u(9) }}
              >
                <path d="M3 12h16m-6-7 7 7-7 7" />
              </svg>
            </a>
          </div>

          {/* "Creatives" crosses her sleeve. */}
          <div
            ref={frontRef}
            className="pointer-events-none absolute"
            style={{ width: u(1920), height: u(HEIGHT), opacity: 0 }}
          >
            <div
              className="intro-scene-piece absolute inset-0"
              style={{ '--intro-exit-direction': -1 }}
            >
              <Lettering
                word="Creatives"
                plane={CREATIVES}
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
            top: u(36),
            width: u(1920),
            fontSize: u(76),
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
            top: keepCentre(703.5, 30.4, 6),
            width: u(600),
            fontSize: s9(28),
            lineHeight: s9(30.4),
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
            top: keepCentre(866.85, 30.4, 5),
            width: u(600),
            fontSize: s9(28),
            lineHeight: s9(30.4),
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
