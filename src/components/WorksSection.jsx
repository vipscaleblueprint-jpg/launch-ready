import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import FaqSection from './FaqSection'
import RibbonGradient from './RibbonGradient'
import CaseStudyModal from './CaseStudyModal'
import { CASES, caseAt } from './caseStudies'
import LaunchPlanSection from './LaunchPlanSection'
import { PLATE_PIN } from './plate'
import Testimonials from './Testimonials'
import SwapStage from './SwapStage'
import useInView from '../hooks/useInView'
import proofRow from '../assets/testimonials-proof.webp'
import { ALT } from '../seo/content'

const u = (n) => `calc(${n} * var(--u))`
// How far this section reaches up over the one before it (its slanted edge).
const EDGE = '7.5cqw'
// How much of the section's top the slanted bar and its shadow take up.
const SLANT = '12.6cqw'
const PLATE_PIN_WIDTH = `${(PLATE_PIN / 1920) * 100}cqw`
const MARQUEE_TEXT = 'FUNNELS • SLAAAY • NO HALF-ASSING • BIG LAUNCH • NO CHAOS • JUST STRATEGY • NO GUESSWORK • RESULTS • AUTOMATIONS • DIGITAL MAGIC'
// Where a card sits, by how many places it is from the centre (either side).
// The ones past the second are out of sight, waiting to slide in.
const PLACES = [
  { x: '0px', turn: [0, 0], pull: [1, 1], scale: 1, look: 'z-3' },
  { x: 'max(24.5*var(--k),161px)', turn: [18, 50], pull: [1, 0.9], scale: 0.95, look: 'z-2 opacity-[0.54] blur-[clamp(1.5px,0.24cqw,4.6px)] hover:opacity-100 hover:blur-none' },
  { x: 'max(43*var(--k),290px)', turn: [70, 72], pull: [1, 0.93], scale: 0.76, look: 'z-1 opacity-20 blur-[clamp(2px,0.32cqw,6px)] hover:opacity-100 hover:blur-none' },
  { x: 'max(62*var(--k),420px)', turn: [72, 72], pull: [1, 0.93], scale: 0.6, look: 'pointer-events-none opacity-0' },
]
// Cards kept mounted on each side, so any click slides rather than pops.
const REACH = 5
const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#a5192a]'
const SITE_LINK = 'truncate text-[3.5cqw] leading-[1.2] tracking-[-0.02em] underline'

// One card, `offset` places from the centre. The centre one opens the case
// study; any other is a button that brings itself to the centre.
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The video of the centred card: a muted loop that plays by itself, showing the
// still until it does. `playing` is false while it should rest (off screen,
// being dragged, or covered by the expanded view).
function CentreVideo({ study, playing, delay }) {
  const videoRef = useRef(null)
  useEffect(() => {
    const video = videoRef.current
    if (!playing || prefersReducedMotion()) {
      video.pause()
      return
    }
    // Wait for the slide to settle: decoding mid-animation is what stutters.
    const timer = setTimeout(() => video.play().catch(() => {}), delay)
    return () => clearTimeout(timer)
  }, [playing, delay])

  return (
    <video
      ref={videoRef}
      className="pointer-events-none block aspect-[420/460] h-auto w-full object-cover object-top"
      src={study.video}
      poster={study.poster ?? study.still}
      preload={playing ? 'auto' : 'none'}
      muted
      loop
      playsInline
      disablePictureInPicture
      tabIndex={-1}
      aria-hidden="true"
    />
  )
}

function WorkCard({ study, offset, dragOffset, isDragging, slideDuration, playing, onCentre, onOpen, centreRef }) {
  const distance = Math.abs(offset)
  const centred = offset === 0
  const still = study.poster ?? study.still
  const { x, turn: turns, pull, scale, look } = PLACES[Math.min(distance, PLACES.length - 1)]
  const side = Math.sign(offset)
  // The mockup is lopsided: the card left of centre is turned less than the right one.
  const turn = side < 0 ? turns[0] : turns[1]

  return (
    <article
      className={`relative flex aspect-[227/350] w-[var(--card-width)] flex-col overflow-hidden rounded-[calc(var(--card-width)*0.074)] text-left shadow-[0_clamp(8px,calc(1*var(--k)),19px)_clamp(24px,calc(3*var(--k)),58px)_#00000061] [container-type:inline-size] [grid-area:1/1] motion-reduce:transition-none ${isDragging ? 'transition-none' : 'transition-[transform,filter,opacity,scale] ease-[cubic-bezier(0.06,0.8,0.12,1)]'} ${centred && !isDragging ? 'hover:scale-105' : ''} ${look}`}
      style={{
        // The thin coloured frame round the preview, fading to white below it
        background: `linear-gradient(180deg, #fff0 50%, #fff 80%), linear-gradient(115deg, ${study.cardFrame.join(', ')})`,
        transform: `translateX(calc(${side} * ${side < 0 ? pull[0] : pull[1]} * ${x} + ${dragOffset}px)) perspective(850px) rotateY(${-side * turn}deg) scale(${scale})`,
        transitionDuration: isDragging ? undefined : `${slideDuration}ms, ${slideDuration}ms, ${slideDuration}ms, 380ms`,
        transitionTimingFunction: isDragging ? undefined : 'cubic-bezier(0.06, 0.8, 0.12, 1), cubic-bezier(0.06, 0.8, 0.12, 1), cubic-bezier(0.06, 0.8, 0.12, 1), cubic-bezier(0.33, 1, 0.68, 1)',
      }}
      aria-hidden={distance > 1 || undefined}
    >
      <div className="relative z-1 p-[1.3cqw] pb-0">
        <div className="relative overflow-hidden rounded-[6.6cqw]">
          {/* Only the centred card has a video (the rest are stills), so just
              one is ever decoded. It starts once the card has slid into place. */}
          {centred ? (
            <CentreVideo study={study} playing={playing} delay={slideDuration * 0.6} />
          ) : (
            <img
              className="block aspect-[221/245] h-auto w-full object-cover object-top"
              src={still}
              alt={`${study.client}: ${study.title.join(" ")} preview`}
              width={720}
              height={798}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          )}
        </div>
      </div>
      {/* On the centred card the text sits above the card-wide button but lets
          clicks fall through to it; only the site link takes its own. */}
      <div className={`relative flex min-h-0 flex-1 flex-col pl-[8.4cqw] pr-[14cqw] pt-[10.4cqw] pb-[8.5cqw] ${centred ? 'pointer-events-none z-3' : 'z-1'}`}>
        <p className="text-[5.05cqw] leading-[1.2] font-semibold tracking-[-0.03em] text-[#222]">{study.client}</p>
        {/* One gradient runs left to right across the whole title */}
        <p
          className="mt-[calc(2.15cqw-0.35em)] mb-[-0.15em] w-fit max-w-full bg-clip-text pt-[0.35em] pr-[0.12em] pb-[0.15em] text-[5.2cqw] leading-[0.83] font-semibold tracking-[-0.085em] text-transparent uppercase"
          style={{ backgroundImage: `linear-gradient(${study.cardColors.length > 2 ? 'to bottom right' : 'to right'}, ${study.cardColors.join(', ')})` }}
        >
          {study.card.lines[0]}
          <br />
          {study.card.lines[1]}
        </p>
        {study.card.url && (centred ? (
          <a className={`${SITE_LINK} pointer-events-auto relative mt-auto w-fit max-w-full ${FOCUS_RING}`} style={{ color: study.cardUrl }} href={study.card.url} target="_blank" rel="noreferrer">
            {study.card.url.replace(/^https?:\/\/|\/$/g, '')}
          </a>
        ) : (
          <span className={`${SITE_LINK} mt-auto`} style={{ color: study.cardUrl }}>
            {study.card.url.replace(/^https?:\/\/|\/$/g, '')}
          </span>
        ))}
      </div>
      {/* Anywhere on the card: the centred one opens the preview, the others
          slide to the centre. */}
      <button
        ref={centred ? centreRef : undefined}
        className={`absolute inset-0 z-2 cursor-pointer rounded-[7.4cqw] ${FOCUS_RING}`}
        type="button"
        onClick={centred ? onOpen : onCentre}
        tabIndex={distance > 1 ? -1 : 0}
        aria-label={`${centred ? 'Preview' : 'Show'} ${study.project}`}
      />
    </article>
  )
}

export default function WorksSection() {
  const dialogRef = useRef(null)
  // While the expanded view is open its video plays, so the card's one rests.
  const [previewOpen, setPreviewOpen] = useState(false)
  const openPreview = () => {
    const dialog = dialogRef.current
    // The pop-up grows out of the clicked card (and shrinks back into it):
    // tell the CSS where that card is, and how big, compared with the pop-up.
    const card = centreRef.current?.getBoundingClientRect()
    if (card) {
      const popupWidth = Math.min(1180, window.innerWidth - 2 * Math.max(52, Math.min(0.08 * window.innerWidth, 136)), 1.65 * window.innerHeight)
      dialog.style.setProperty('--from-x', `${card.left + card.width / 2 - window.innerWidth / 2}px`)
      dialog.style.setProperty('--from-y', `${card.top + card.height / 2 - window.innerHeight / 2}px`)
      dialog.style.setProperty('--from-s', Math.max(0.12, Math.min(0.6, card.width / popupWidth)).toFixed(3))
    }
    dialog.showModal()
    setPreviewOpen(true)
  }
  useEffect(() => {
    const dialog = dialogRef.current
    const onClose = () => setPreviewOpen(false)
    dialog.addEventListener('close', onClose)
    return () => dialog.removeEventListener('close', onClose)
  }, [])
  // How far the endless carousel has turned; the expanded view follows it.
  const [position, setPosition] = useState(0)
  const move = (by) => setPosition((p) => p + by)
  // A clicked side card's button goes away once it's centred: keep the focus
  // on that card.
  const centreRef = useRef(null)
  const refocus = useRef(false)
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    centreRef.current.focus({ preventScroll: true })
  }, [position])
  // The sticky offset below needs the section's height.
  const sectionRef = useRef(null)
  const [inViewRef, inView] = useInView({ threshold: 0.2 })
  const setRefs = (el) => {
    sectionRef.current = el
    inViewRef.current = el
  }

  // Swipe / pointer drag state for the carousel.
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [slideDuration, setSlideDuration] = useState(1400)
  const dragState = useRef({ active: false, locked: null, startX: 0, startY: 0, lastX: 0, lastTime: 0, vx: 0 })
  const justDragged = useRef(false)

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    dragState.current = {
      active: true,
      locked: null,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      vx: 0,
    }
  }

  const handlePointerMove = (e) => {
    const state = dragState.current
    if (!state.active) return
    const dx = e.clientX - state.startX
    const dy = e.clientY - state.startY

    if (state.locked === null) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        state.active = false
        return
      }
      if (Math.abs(dx) > 8 && Math.abs(dx) >= Math.abs(dy)) {
        state.locked = 'x'
        setIsDragging(true)
        e.currentTarget.setPointerCapture?.(e.pointerId)
      } else {
        return
      }
    }

    const now = performance.now()
    const dt = now - state.lastTime
    if (dt > 0) {
      state.vx = (e.clientX - state.lastX) / dt
    }
    state.lastX = e.clientX
    state.lastTime = now
    setDragOffset(dx)
  }

  const endDrag = (e) => {
    const state = dragState.current
    if (!state.active) return
    state.active = false

    if (state.locked === 'x') {
      const dx = e.clientX - state.startX
      const speed = Math.abs(state.vx)
      if (Math.abs(dx) > 50 || (Math.abs(dx) > 20 && speed > 0.25)) {
        const steps = speed > 1.6 ? 3 : speed > 0.9 ? 2 : 1
        setSlideDuration(steps > 1 ? 1700 : 1400)
        move((dx < 0 ? 1 : -1) * steps)
      } else {
        setSlideDuration(1100)
      }
      justDragged.current = true
      requestAnimationFrame(() => {
        justDragged.current = false
      })
    }

    setIsDragging(false)
    setDragOffset(0)
  }

  const handleClickCapture = (e) => {
    if (justDragged.current) {
      e.stopPropagation()
      e.preventDefault()
    }
  }

  const enter = (step) => ({
    opacity: inView ? 1 : 0,
    transform: inView ? 'translateY(0)' : 'translateY(40px)',
    transition: 'opacity 900ms ease-out, transform 1100ms cubic-bezier(0.16, 1, 0.3, 1)',
    transitionDelay: inView ? `${step * 120}ms` : '0ms',
  })

  useLayoutEffect(() => {
    const section = sectionRef.current
    const observer = new ResizeObserver(() => {
      section.style.setProperty('--height', `${section.offsetHeight}px`)
    })
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  // While the section is held, a scroll to a focused control (Tab) falls
  // short; each scroll lets more of it go, so try again until it's on screen.
  const revealFocused = ({ target }) => {
    if (target.closest('dialog')) return
    const reveal = (tries) =>
      requestAnimationFrame(() => {
        const { top, bottom } = target.getBoundingClientRect()
        if (!tries || (top >= 0 && bottom <= window.innerHeight)) return
        target.scrollIntoView({ block: 'center' })
        reveal(tries - 1)
      })
    reveal(3)
  }

  return (
    <>
      {/* While the plate list is pinned, this section's slanted edge already
          shows along the bottom of the screen: the section is held there
          (sticky with a negative bottom leaves only its top EDGE on screen)
          until the page reaches its real place. The spacer lets that start
          exactly with the pin. */}
      <div style={{ marginTop: `calc(0px - ${PLATE_PIN_WIDTH} - ${EDGE})` }}>
      <div aria-hidden="true" style={{ height: PLATE_PIN_WIDTH }} />
      {/* Links land here: the section itself may be held away from its place */}
      {/* Offset by the slant: the section is held with its slant above the
          screen, so landing here shows it filling the screen exactly. */}
      <div id="work" style={{ position: 'relative', top: SLANT }} />
      <section
        ref={setRefs}
        onFocus={revealFocused}
        style={{
          bottom: `calc(${EDGE} - var(--height, 200vh))`,
          // Once its slant (and the slant's shadow) has scrolled off, the
          // section stays put for a while: it fills the screen exactly, with
          // nothing of the next section showing. The spacer below is that stay.
          top: `calc(0px - ${SLANT})`,
          // Nothing above the slant, so the list behind stays clickable
          clipPath: `polygon(0 0, 100% ${EDGE}, 100% 100%, 0 100%)`,
        }}
        className="works-tu sticky isolate flex flex-col min-h-[calc(100svh+12.6cqw)] pt-[calc(12.6cqw+90*var(--tu))] pb-[clamp(24px,calc(2.4*var(--k)),46px)] [--k:min(0.82cqw,1.65svh)] text-center text-[#222222]"
        aria-labelledby="work-heading"
      >
        <div
          aria-hidden="true"
          className="works-mesh pointer-events-none absolute inset-x-0 top-0 -bottom-px -z-2 [clip-path:polygon(0_3.9cqw,100%_11.4cqw,100%_100%,0_100%)]"
        >
          {/* The testimonials' drifting gradient mesh and fading grid */}
          <RibbonGradient className="works-blobs" />
          <div className="works-grid" />
        </div>
        <div className="works-marquee pointer-events-none absolute inset-x-0 top-0 -z-1 h-[3.9cqw] origin-top-left skew-y-[4.29deg] bg-[#080808] shadow-[0_0.45cqw_0.7cqw_#00000052]">
          {/* Four copies in a row, with no space between them, so the text runs on
              unbroken; the track slides by half (two copies) and starts over. */}
          {/* The text (not the strip) leans in perspective, like printed tape:
              smaller and farther at the left, nearer and bigger at the right. */}
          <div
            className="works-marquee-tilt"
            style={{ left: '-76cqw', width: '176cqw', transformOrigin: '126cqw 50%', transform: 'perspective(55cqw) rotateY(-14deg) rotateX(35deg) scale(1.15)' }}
          >
            <div className="works-marquee-track">
              {[0, 1, 2, 3].map((copy) => (
                <span key={copy} aria-hidden={copy > 0 || undefined}>
                  {MARQUEE_TEXT}<span className="mx-[0.3em]" aria-hidden="true">•</span>
                </span>
              ))}
            </div>
          </div>
        </div>
        <header className="px-5 motion-reduce:!opacity-100 motion-reduce:!transform-none motion-reduce:!transition-none" style={enter(0)}>
          <h2 id="work-heading" className="works-title relative inline-block leading-[0.93] font-black tracking-[-0.07em] uppercase">
            <span
              aria-hidden="true"
              className="font-smooth absolute top-[0.4em] left-[-0.87em] -z-1 origin-left [transform:rotate(-13deg)_scaleX(0.72)] text-[length:var(--fs-accent)] leading-none font-normal tracking-normal whitespace-nowrap text-[#ca8c94] normal-case"
            >take a Look</span>
            Case<br />Studies<span aria-hidden="true" className="dot-square text-brand-red-dark" />
          </h2>
          <p className="works-sub mt-[1.2em] leading-[1.12] tracking-[-0.04em]">
            A little preview of what I&rsquo;ve been creating<br className="hidden sm:inline" />{' '}
            for coaches, consultants, and service-based entrepreneurs.
          </p>
        </header>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={handleClickCapture}
          style={enter(1)}
          className="relative mt-auto grid touch-pan-y select-none cursor-grab active:cursor-grabbing justify-items-center overflow-clip pt-[clamp(22px,calc(2.4*var(--k)),46px)] pb-[clamp(36px,calc(5.2*var(--k)),100px)] [--card-width:clamp(180px,calc(16.7*var(--k)),360px)] [--card-radius:clamp(16px,calc(1.55*var(--k)),28px)] [mask-image:linear-gradient(to_right,transparent_1%,black_15%,black_85%,transparent_99%)] motion-reduce:!opacity-100 motion-reduce:!transform-none motion-reduce:!transition-none"
        >
          {Array.from({ length: REACH * 2 + 1 }, (_, i) => {
            const offset = i - REACH
            const at = position + offset
            return (
              // keyed by its place in the endless row, so it slides
              <WorkCard
                key={at}
                study={CASES[caseAt(at)]}
                offset={offset}
                dragOffset={dragOffset}
                isDragging={isDragging}
                slideDuration={slideDuration}
                playing={inView && !isDragging && !previewOpen}
                centreRef={centreRef}
                onOpen={openPreview}
                onCentre={() => {
                  refocus.current = true
                  setSlideDuration(1400)
                  move(offset)
                }}
              />
            )
          })}
        </div>
        <button
          className={`cursor-pointer self-center mb-auto px-3 py-2 text-[length:clamp(12px,calc(0.9*var(--k)),17px)] tracking-[0.2em] text-[#222222] hover:no-underline motion-reduce:!opacity-100 motion-reduce:!transform-none motion-reduce:!transition-none ${FOCUS_RING}`}
          style={enter(2)}
          type="button"
          onClick={openPreview}
        >Click to preview case study</button>

        <CaseStudyModal dialogRef={dialogRef} position={position} onMove={move} />
      </section>
      {/* How long the section stays on screen, full, before the next one comes up */}
      <div aria-hidden="true" style={{ height: '45svh' }} />
      </div>

      <LaunchPlanSection />

      <div className="faq-testimonials">
        {/* On screens with room, the testimonials take the FAQ's place */}
        <SwapStage
          backdrop={<RibbonGradient className="faq-gradient" />}
          first={<FaqSection />}
          second={(shown) => (
            <section
              id="success"
              aria-labelledby="testimonials-heading"
              className="testimonials relative z-10 w-full"
            >
              <header className="absolute inset-x-0 text-center text-[#222222]" style={{ top: 'calc(var(--testi-head) * var(--u))' }}>
                <h2
                  id="testimonials-heading"
                  className="relative isolate inline-block font-black uppercase"
                  style={{ fontSize: 'var(--fs-title)', lineHeight: 1, letterSpacing: '-0.07em' }}
                >
                  <span
                    aria-hidden="true"
                    className="font-smooth absolute -z-10 font-normal normal-case tracking-normal"
                    style={{ left: u(-124), top: u(-29), fontSize: 'var(--fs-accent)', color: '#c77f87', transform: 'rotate(-11deg)' }}
                  >
                    testimonials
                  </span>
                  Don&apos;t just take
                  <br />
                  my word for it<span aria-hidden="true" className="dot-square text-brand-red-dark" />
                </h2>
                <p style={{ marginTop: u(32), fontSize: 'var(--fs-lead)', lineHeight: 1.03, letterSpacing: '-0.045em' }}>
                  These are people who were once looking for the same things you are.
                  <br />
                  Take a look at what they have to say.
                </p>
                <div className="testi-proof">
                  <img src={proofRow} alt={ALT.creators} fetchPriority="low" className="testi-proof-img" />
                </div>
              </header>
              <Testimonials shown={shown} />
            </section>
          )}
        />
      </div>
    </>
  )
}
