import { useEffect, useRef } from 'react'
import portraitBig from '../assets/picsection3.png'
// The card photo: just her (the panel is the white card). This copy of picsection4.png has its left and bottom
// edges stretched out by 16 px so it runs past the card's edges, and no white
// can show between the photo and the edge of the box.
import portraitCard from '../assets/picsection4-card.png'
import { PANEL } from './panel'
import RedString from './RedString'
import { SPLIT, STRING, STRING_BOTTOM, STRING_TOP, stringTip } from './fateString'

/*
 * Big portrait → "Let's be honest..."
 *
 * The section pins while you scroll through it: the big portrait on its white
 * panel shrinks into the photo card of the "Let's be honest..." layout (her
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
const SHRINK = 1000 // scroll distance (Canva px) over which the portrait shrinks
// …then the finished layout stays pinned a little longer, so the heading has
// time to blur in even when you scroll fast.
const HOLD = 320
const PIN = SHRINK + HOLD

// White panel: full-width panel of the big-portrait section → photo card.
const PANEL_FROM = { left: PANEL.left, top: -40, right: 1920 - PANEL.right, bottom: 1052, rTop: 0, rBottom: PANEL.radius }
const PANEL_TO = { left: 701, top: 219, right: 1219, bottom: 741, rTop: 18, rBottom: 18 }

// Big portrait: its Canva placement, and how it moves to match the card photo
// (head top 971,52 → 962,143 at 0.6× — the card photo's head size).
const BIG = { left: -15.8, top: 25, width: 1763.5 }
const BIG_ANCHOR = { x: 971, y: 52 }
const BIG_TO = { x: 962, y: 143.3, scale: 0.6 }
// The card photo, at 518 / 835 Canva px per image px. Its left edge is the
// card's (701) less the 16 px of bleed.
const CARD_SCALE = 518 / 835
const CARD = { left: 701 - 16 * CARD_SCALE, top: 134.6, width: 770 * CARD_SCALE }
// The box (panel + photos) is clipped from here down, so heads can rise above.
const CLIP_TOP = -400
// Shrink progress at which the big portrait (by then in place) hands over to
// the card photo, and the copy around the photo blurs in.
const SWAP_AT = 0.9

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

export default function HonestSection() {
  const containerRef = useRef(null)
  const sectionRef = useRef(null)
  const panelRef = useRef(null)
  const boxRef = useRef(null)
  const cardRef = useRef(null)
  const bigRef = useRef(null)
  const stringRef = useRef(null)
  const copyRefs = useRef([])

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

      // Shrink progress: 0 when the section reaches the top, 1 after SHRINK.
      const p = clamp01(-rect.top / (SHRINK * unit))
      const e = easeInOut(p)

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
      Object.assign(panelRef.current.style, {
        top: u(T - CLIP_TOP),
        borderRadius: `${u(rTop)} ${u(rTop)} 0 0`,
      })
      cardRef.current.style.left = u(CARD.left - L)
      const s = lerp(1, BIG_TO.scale, e)
      const dx = lerp(0, BIG_TO.x - BIG_ANCHOR.x, e)
      const dy = lerp(0, BIG_TO.y - BIG_ANCHOR.y, e)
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
          <img
            ref={bigRef}
            src={portraitBig}
            alt="Portrait of Jenesia Red"
            className="photo-out absolute max-w-none select-none"
            style={{
              width: u(BIG.width),
              transformOrigin: `${u(BIG_ANCHOR.x - BIG.left)} ${u(BIG_ANCHOR.y - BIG.top)}`,
            }}
          />
          <img
            ref={cardRef}
            src={portraitCard}
            alt="Jenesia Red"
            className="photo-in absolute max-w-none select-none"
            style={{ top: u(CARD.top - CLIP_TOP), width: u(CARD.width) }}
          />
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
