import { lazy, Suspense, useRef, useState } from 'react'
import useMobile from './hooks/useMobile'
import BookingModal from './components/BookingModal'
import ThankYouPage from './components/ThankYouPage'

// Each visitor downloads only the layout their screen uses.
const DesktopApp = lazy(() => import('./DesktopApp'))
const MobileApp = lazy(() => import('./mobile/MobileApp'))

function isThankYouRoute() {
  if (typeof window === 'undefined') return false
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase()
  return path === '/thank-you' || new URLSearchParams(window.location.search).get('booked') === '1'
}

function App() {
  // The hero is a one-way intro: once the visitor moves on, there's no way back.
  const [activeSection, setActiveSection] = useState(0)
  // After the slide, the hero is removed and the page sits at x = 0 with no
  // transform (a page left translated by -100vw can show a sliver of
  // mis-sampled pixels at the screen edge while scrolling).
  const [settled, setSettled] = useState(false)
  const pageRef = useRef(null)
  const mobile = useMobile()

  if (isThankYouRoute()) {
    return <ThankYouPage />
  }

  const enterSite = () => {
    setActiveSection(1)
    // Hand keyboard scrolling (arrows, space, page down) to the page.
    pageRef.current?.focus({ preventScroll: true })
  }

  return (
    <>
      {/* Phones and portrait screens get their own layouts (src/mobile). A
          boundary each, so rotating the screen removes the old layout entirely
          while the other one's code arrives. */}
      {mobile ? (
        <Suspense key="mobile" fallback={null}>
          <MobileApp />
        </Suspense>
      ) : (
        <Suspense key="desktop" fallback={null}>
          <DesktopApp
            activeSection={activeSection}
            settled={settled}
            setSettled={setSettled}
            pageRef={pageRef}
            enterSite={enterSite}
          />
        </Suspense>
      )}
      {/* The calendar pop-up every "Let's talk" button opens, on both layouts */}
      <BookingModal />
    </>
  )
}

export default App
