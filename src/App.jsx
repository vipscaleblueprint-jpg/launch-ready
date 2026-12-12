import { useRef, useState } from 'react'
import GuessSection from './components/GuessSection'
import Lyrics from './components/Lyrics'
import MusicPlayer from './components/MusicPlayer'
import LetsTalkButton from './components/LetsTalkButton'
import HeroSection from './components/HeroSection'
import HonestSection from './components/HonestSection'
import PerfectFitBand from './components/PerfectFitBand'
import PlateSection from './components/PlateSection'
import PortfolioSection from './components/PortfolioSection'
import ProofSection from './components/ProofSection'
import StepsSection from './components/StepsSection'
import LaunchPlanSection from './components/LaunchPlanSection'
import WorksSection from './components/WorksSection'
import ContactSection from './components/ContactSection'

function App() {
  // The hero is a one-way intro: once the visitor moves on, there's no way back.
  const [activeSection, setActiveSection] = useState(0)
  // After the slide, the hero is removed and the page sits at x = 0 with no
  // transform (a page left translated by -100vw can show a sliver of
  // mis-sampled pixels at the screen edge while scrolling).
  const [settled, setSettled] = useState(false)
  const pageRef = useRef(null)

  const enterSite = () => {
    setActiveSection(1)
    // Hand keyboard scrolling (arrows, space, page down) to the page.
    pageRef.current?.focus({ preventScroll: true })
  }

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-white">
      <div
        className={
          settled
            ? 'flex h-full w-screen'
            : 'flex h-full w-[200vw] transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform'
        }
        style={
          settled
            ? undefined
            : { transform: `translate3d(-${activeSection * 100}vw, 0, 0)` }
        }
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && activeSection === 1) setSettled(true)
        }}
      >
        {!settled && <HeroSection onViewPortfolio={enterSite} />}

        {/* The rest of the site scrolls vertically. Sections size themselves
            from this panel's width (container query units). */}
        <div
          ref={pageRef}
          tabIndex={-1}
          className="no-scrollbar h-full w-screen shrink-0 overflow-x-hidden overflow-y-auto outline-none [container-type:inline-size]"
        >
          <PortfolioSection active={activeSection === 1} />
          {/* One dark stage behind these sections so the glow flows across them */}
          <div className="intro-stage">
            <PerfectFitBand />
            <ProofSection />
            <HonestSection />
            <PlateSection />
          </div>
          <GuessSection />
          <StepsSection />
          <LaunchPlanSection />
          <WorksSection />
          <ContactSection />
        </div>
      </div>

      {/* Sticky "Let's talk" pill: portfolio only; hides while scrolling, pops back on pause */}
      {activeSection === 1 && <LetsTalkButton />}
      {/* Appears once the visitor enters the site; the hero's music carries on */}
      <MusicPlayer />
      <Lyrics />
    </main>
  )
}

export default App
