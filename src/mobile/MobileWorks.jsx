import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import CaseStudyModal from '../components/CaseStudyModal'
import RibbonGradient from '../components/RibbonGradient'
import { CASES, caseAt } from '../components/caseStudies'
import useInView from '../hooks/useInView'
import { m, MOBILE_PLATE_PIN } from './units'

/*
 * Phone version of "Case Studies" matching desktop's WorksSection:
 * a single slanted marquee ribbon across the top edge, ribbon mesh + grid
 * extending cleanly up to the diagonal tape with zero horizontal cut, `take a Look`
 * script tucked beside CASE STUDIES., and the endless 3D swipeable carousel.
 */
const MARQUEE_TEXT =
  'FUNNELS • SLAAAY • NO HALF-ASSING • BIG LAUNCH • NO CHAOS • JUST STRATEGY • NO GUESSWORK • RESULTS • AUTOMATIONS • DIGITAL MAGIC'
const SLANT = 34 // m on a 390 screen: how far the strip drops left to right
const STRIP = 38 // m: marquee strip thickness
const DROP = `calc(100cqw * ${SLANT} / 390)`
// How far Case Studies reaches up over Plate while Plate is pinned, so the
// slanted marquee strip shows across 01..04 just like on desktop.
const EDGE = `calc(${DROP} + ${m(22)})`
const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#a5192a]'
const REACH = 3
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const PLACES = [
  { x: '0px', turn: [0, 0], pull: [1, 1], scale: 1, look: 'z-3' },
  { x: m(138), turn: [20, 42], pull: [1, 0.92], scale: 0.88, look: 'z-2 opacity-[0.58] blur-[2px]' },
  { x: m(228), turn: [64, 68], pull: [1, 0.94], scale: 0.72, look: 'z-1 opacity-20 blur-[3px]' },
  { x: m(300), turn: [72, 72], pull: [1, 0.94], scale: 0.56, look: 'pointer-events-none opacity-0' },
]

function CentreVideo({ study, playing, delay }) {
  const videoRef = useRef(null)
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (!playing || prefersReducedMotion()) {
      video.pause()
      return
    }
    const timer = setTimeout(() => video.play().catch(() => {}), delay)
    return () => clearTimeout(timer)
  }, [playing, delay])

  return (
    <video
      ref={videoRef}
      className="pointer-events-none block aspect-[221/245] h-auto w-full object-cover object-top"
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
  const url = study.card.url?.replace(/^https?:\/\/|\/$/g, '')
  const { x, turn: turns, pull, scale, look } = PLACES[Math.min(distance, PLACES.length - 1)]
  const side = Math.sign(offset)
  const turn = side < 0 ? turns[0] : turns[1]

  return (
    <article
      className={`relative flex flex-col overflow-hidden text-left [container-type:inline-size] [grid-area:1/1] motion-reduce:transition-none ${
        isDragging ? 'transition-none' : 'transition-[transform,filter,opacity,scale] ease-[cubic-bezier(0.06,0.8,0.12,1)]'
      } ${look}`}
      style={{
        width: 'var(--card-width)',
        aspectRatio: '227 / 350',
        borderRadius: m(16),
        background: `linear-gradient(180deg, #fff0 50%, #fff 80%), linear-gradient(115deg, ${study.cardFrame.join(', ')})`,
        boxShadow: `0 ${m(8)} ${m(26)} #00000061`,
        transform: `translateX(calc(${side} * ${side < 0 ? pull[0] : pull[1]} * ${x} + ${dragOffset}px)) perspective(700px) rotateY(${-side * turn}deg) scale(${scale})`,
        transitionDuration: isDragging ? undefined : `${slideDuration}ms, ${slideDuration}ms, ${slideDuration}ms, 380ms`,
        transitionTimingFunction: isDragging
          ? undefined
          : 'cubic-bezier(0.06, 0.8, 0.12, 1), cubic-bezier(0.06, 0.8, 0.12, 1), cubic-bezier(0.06, 0.8, 0.12, 1), cubic-bezier(0.33, 1, 0.68, 1)',
      }}
      aria-hidden={distance > 1 || undefined}
    >
      <div className="relative z-1 p-[1.5cqw] pb-0">
        <div className="relative overflow-hidden" style={{ borderRadius: m(13) }}>
          {centred ? (
            <CentreVideo study={study} playing={playing} delay={slideDuration * 0.5} />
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

      <div className={`relative flex min-h-0 flex-1 flex-col pl-[8.4cqw] pr-[12cqw] pt-[9.5cqw] pb-[8cqw] ${centred ? 'pointer-events-none z-3' : 'z-1'}`}>
        <p className="text-[5.1cqw] leading-[1.2] font-semibold tracking-[-0.03em] text-[#222]">{study.client}</p>
        <p
          className="mt-[calc(2.15cqw-0.35em)] mb-[-0.15em] w-fit max-w-full bg-clip-text pt-[0.35em] pr-[0.12em] pb-[0.15em] text-[5.25cqw] leading-[0.83] font-semibold tracking-[-0.085em] text-transparent uppercase"
          style={{
            backgroundImage: `linear-gradient(${study.cardColors.length > 2 ? 'to bottom right' : 'to right'}, ${study.cardColors.join(', ')})`,
          }}
        >
          {study.card.lines[0]}
          <br />
          {study.card.lines[1]}
        </p>
        {url && (
          <span className="mt-auto truncate text-[3.7cqw] leading-[1.2] tracking-[-0.02em] underline" style={{ color: study.cardUrl }}>
            {url}
          </span>
        )}
      </div>

      <button
        ref={centred ? centreRef : undefined}
        type="button"
        onClick={centred ? onOpen : onCentre}
        tabIndex={distance > 1 ? -1 : 0}
        className={`absolute inset-0 z-2 cursor-pointer ${FOCUS_RING}`}
        style={{ borderRadius: m(16) }}
        aria-label={`${centred ? 'Preview' : 'Show'} ${study.project}`}
      />
    </article>
  )
}

export default function MobileWorks() {
  const dialogRef = useRef(null)
  const centreRef = useRef(null)
  const [position, setPosition] = useState(0)
  const [previewOpen, setPreviewOpen] = useState(false)
  const sectionRef = useRef(null)
  const [inViewRef, inView] = useInView({ threshold: 0.15 })
  const setRefs = useCallback((node) => {
    sectionRef.current = node
    inViewRef.current = node
  }, [inViewRef])

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const observer = new ResizeObserver(() => {
      section.style.setProperty('--height', `${section.offsetHeight}px`)
    })
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [slideDuration, setSlideDuration] = useState(1050)
  const dragState = useRef({ active: false, locked: null, startX: 0, startY: 0, lastX: 0, lastTime: 0, vx: 0 })
  const justDragged = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const onClose = () => setPreviewOpen(false)
    dialog.addEventListener('close', onClose)
    return () => dialog.removeEventListener('close', onClose)
  }, [])

  const openPreview = () => {
    const dialog = dialogRef.current
    const card = centreRef.current?.getBoundingClientRect()
    if (card) {
      const popupWidth = window.innerWidth - 24
      dialog.style.setProperty('--from-x', `${card.left + card.width / 2 - window.innerWidth / 2}px`)
      dialog.style.setProperty('--from-y', `${card.top + card.height / 2 - window.innerHeight / 2}px`)
      dialog.style.setProperty('--from-s', Math.max(0.12, Math.min(0.6, card.width / popupWidth)).toFixed(3))
    }
    dialog.showModal()
    setPreviewOpen(true)
  }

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
    if (dt > 0) state.vx = (e.clientX - state.lastX) / dt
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
      if (Math.abs(dx) > 42 || (Math.abs(dx) > 18 && speed > 0.25)) {
        const steps = speed > 1.5 ? 2 : 1
        setSlideDuration(steps > 1 ? 1200 : 1000)
        setPosition((p) => p + (dx < 0 ? 1 : -1) * steps)
      } else {
        setSlideDuration(700)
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
    transform: inView ? 'translateY(0)' : `translateY(${m(28)})`,
    transition: 'opacity 900ms ease-out, transform 1100ms cubic-bezier(0.16, 1, 0.3, 1)',
    transitionDelay: inView ? `${step * 120}ms` : '0ms',
  })

  return (
    <div className="mobile-root pointer-events-none relative z-30" style={{ marginTop: `calc(0px - ${MOBILE_PLATE_PIN} - ${EDGE})` }}>
      {/* This spacer overlaps the pinned "plate" accordion above; it must not catch taps meant for it. */}
      <div aria-hidden="true" style={{ height: MOBILE_PLATE_PIN }} />
      <div id="work" />
      <section
        ref={setRefs}
        aria-labelledby="work-heading"
        className="pointer-events-auto sticky isolate overflow-x-clip text-center text-[#222222]"
        style={{
          '--grid-u': m(1),
          bottom: `calc(${EDGE} - var(--height, 120dvh))`,
          paddingTop: `calc(${DROP} + ${m(STRIP)} + ${m(34)})`,
          paddingBottom: m(52),
          clipPath: `polygon(0 0, 100% ${DROP}, 100% 100%, 0 100%)`,
        }}
      >
        <div
          aria-hidden="true"
          className="works-mesh pointer-events-none absolute inset-x-0 top-0 -bottom-px -z-20"
          style={{ clipPath: `polygon(0 ${m(STRIP - 2)}, 100% calc(${DROP} + ${m(STRIP - 2)}), 100% 100%, 0 100%)` }}
        >
          <RibbonGradient className="works-blobs" />
          <div className="works-grid" />
        </div>

        {/* Single diagonal marquee strip owned by MobileWorks so the mesh/grid reach straight under it */}
        <div
          aria-hidden="true"
          className="works-marquee pointer-events-none absolute inset-x-0 top-0 -z-10 origin-top-left bg-[#080808]"
          style={{
            height: m(STRIP),
            transform: `skewY(${(Math.atan(SLANT / 390) * 180) / Math.PI}deg)`,
            fontSize: m(9.5),
            boxShadow: `0 ${m(3)} ${m(8)} #00000052`,
          }}
        >
          <div
            className="works-marquee-tilt"
            style={{
              left: m(-174),
              width: m(564),
              transformOrigin: `${m(369)} 50%`,
              transform: `perspective(${m(240)}) rotateY(-10deg) rotateX(24deg) scale(1.12)`,
            }}
          >
            <div className="works-marquee-track" style={{ animationDuration: '76s' }}>
              {[0, 1, 2, 3].map((copy) => (
                <span key={copy}>
                  {MARQUEE_TEXT}
                  <span className="mx-[0.3em]">•</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <header style={{ ...enter(0), paddingInline: m(20) }}>
          <h2
            id="work-heading"
            className="relative inline-block leading-[0.93] font-black tracking-[-0.07em] uppercase"
            style={{ fontSize: 'var(--fs-title)' }}
          >
            <span
              aria-hidden="true"
              className="font-smooth absolute -z-10 origin-left leading-none font-normal tracking-normal whitespace-nowrap text-[#ca8c94] normal-case"
              style={{ top: '0.38em', left: '-0.82em', fontSize: m(33), transform: 'rotate(-13deg) scaleX(0.72)' }}
            >
              take a Look
            </span>
            Case
            <br />
            Studies
            <span aria-hidden="true" className="dot-square text-brand-red-dark" />
          </h2>
          <p style={{ marginTop: m(16), fontSize: 'var(--fs-lead)', lineHeight: 1.15, letterSpacing: '-0.04em' }}>
            A little preview of what I&rsquo;ve been creating for coaches, consultants, and service-based entrepreneurs.
          </p>
        </header>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={handleClickCapture}
          style={{
            ...enter(1),
            '--card-width': m(206),
            marginTop: m(10),
            paddingTop: m(22),
            paddingBottom: m(34),
            maskImage: 'linear-gradient(to right, transparent 0%, #000 12%, #000 88%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 12%, #000 88%, transparent 100%)',
          }}
          className="relative grid touch-pan-y select-none justify-items-center overflow-clip cursor-grab active:cursor-grabbing"
        >
          {Array.from({ length: REACH * 2 + 1 }, (_, i) => {
            const offset = i - REACH
            const at = position + offset
            return (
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
                  setSlideDuration(1050)
                  setPosition((p) => p + offset)
                }}
              />
            )
          })}
        </div>

        <button
          type="button"
          onClick={openPreview}
          className={`cursor-pointer px-3 py-2 font-normal tracking-[0.2em] text-[#222222] ${FOCUS_RING}`}
          style={{ ...enter(2), fontSize: m(9.5) }}
        >
          tap to preview case study
        </button>

        <CaseStudyModal dialogRef={dialogRef} position={position} onMove={(by) => setPosition((p) => p + by)} />
      </section>
    </div>
  )
}
