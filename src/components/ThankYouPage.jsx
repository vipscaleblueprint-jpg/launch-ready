import { useEffect, useRef } from 'react'
import { trackPixel } from '../metaPixel'
import RibbonGradient from './RibbonGradient'

/*
 * Post-booking Thank You page rendered at `/thank-you`.
 * Fires the Meta Pixel `Schedule` conversion event once on display.
 */
export default function ThankYouPage() {
  const tracked = useRef(false)

  useEffect(() => {
    document.title = 'Thank You! — Launch Ready!'

    // If LeadConnector redirected the BookingModal iframe to `/thank-you`,
    // break out of the modal and navigate the top-level page to `/thank-you`
    // so the Schedule event fires once on the full page.
    if (window.self !== window.top) {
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
  }, [])

  return (
    <main className="thank-you-page relative isolate flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden px-6 py-16 text-center text-[#222222] select-none">
      {/* Same backdrop as Case Studies: drifting pink ribbons and the fading grid */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <RibbonGradient className="works-blobs thank-you-blobs" />
        <div className="thank-you-grid" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1100px] flex-col items-center">
        <h1 className="works-title relative inline-block leading-[0.93] font-black tracking-[-0.07em] uppercase">
          <span
            aria-hidden="true"
            className="font-smooth absolute top-[0.4em] left-[-0.87em] -z-1 origin-left [transform:rotate(-13deg)_scaleX(0.72)] text-[length:var(--fs-accent)] leading-none font-normal tracking-normal whitespace-nowrap text-[#ca8c94] normal-case"
          >
            thank you!
          </span>
          Thanks for
          <br />
          booking with me<span aria-hidden="true" className="dot-square text-brand-red-dark" />
        </h1>

        <p className="works-sub mt-[1.2em] max-w-[34em] leading-[1.12] tracking-[-0.04em] select-text">
          I&rsquo;m so excited for our interview and eager to meet you!
          <br className="hidden sm:inline" />{' '}
          I can&rsquo;t wait to hear about your business and how
          <br className="hidden sm:inline" />{' '}
          I can help take some things off your plate.
        </p>

        <div className="mt-2 flex w-full max-w-[600px] justify-end pr-[4%] sm:pr-[6%]">
          <p className="font-smooth -rotate-[8deg] text-[length:var(--fs-accent)] leading-none font-normal text-[#ca8c94]">
            xoxo.jen
          </p>
        </div>

        <a
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#e3293d] px-7 py-3.5 text-[15px] font-extrabold tracking-[-0.02em] text-white uppercase shadow-[0_8px_22px_rgba(0,0,0,0.18)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e3293d]"
        >
          <span aria-hidden="true">&larr;</span>
          Back to home
        </a>
      </div>
    </main>
  )
}
