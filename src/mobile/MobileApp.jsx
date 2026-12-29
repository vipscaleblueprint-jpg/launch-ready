import { useEffect, useRef, useState } from 'react'
import Lyrics from '../components/Lyrics'
import MusicPlayer from '../components/MusicPlayer'
import LetsTalkButton from '../components/LetsTalkButton'
import MobileHero from './MobileHero'
import MobilePortfolio from './MobilePortfolio'
import MobileBand from './MobileBand'
import MobileProof from './MobileProof'
import MobileHonest from './MobileHonest'
import MobilePlate from './MobilePlate'
import MobileWorks from './MobileWorks'
import MobileFaqTestimonials from './MobileFaqTestimonials'
import LaunchPlanSection from '../components/LaunchPlanSection'
import ContactSection from '../components/ContactSection'
import BookingModal from '../components/BookingModal'
import './mobile.css'

/*
 * The phone version of the whole page (see App.jsx, which picks it on small
 * portrait screens). Same story as desktop, but the site replaces the hero
 * straight away (no slide or fade), then scrolls vertically.
 */
export default function MobileApp() {
  // The hero is a one-way intro: it's removed as soon as the visitor moves on,
  // so none of it can linger over the page.
  const [entered, setEntered] = useState(false)
  const pageRef = useRef(null)

  const enterSite = () => setEntered(true)
  useEffect(() => {
    if (entered) pageRef.current?.focus({ preventScroll: true })
  }, [entered])

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-white">
      <div className="relative h-full w-full">
        {!entered && (
          <div className="absolute inset-0">
            <MobileHero onViewPortfolio={enterSite} />
          </div>
        )}
        {/* Laid out (but unseen) behind the hero, so it's ready to show at once */}
        <div
          ref={pageRef}
          tabIndex={-1}
          className="no-scrollbar absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-y-contain snap-y snap-proximity outline-none motion-safe:scroll-smooth [container-type:inline-size]"
          inert={!entered}
          style={entered ? undefined : { opacity: 0, pointerEvents: 'none' }}
        >
          <MobilePortfolio active={entered} />
          <div className="m-stage">
            <MobileBand />
            <MobileProof />
            <MobileHonest />
            <MobilePlate />
          </div>
          <MobileWorks />
          <LaunchPlanSection />
          <MobileFaqTestimonials />
          <ContactSection />
        </div>
      </div>

      {entered && <LetsTalkButton />}
      <MusicPlayer />
      <BookingModal />
      <Lyrics />
    </main>
  )
}
