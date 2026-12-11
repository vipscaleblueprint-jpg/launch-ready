import { useEffect, useRef } from 'react'
import { setScrollFade } from '../audio/heroMusic'
import portraitBig from '../assets/picsection3.png'
import portraitKnowMe from '../assets/picsection3.5.png'
import cat from '../assets/easter3 (1).png'
import portraitCard from '../assets/picsection4.png'
import { PANEL } from './panel'
import RedString from './RedString'
import { SPLIT, STRING, STRING_BOTTOM, STRING_TOP, stringTip } from './fateString'

/*
 * "Know me Personally..." → "Let's be honest..."
 *
 * The section opens on a light-grey panel with her smiling portrait, a cat on
 * her shoulder and the "Know me Personally..." heading (the Funnels Creatives
 * intro sits just above it, as IntroSection). The
 * section pins while you scroll through it: those extras fade away as the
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
const KNOW_HOLD = 650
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
const BIG_TO = { x: 978, y: 100 } // where her head ends up
const CARD = { left: PANEL_TO.left - 1, top: 13, width: PANEL_TO.right - PANEL_TO.left + 2 }
// The box (panel + photos) is clipped from here down, so heads can rise above.
const CLIP_TOP = -400
// Shrink progress at which the big portrait (by then in place) hands over to
// the card photo, and the copy around the photo blurs in.
const SWAP_AT = 0.9

// ── Intro layout (light-grey panel): Funnels Creatives ───────────────────────
const PANEL_GREY = 240 // #f0f0f0 while the layout shows, fading to white
// Progress (0–1) through the intro stretch at which the portrait changes: the intro extras (cards,
// lettering, button) have faded out by then, and the Know-me ones fade in after.
const FADE_END = 0.6 // …the intro extras have faded out by here, the portrait changes,
const KNOW_IN = 0.6 // …and the Know-me extras start to fade in
// The intro first holds fully visible while it slowly zooms in from a slightly
// zoomed-out start (so there's room to scroll before anything fades). Progress
// (0–1) at which the zoom ends and the fade-out begins, and the starting zoom.
const HOLD_END = 0.4
const ZOOM_FROM = 0.88
// Shrink progress by which the Know-me heading, cat and label have faded away.
const INTRO_OUT = 0.24

// The two cards are drawn flat (W × H — wide enough that the tilt
// foreshortens them like a real plane, not a stretched one) and then pinned
// to four corners (top-left, top-right, bottom-right, bottom-left; Canva px,
// measured from the design) with a perspective transform, so they tilt like it does.
const CARD_LEFT = {
  w: 1000,
  h: 476,
  quad: [[129, 117.5], [730, 233.4], [730, 476.3], [129, 593]],
}
const CARD_RIGHT = {
  w: 780,
  h: 278,
  quad: [[1349.7, 515.7], [1863.9, 495.2], [1863.9, 772.7], [1349.7, 698.6]],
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

const BUTTON = { top: 920, w: 385, h: 72, cx: 965.5 }

// Both layouts are 1920 × 1080 Canva slides. On screens shorter than that, the
// whole slide (portrait included) scales down to fit, centred, so nothing is
// cut off. Where her hairline sits on each slide (the jacket hem is the bottom).
const SLIDE_HEIGHT = 1080
const INTRO_HAIRLINE = 100
const KNOW_HAIRLINE = 93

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
const TILT = 18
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
// This export has extra transparent space on the left. Offset it so the
// visible portrait sits at the same scale and head position as the intro.
const KNOW_ME = { left: -530, top: -6, width: 5859 / 2, hem: 1070.5 }
// The cat peeking over her shoulder: centre and width, Canva px.
const CAT = { x: 1420, y: 640, width: 300 }
const HEADING = { left: 197, top: 205, size: 104, squeeze: 0.4, rotate: -6, color: '#b3182f' }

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
  const knowBackRef = useRef(null)
  const knowFrontRef = useRef(null)
  const introPortraitRef = useRef(null)
  const knowImgRef = useRef(null)
  const leftCardRef = useRef(null)
  const rightCardRef = useRef(null)
  const buttonRef = useRef(null)
  const letterRef = useRef(null)
  const creativesRef = useRef(null)
  const tiltRefs = useRef([])

  // Hover tilt: lean toward the cursor, anywhere in the section.
  const handleTilt = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    const transform = `perspective(${1400 * (rect.width / 1920)}px) rotateX(${(-y * TILT).toFixed(2)}deg) rotateY(${(x * TILT).toFixed(2)}deg)`
    for (const el of tiltRefs.current) if (el) el.style.transform = transform
  }
  const handleTiltLeave = () => {
    for (const el of tiltRefs.current) if (el) el.style.transform = ''
  }

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let frame = 0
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
      const p = clamp01((scrolled - FLIP - KNOW_HOLD) / SHRINK)
      const e = easeInOut(p)
      // Through the Know-me hold (0 → 1), the heading and cat drift away.
      const h = clamp01((scrolled - FLIP) / KNOW_HOLD)

      // Music fades out across this section: full at its top, silent at its end.
      const total = FLIP + KNOW_HOLD + SHRINK
      const pastEnd = scrolled >= total
      setScrollFade(scrolled <= 0 ? 1 : 1 - clamp01(scrolled / total), pastEnd)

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

      // Intro extras (cards, lettering, button) stay put while the zoom plays
      // (q up to HOLD_END), then fade — the cards sliding outward — until
      // FADE_END; then the portrait changes to the Know-me pose and the Know-me extras fade in, then out again as the shrink begins.
      const introOut = clamp01((q - HOLD_END) / (FADE_END - HOLD_END))
      const knowIn = clamp01((q - KNOW_IN) / (1 - KNOW_IN))
      const knowOut = clamp01(p / INTRO_OUT)
      for (const [layer, opacity, out] of [
        [backRef.current, 1 - introOut, introOut],
        [frontRef.current, 1 - introOut, introOut],
        [knowBackRef.current, knowIn * (1 - knowOut), knowOut],
        [knowFrontRef.current, knowIn * (1 - knowOut), knowOut],
      ]) {
        Object.assign(layer.style, {
          left: u(-L),
          top: u(-CLIP_TOP),
          opacity: String(opacity),
          visibility: opacity <= 0 ? 'hidden' : 'visible',
        })
        layer.style.setProperty('--out', String(out))
        layer.style.setProperty('--drift', String(h))
      }
      buttonRef.current.style.pointerEvents = introOut < 0.3 ? 'auto' : 'none'
      // Fit the slide to the visible height: pinned at the top of the page
      // panel, only its first `viewH / unit` Canva px are visible.
      const viewH = scroller.clientHeight / unit
      const fit = Math.min(viewH, PANEL_FROM.bottom) / SLIDE_HEIGHT
      // Zoom: the intro's pieces scale up from ZOOM_FROM to 1 while it holds,
      // about the bottom-centre of the slide (so nothing slides off it).
      const zoom = lerp(ZOOM_FROM, 1, easeOut(clamp01(q / HOLD_END)))
      const zoomed = `translateY(${u(SLIDE_HEIGHT)}) scale(${zoom}) translateY(${u(-SLIDE_HEIGHT)})`
      for (const [layer, extra] of [
        [backRef.current, zoomed],
        [frontRef.current, zoomed],
        [knowBackRef.current, ''],
        [knowFrontRef.current, ''],
      ]) {
        Object.assign(layer.style, {
          transformOrigin: `${u(960)} 0`,
          transform: `scale(${fit}) ${extra}`,
        })
      }
      // The portraits sit on the same slide, measured from the visible artwork
      // (hairline to jacket hem) rather than the PNGs' transparent bounds.
      const introFit = (SLIDE_HEIGHT - INTRO_HAIRLINE) / (BIG.hem - BIG_ANCHOR.y)
      const portraitX = (BIG_ANCHOR.x - 960) * (fit - 1)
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
      // The Funnels pose changes to the Know-me one. It's triggered by the
      // scroll but plays at its own pace, so stopping halfway never leaves two
      // poses on screen. The one underneath stays solid while the one on top
      // fades, so she never turns see-through.
      const knowPose = q >= FADE_END
      Object.assign(knowImgRef.current.style, {
        opacity: knowPose ? '1' : '0',
        transition: 'opacity 280ms ease',
      })
      Object.assign(introPortraitRef.current.style, {
        opacity: knowPose ? '0' : '1',
        transition: knowPose ? 'opacity 120ms linear 280ms' : 'none',
      })
      // (after the hand-over to the card photo, the big one is hidden)
      bigRef.current.style.opacity = p >= SWAP_AT ? '0' : '1'
      Object.assign(introPortraitRef.current.style, {
        left: u(BIG.left - L),
        top: u(BIG.top - CLIP_TOP),
        transformOrigin: `${u(BIG_ANCHOR.x - BIG.left)} ${u(BIG_ANCHOR.y - BIG.top)}`,
        transform: `translate(${u(portraitX)}, ${u(INTRO_HAIRLINE * fit - BIG_ANCHOR.y)}) scale(${introFit * fit})`,
      })
      cardRef.current.style.left = u(CARD.left - L)
      const headY = lerp(KNOW_HAIRLINE * fit, BIG_TO.y, e)
      // Her jacket hem rides the panel's bottom edge (or the screen's, while
      // the panel still reaches below it), so no white shows under her at any
      // point of the shrink. The 2px overlap hides the seam.
      const hemY = Math.min(B, SLIDE_HEIGHT * fit) + 2
      const s = (hemY - headY) / (KNOW_ME.hem - BIG_ANCHOR.y)
      const dx = lerp(portraitX, BIG_TO.x - BIG_ANCHOR.x, e)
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
        className="sticky top-0 w-full text-white"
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
            <div className="absolute inset-0" style={{ transform: 'translateX(calc(var(--out, 0) * -90 * var(--u)))' }}>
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
                    left: u(42),
                    top: '50%',
                    transform: 'translateY(-50%) scaleX(0.92)',
                    transformOrigin: '0 50%',
                    fontSize: u(38),
                    lineHeight: u(46),
                    letterSpacing: '-0.03em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Hey, I&rsquo;m Jenesia Red! Your creative partner in
                  <br />
                  making your next big launch a whole lot easier. I
                  <br />
                  work with coaches, course creators, and digital
                  <br />
                  entrepreneurs who have something valuable to
                  <br />
                  share but aren&rsquo;t always sure how to bring it all
                  <br />
                  together and get it out into the world.
                </p>
              </article>
              </div>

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
                    left: u(89),
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: u(22),
                    lineHeight: u(26.5),
                    letterSpacing: '-0.03em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  If you&rsquo;re sitting on an offer but don&rsquo;t know where to start&hellip;
                  <br />
                  If the thought of putting everything together feels like a
                  <br />
                  project of its own&hellip;
                  <br />
                  If you just want someone who knows what they&rsquo;re doing to
                  <br />
                  take one big piece of the process off your plate&hellip;
                  <br />
                  You&rsquo;re in the right place. Let&rsquo;s turn that offer you&rsquo;ve been
                  <br />
                  working on into something you&rsquo;re ready to launch.
                </p>
              </article>
              </div>

              <Lettering
                word="Funnels"
                tiltRef={(el) => (tiltRefs.current[2] = el)}
                planeRef={letterRef}
                blend="multiply"
              />
            </div>
          </div>

          {/* Know me Personally, behind her: the heading (placeholder styling) */}
          <div
            ref={knowBackRef}
            className="pointer-events-none absolute"
            style={{ width: u(1920), height: u(HEIGHT), opacity: 0, visibility: 'hidden' }}
          >
            <div
              className="absolute inset-0"
              style={{
                transform:
                  'translate(calc((var(--out, 0) * -90 - var(--drift, 0) * 950) * var(--u)), calc(var(--drift, 0) * -220 * var(--u))) scale(calc(1 - var(--drift, 0) * 0.35))',
                transformOrigin: `${u(HEADING.left)} ${u(HEADING.top)}`,
                opacity: 'calc(1 - var(--drift, 0))',
              }}
            >
              <h2
                className="font-smooth absolute leading-none font-normal whitespace-nowrap"
                style={{
                  left: u(HEADING.left),
                  top: u(HEADING.top),
                  fontSize: u(HEADING.size),
                  color: HEADING.color,
                  transform: `rotate(${HEADING.rotate}deg) scaleX(${HEADING.squeeze})`,
                  transformOrigin: '0 100%',
                }}
              >
                Know me Personally...
              </h2>
            </div>
          </div>

          {/* The portrait: the Funnels pose, which changes to the Know-me one */}
          <img
            ref={introPortraitRef}
            src={portraitBig}
            alt="Portrait of Jenesia Red"
            className="absolute max-w-none select-none"
            style={{ width: u(BIG.width) }}
          />
          <div
            ref={bigRef}
            className="photo-out absolute"
            style={{
              width: u(BIG.width),
              transformOrigin: `${u(BIG_ANCHOR.x - BIG.left)} ${u(BIG_ANCHOR.y - BIG.top)}`,
            }}
          >
            {/* The smiling, hand-on-chin portrait */}
            <img
              ref={knowImgRef}
              src={portraitKnowMe}
              alt="Jenesia Red smiling, hand at her chin"
              className="absolute max-w-none select-none"
              style={{ left: u(KNOW_ME.left), top: u(KNOW_ME.top), width: u(KNOW_ME.width), opacity: 0 }}
            />
            {/* Keeps the box the intro portrait's size (the shrink scales about it) */}
            <img src={portraitBig} alt="" aria-hidden="true" className="invisible block w-full max-w-none" />
          </div>
          <img
            ref={cardRef}
            src={portraitCard}
            alt="Jenesia Red"
            className="photo-in absolute max-w-none select-none"
            style={{ top: u(CARD.top - CLIP_TOP), width: u(CARD.width) }}
          />

          {/* Intro, in front of her: "Creatives" (over her sleeve) and the hire button */}
          <div
            ref={frontRef}
            className="pointer-events-none absolute"
            style={{ width: u(1920), height: u(HEIGHT), opacity: 0 }}
          >
            <div className="absolute inset-0" style={{ transform: 'translateX(calc(var(--out, 0) * -90 * var(--u)))' }}>
              <Lettering
                word="Creatives"
                tiltRef={(el) => (tiltRefs.current[3] = el)}
                planeRef={creativesRef}
              />
            </div>
            <a
              ref={buttonRef}
              href="#contact"
              className="absolute inline-flex items-center justify-center bg-brand-red font-extrabold whitespace-nowrap text-white uppercase transition-[background-color] duration-200 hover:bg-brand-red-dark"
              style={{
                left: u(BUTTON.cx - BUTTON.w / 2),
                top: u(BUTTON.top),
                width: u(BUTTON.w),
                height: u(BUTTON.h),
                borderRadius: u(14),
                paddingTop: u(4.5),
                fontSize: u(27),
                letterSpacing: '-0.02em',
                boxShadow: `0 ${u(8)} ${u(26)} rgba(0,0,0,0.14)`,
              }}
            >
              HIRE ME. LET&apos;S TALK &rarr;
            </a>
          </div>

          {/* Know me Personally, in front of her: the cat on her shoulder */}
          <div
            ref={knowFrontRef}
            className="pointer-events-none absolute"
            style={{ width: u(1920), height: u(HEIGHT), opacity: 0, visibility: 'hidden' }}
          >
            {/* The cat, peeking over her shoulder */}
            <div
              className="absolute"
              style={{
                left: u(CAT.x - CAT.width / 2),
                top: u(CAT.y - (CAT.width * 662) / 924 / 2),
                width: u(CAT.width),
                // Wanders off up and to the right through the hold
                transform:
                  'translate(calc(var(--drift, 0) * 750 * var(--u)), calc(var(--drift, 0) * -620 * var(--u))) rotate(calc(var(--drift, 0) * 40deg)) scale(calc(1 + var(--drift, 0) * 0.5))',
                opacity: 'calc(1 - var(--drift, 0))',
              }}
            >
              <img src={cat} alt="" aria-hidden="true" draggable="false" className="cat-peek block w-full max-w-none select-none" />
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
