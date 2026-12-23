import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { closeBooking, getBooking, subscribe } from '../booking'
import { trackCustomPixel } from '../metaPixel'
import ThankYouPage from './ThankYouPage'

const BOOKING_COMPLETE_EVENTS = new Set([
  'msgsndr-booking-complete',
  'booking-complete',
  'booking_complete',
  'appointment_booked',
  'appointment-booked',
])

function isLeadConnectorBookingComplete(data) {
  if (!data) return false
  if (typeof data === 'string') {
    const lower = data.toLowerCase()
    return [...BOOKING_COMPLETE_EVENTS].some((evt) => lower.includes(evt))
  }
  if (Array.isArray(data)) {
    return data.some((item) => typeof item === 'string' && BOOKING_COMPLETE_EVENTS.has(item.toLowerCase()))
  }
  if (typeof data === 'object') {
    const candidate = data.type ?? data.event ?? data.action ?? data.message
    return typeof candidate === 'string' && BOOKING_COMPLETE_EVENTS.has(candidate.toLowerCase())
  }
  return false
}

/*
 * Modal dialog displaying a LeadConnector booking widget inline on the page
 * instead of navigating to a separate browser tab.
 */
function BookingFrame({ url, title }) {
  const [loaded, setLoaded] = useState(false)

  return (
    <div className="relative flex-1 overflow-hidden bg-white">
      {!loaded && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-sm font-medium text-[#555]"
          aria-live="polite"
        >
          <span
            aria-hidden="true"
            className="size-7 animate-spin rounded-full border-2 border-[#e5e7eb] border-t-[#d72638]"
          />
          <span>Loading calendar…</span>
        </div>
      )}
      <iframe
        src={url}
        title={title}
        onLoad={() => setLoaded(true)}
        allow="payment"
        className={`block size-full border-0 transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  )
}

export default function BookingModal() {
  const booking = useSyncExternalStore(subscribe, getBooking)
  const [completedUrl, setCompletedUrl] = useState(null)
  const dialogRef = useRef(null)
  const completed = Boolean(booking && completedUrl === booking.url)

  useEffect(() => {
    const dialog = dialogRef?.current
    if (!dialog) return
    if (booking && !dialog.open) {
      dialog.showModal()
    } else if (!booking && dialog.open) {
      dialog.close()
    }
  }, [booking])

  useEffect(() => {
    if (!booking) return
    const handleMessage = (event) => {
      if (event.origin === window.location.origin && event.data?.type === 'LAUNCH_READY_BOOKING_SUCCESS') {
        setCompletedUrl(booking.url)
        return
      }
      if (event.origin === 'https://api.leadconnectorhq.com' && isLeadConnectorBookingComplete(event.data)) {
        setCompletedUrl(booking.url)
      }
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [booking])

  const handleClose = () => {
    setCompletedUrl(null)
    closeBooking()
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      aria-labelledby="booking-modal-title"
      className="case-dialog fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-transparent p-0 text-left backdrop:bg-[#222]/70 backdrop:backdrop-blur-[4px]"
    >
      <div
        className="flex min-h-full items-center justify-center p-4 sm:p-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogRef.current?.close()
        }}
      >
        <div className="flex h-[min(88dvh,820px)] w-[min(1060px,94vw)] flex-col overflow-hidden rounded-[20px] bg-white text-[#171717] shadow-2xl">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-black/8 px-5 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-brand-red" />
              <h3 id="booking-modal-title" className="truncate text-sm font-bold tracking-[-0.01em] text-[#171717] sm:text-base">
                {completed ? 'Booking Confirmed' : (booking?.title ?? 'Book a Call')}
              </h3>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {booking?.url && !completed && (
                <a
                  href={booking.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() =>
                    trackCustomPixel('BookingOpenNewTab', {
                      content_name: booking.title,
                    })
                  }
                  className="text-xs font-medium text-[#666] underline decoration-black/20 underline-offset-2 transition-colors hover:text-[#171717]"
                >
                  Open in new tab ↗
                </a>
              )}
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close booking modal"
                className="grid size-8 cursor-pointer place-items-center rounded-full text-[#444] transition-colors hover:bg-black/6 hover:text-[#111] focus-visible:outline-2 focus-visible:outline-brand-red"
              >
                <svg className="size-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
          </div>

          {booking &&
            (completed ? (
              <div className="relative flex-1 overflow-y-auto">
                <ThankYouPage inModal />
              </div>
            ) : (
              <BookingFrame key={booking.url} url={booking.url} title={booking.title} />
            ))}
        </div>
      </div>
    </dialog>
  )
}
