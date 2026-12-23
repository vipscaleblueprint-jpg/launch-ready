import { useEffect, useRef } from 'react'
import { trackPixel } from '../metaPixel'

/*
 * Post-booking Thank You page.
 * Rendered at `/thank-you` (and inside <BookingModal /> upon booking completion).
 * Fires the Meta Pixel `Schedule` conversion event once on display.
 */
export default function ThankYouPage({ inModal = false }) {
  const tracked = useRef(false)

  useEffect(() => {
    if (!inModal) {
      document.title = 'Thank You! — Launch Ready!'
    }

    // If LeadConnector redirected the BookingModal iframe to `/thank-you`,
    // notify the parent modal so it can display the thank-you view directly
    // without double-firing the pixel event.
    if (!inModal && window.self !== window.top) {
      try {
        if (window.parent.location.origin === window.location.origin) {
          window.parent.postMessage({ type: 'LAUNCH_READY_BOOKING_SUCCESS' }, window.location.origin)
          return
        }
      } catch {
        // Cross-origin parent frame; fall through and render standalone.
      }
    }

    if (!tracked.current) {
      tracked.current = true
      trackPixel('Schedule', {
        content_name: 'Booking Confirmed',
        content_category: 'booking',
      })
    }
  }, [inModal])

  return (
    <main
      className={`thank-you-page relative flex w-full flex-col items-center justify-center overflow-hidden bg-white px-6 text-center select-none ${
        inModal ? 'h-full min-h-full py-10' : 'min-h-dvh py-16'
      }`}
    >
      {/* Subtle center-faded grid lines */}
      <div className="thank-you-grid pointer-events-none absolute inset-0" aria-hidden="true" />

      {/* Soft #b64e4d side shadows / edge glows */}
      <div className="thank-you-glow pointer-events-none absolute inset-0" aria-hidden="true" />

      <div
        className="relative z-10 mx-auto flex w-full max-w-[820px] flex-col items-center"
        style={{ '--ty-title': 'clamp(30px, 5.35vw, 82px)' }}
      >
        <div className="relative inline-block">
          <span
            aria-hidden="true"
            className="font-smooth pointer-events-none absolute -top-[calc(var(--ty-title)*0.04)] left-0 z-0 origin-bottom-left -rotate-[10deg] whitespace-nowrap text-[length:calc(var(--ty-title)*0.72)] leading-none font-normal text-[#b64e4d]/75"
          >
            thank you!
          </span>

          <h1 className="relative z-10 font-sans text-[length:var(--ty-title)] leading-[0.94] font-black tracking-[-0.06em] text-[#1a1a1a] uppercase">
            <span className="block">THANKS FOR</span>
            <span className="block">
              BOOKING WITH ME<span className="text-[#b64e4d]">.</span>
            </span>
          </h1>
        </div>

        <p className="mt-5 max-w-[34em] font-sans text-[clamp(14px,1.38vw,21px)] leading-[1.42] font-normal tracking-[-0.015em] text-[#222222] select-text sm:mt-6">
          I’m so excited for our interview and eager to meet you!
          <br className="hidden sm:inline" />{' '}
          I can’t wait to hear about your business and how
          <br className="hidden sm:inline" />{' '}
          I can help take some things off your plate.
        </p>

        <div className="mt-1 flex w-full max-w-[600px] justify-end pr-[4%] sm:mt-2 sm:pr-[6%]">
          <p className="font-smooth -rotate-[8deg] text-[length:calc(var(--ty-title)*0.62)] leading-none font-normal text-[#b64e4d]">
            xoxo.jen
          </p>
        </div>
      </div>
    </main>
  )
}
