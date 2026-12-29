import proofRow from '../assets/testimonials-proof.webp'
import { useEffect, useRef, useState } from 'react'
import useInView from '../hooks/useInView'
import { m } from './units'
import FaqSection from '../components/FaqSection'
import { TESTIMONIALS } from '../components/testimonialData'
import { ALT } from '../seo/content'

/*
 * Phone versions of the FAQ and the testimonials, on the same pale gradient
 * background as desktop. The FAQ is the desktop one (resized in mobile.css);
 * the testimonials are a swipeable row of cards whose lower half is lost in
 * the desktop's blur; a tap centers the card and lifts it out of the blur.
 */

const TILTS = [-1.6, 1.2, -0.8, 1.8, -1.2]
const CARD_WIDTH = m(300)
// Card sizes: `m` units, scaled up on tall screens where the cards are taller
const k = (n) => `calc(${n} * var(--k))`

function distanceFromCenter(track, slot) {
  const row = track.getBoundingClientRect()
  const card = slot.getBoundingClientRect()
  return card.left + card.width / 2 - (row.left + row.width / 2)
}

export default function MobileFaqTestimonials() {
  return (
    <div className="faq-testimonials mobile-root" style={{ '--faq-ink': '#222222' }}>
      <div className="faq-gradient" aria-hidden="true" style={{ zIndex: -1 }} />
      <FaqSection />
      <Testimonials />
    </div>
  )
}

function Testimonials() {
  const [ref, inView] = useInView({ threshold: 0.15 })
  const [up, setUp] = useState(null) // the card lifted out of the blur
  const scrollTimer = useRef(null)

  useEffect(() => () => window.clearTimeout(scrollTimer.current), [])

  const selectCard = (card, index) => {
    const slot = card.parentElement
    const track = slot.parentElement
    const distance = distanceFromCenter(track, slot)

    window.clearTimeout(scrollTimer.current)
    setUp((current) => current === index ? null : index)
    if (Math.abs(distance) <= 1) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollTo({ left: track.scrollLeft + distance, behavior: reducedMotion ? 'instant' : 'smooth' })
  }

  const handleScroll = ({ currentTarget: track }) => {
    if (up === null) return

    // Let tap-driven scrolling and swipe momentum settle before lowering a card.
    window.clearTimeout(scrollTimer.current)
    scrollTimer.current = window.setTimeout(() => {
      if (Math.abs(distanceFromCenter(track, track.children[up])) > 1) setUp(null)
    }, 160)
  }

  return (
    <section
      ref={ref}
      id="success"
      aria-labelledby="testimonials-heading"
      className="testimonials-m relative flex flex-col"
      style={{
        // At least a full screen, so the next section doesn't show under it
        minHeight: '100dvh',
        paddingTop: m(60),
        color: '#222',
        '--testi-avatar-size': m(34),
        '--u': m(1),
        '--k': 'clamp(var(--m), 100dvh / 730, var(--m) * 1.3)',
      }}
    >
      <header className="m-head text-center" style={{ paddingInline: m(18) }}>
        <h2
          id="testimonials-heading"
          className="relative isolate inline-block font-black uppercase"
          style={{ fontSize: 'var(--fs-title)', lineHeight: 1, letterSpacing: '-0.07em' }}
        >
          <span
            aria-hidden="true"
            className="font-smooth absolute -z-10 font-normal tracking-normal normal-case"
            style={{ left: m(-29), top: m(-22), fontSize: 'var(--fs-accent)', color: '#c77f87', rotate: '-11deg' }}
          >
            testimonials
          </span>
          Don&apos;t just take
          <br />
          my word for it<span aria-hidden="true" className="dot-square text-brand-red-dark" />
        </h2>
        <p style={{ marginTop: m(16), fontSize: 'var(--fs-lead)', lineHeight: 1.1, letterSpacing: '-0.045em' }}>
          These are people who were once looking for the same things you are. Take a look at what they have to say.
        </p>
        <div className="testi-proof" style={{ marginTop: m(18) }}>
          <img loading="lazy" decoding="async" src={proofRow} alt={ALT.creators} className="testi-proof-img" />
        </div>
      </header>

      <div className="relative flex grow flex-col">
        <ul
          aria-label="Client testimonials"
          className="no-scrollbar flex shrink-0 grow snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
          // The top padding is the room a card rises into (it overlaps the header).
          // On tall screens the cards grow to fill the spare height.
          style={{ marginTop: m(-46), paddingBlock: `${m(110)} ${m(34)}`, paddingInline: `max(0px, calc((100% - ${CARD_WIDTH}) / 2))`, gap: m(16) }}
          onScroll={handleScroll}
        >
          {TESTIMONIALS.map((card, i) => (
            <li
              key={card.name}
              className="testi-slot m-testi-slot flex snap-center shrink-0"
              data-in={inView || undefined}
              data-up={up === i || undefined}
              style={{ width: CARD_WIDTH, '--d': `${Math.min(i, 3) * 120}ms` }}
            >
              <figure
                tabIndex={0}
                className="m-testi-card relative flex w-full cursor-pointer flex-col bg-white text-[#222]"
                onClick={(event) => selectCard(event.currentTarget, i)}
                style={{
                  padding: `${k(20)} ${k(18)} ${k(16)}`,
                  borderRadius: k(14),
                  '--tilt': `${TILTS[i % TILTS.length]}deg`,
                  boxShadow: `0 ${k(-12)} ${k(30)} ${k(-8)} rgb(184 25 43 / 28%), 0 ${k(14)} ${k(30)} rgb(0 0 0 / 13%)`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 -translate-x-1/2"
                  style={{ top: k(-8), width: k(70), height: k(16), borderRadius: k(4), background: '#d62236' }}
                />
                <div className="flex items-start justify-between" style={{ gap: k(10) }}>
                  <figcaption className="flex items-center" style={{ gap: k(10) }}>
                    <span aria-hidden="true" className="shrink-0 rounded-full bg-white" style={{ padding: k(2), border: `${k(1)} solid #6f6f6f` }}>
                      <img src={card.avatar} alt={`Photo of ${card.name}`} width="120" height="120" fetchPriority="low" decoding="async" className="block rounded-full object-cover" style={{ width: k(28), height: k(28) }} />
                    </span>
                    <span style={{ lineHeight: 1.25 }}>
                      <strong className="block font-semibold" style={{ fontSize: k(12.5) }}>{card.name}</strong>
                      <span className="block text-[#777]" style={{ fontSize: k(10) }}>{card.role}</span>
                    </span>
                  </figcaption>
                  <span aria-label="5 out of 5 stars" style={{ marginTop: k(4), color: '#d62236', fontSize: k(10), letterSpacing: k(0.5) }}>★★★★★</span>
                </div>
                <blockquote style={{ marginTop: k(10), fontSize: k(11.5), lineHeight: 1.4, letterSpacing: '-0.01em' }}>
                  {card.quote}
                </blockquote>
                <ul className="mt-auto flex flex-wrap" style={{ gap: k(5), paddingTop: k(12) }} aria-label="Services">
                  {card.tags.map((tag) => (
                    <li key={tag} className="font-semibold" style={{ padding: `${k(3)} ${k(9)}`, borderRadius: k(99), background: '#f0efee', fontSize: k(9.5) }}>
                      {tag}
                    </li>
                  ))}
                </ul>
              </figure>
            </li>
          ))}
        </ul>
        <p className="relative z-11 text-center font-normal tracking-[0.2em] text-[#222222]" style={{ paddingBottom: m(16), fontSize: m(9.5) }}>
          tap a card to read
        </p>
        {/* Starts part-way down the cards, however tall they are */}
        <div aria-hidden="true" className="testi-fog" style={{ top: `calc(${m(64)} + ${k(190)})` }}>
          <i /><i /><i /><i /><i />
        </div>
      </div>
    </section>
  )
}
