import { useEffect, useRef, useState } from 'react'
import { getSnapshot, playMusic, stopMusic } from '../audio/heroMusic'
import BurningText from './BurningText'
import FireCanvas from './FireCanvas'
import useInView from '../hooks/useInView'
import useMagnet from '../hooks/useMagnet'
import { CONSULTATION_URL, HIRE_URL, openBooking } from '../booking'
import { ALT } from '../seo/content'

const BUTTON_MAGNET = { padding: 100, strength: 8, stiffness: 170, damping: 16, tilt: 6 }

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

  // With the sound switched on, paused music plays while a button is hovered.
  const startedByHover = useRef(false)
  const stopTimer = useRef(0)
  useEffect(() => () => clearTimeout(stopTimer.current), [])

  const burning = inView && pageVisible && hovered
  const animated = burning && motionAllowed
  const ctaHoverEvents = {
    onMouseEnter: () => {
      clearTimeout(stopTimer.current)
      setHovered(true)
      const { soundOn, playing } = getSnapshot()
      if (soundOn && !playing) {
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

  // Opening the calendar ends the hover effects (and the hover's music).
  const book = (e, url, title) => {
    openBooking(e, url, title)
    if (!e.defaultPrevented) return // opened in a new tab instead
    clearTimeout(stopTimer.current)
    setHovered(false)
    if (startedByHover.current) {
      stopMusic()
      startedByHover.current = false
    }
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
      <img loading="lazy"
        src="/hero-portrait-contact.webp"
        alt={ALT.heroShades}
        className="contact-portrait"
        data-beating={animated || undefined}
        decoding="sync"
      />
      <div className="contact-copy">
        <p className="contact-logo font-bestie">Launch Ready!</p>
        <p className="contact-role">Funnel Builder · AI Creatives Designer</p>
        <h2 id="contact-heading" className="contact-heading">
          <span>So, What’s</span>
          <span className="contact-heading-last">
            <span className="contact-stopping font-bestie">
              {motionAllowed ? (
                <BurningText
                  burning={animated}
                  className="bg-gradient-to-br from-[#fbc4cb] via-[#e4495c] via-45% to-[#d72638] bg-clip-text text-transparent"
                  style={{ padding: 'var(--contact-script-top) var(--contact-script-side) var(--contact-script-bottom)' }}
                >
                  Stopping
                </BurningText>
              ) : 'Stopping'}
            </span> Us?
          </span>
        </h2>
        <div className="contact-actions">
          <a
            ref={hireRef}
            href={HIRE_URL}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => book(e, HIRE_URL, 'Hire Me — Book a Call')}
            {...ctaHoverEvents}
            className="contact-button contact-primary cta-ring"
          >
            HIRE ME. LET’S TALK
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15m-6.5-7 7 7-7 7" /></svg>
          </a>
          <a
            ref={consultationRef}
            href={CONSULTATION_URL}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => book(e, CONSULTATION_URL, '1:1 Private Consultation')}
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
