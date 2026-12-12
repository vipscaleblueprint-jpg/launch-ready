import { useEffect, useRef, useState } from 'react'
import { getSnapshot, playMusic, stopMusic } from '../audio/heroMusic'
import FireCanvas from './FireCanvas'
import BurningText from './BurningText'
import useInView from '../hooks/useInView'
import useMagnet from '../hooks/useMagnet'

// Supply the owner's actual destinations without baking a guessed address into the site.
const CONTACT_URL = import.meta.env.VITE_CONTACT_URL
const CONSULTATION_URL = import.meta.env.VITE_CONSULTATION_URL
const BUTTON_MAGNET = { padding: 18, strength: 8 }

// A small, fixed set of embers: only transform and opacity animate.
const SPARKS = Array.from({ length: 18 }, (_, i) => ({
  left: `${5 + ((i * 37) % 90)}%`,
  '--spark-drift': `${((i * 17) % 65) - 32}px`,
  '--spark-rise': `${170 + ((i * 29) % 190)}px`,
  '--spark-size': `${1.5 + (i % 3) * 0.6}px`,
  animationDuration: `${1.8 + (i % 5) * 0.24}s`,
  animationDelay: `${-(i % 7) * 0.33}s`,
}))

export default function ContactSection() {
  const [sectionRef, inView] = useInView({ threshold: 0.1 })
  const hireRef = useMagnet(BUTTON_MAGNET)
  const consultationRef = useMagnet(BUTTON_MAGNET)
  const [hovered, setHovered] = useState(false)
  const [motionAllowed, setMotionAllowed] = useState(false)
  const [pageVisible, setPageVisible] = useState(true)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotion = () => setMotionAllowed(!media.matches)
    const updateVisibility = () => setPageVisible(!document.hidden)
    updateMotion()
    updateVisibility()
    media.addEventListener('change', updateMotion)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => {
      media.removeEventListener('change', updateMotion)
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [])

  // Music plays only while a button is hovered (unless it was already on).
  const startedByHover = useRef(false)
  const stopTimer = useRef(0)
  useEffect(() => () => clearTimeout(stopTimer.current), [])

  const burning = inView && pageVisible && hovered
  const animated = burning && motionAllowed
  const ctaHoverEvents = {
    onMouseEnter: () => {
      clearTimeout(stopTimer.current)
      setHovered(true)
      if (!getSnapshot().playing) {
        startedByHover.current = true
        playMusic()
      }
    },
    onMouseLeave: () => {
      setHovered(false)
      // A short grace period, so crossing to the other button doesn't cut it.
      stopTimer.current = setTimeout(() => {
        if (startedByHover.current) stopMusic()
        startedByHover.current = false
      }, 150)
    },
  }

  return (
    <section ref={sectionRef} id="contact" className="contact-section" aria-labelledby="contact-heading" data-burning={burning || undefined}>
      <div className="contact-glow" aria-hidden="true" />
      {/* Built as soon as the section shows, so the first hover doesn't stall */}
      {inView && motionAllowed && (
        <FireCanvas
          active={burning}
          className="contact-fire"
          renderScale={0.35}
          frameRate={24}
          maxRenderWidth={480}
        />
      )}
      {animated && (
        <div className="contact-sparks" aria-hidden="true">
          {SPARKS.map((style, i) => <i key={i} className="contact-spark" style={style} />)}
        </div>
      )}
      <img
        src="/hero-portrait-hover.webp"
        alt="Jenesia Red wearing red sunglasses"
        className="contact-portrait"
        data-beating={animated || undefined}
        loading="lazy"
        decoding="async"
      />
      <div className="contact-copy">
        <p className="contact-logo font-bestie">Launch Ready!</p>
        <p className="contact-role">Funnel Builder · AI Creatives Designer</p>
        <h2 id="contact-heading" className="contact-heading">
          <span>So, What’s</span>
          <span className="contact-heading-last">
            <span className="contact-stopping font-bestie">
              {animated ? <BurningText burning className="font-bestie">Stopping</BurningText> : 'Stopping'}
            </span> Us?
          </span>
        </h2>
        <div className="contact-actions">
          <a
            ref={hireRef}
            href={CONTACT_URL || undefined}
            role={CONTACT_URL ? undefined : 'link'}
            tabIndex={0}
            aria-disabled={!CONTACT_URL || undefined}
            {...ctaHoverEvents}
            className="contact-button contact-primary cta-ring"
          >
            HIRE ME. LET’S TALK
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15m-6.5-7 7 7-7 7" /></svg>
          </a>
          <a
            ref={consultationRef}
            href={CONSULTATION_URL || undefined}
            role={CONSULTATION_URL ? undefined : 'link'}
            tabIndex={0}
            aria-disabled={!CONSULTATION_URL || undefined}
            {...ctaHoverEvents}
            className="contact-button contact-secondary"
          >
            1:1 Consultation
          </a>
        </div>
      </div>
    </section>
  )
}
