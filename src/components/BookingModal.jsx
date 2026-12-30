import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { closeBooking, getBooking, subscribe } from '../booking'
import useHistoryBack from '../hooks/useHistoryBack'
import { getLead, LEAD_STEP, markBooked, submitLead, withLead } from '../leads'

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

const FIELD =
  'mt-1.5 block w-full rounded-xl border border-black/20 bg-white px-4 py-3 text-base font-normal text-[#171717] outline-none transition-colors focus:border-brand-red focus:ring-2 focus:ring-brand-red/20'

// First step: who they are, saved even if they never pick a time.
function LeadForm({ source, onDone }) {
  const handleSubmit = (e) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const firstName = data.get('firstName').trim()
    const lastName = data.get('lastName').trim()
    const email = data.get('email').trim()
    const firstNameField = e.currentTarget.elements.namedItem('firstName')
    if (!firstName) {
      firstNameField.setCustomValidity('Please enter your first name.')
      firstNameField.reportValidity()
      return
    }
    submitLead({ firstName, lastName, email, source })
    onDone()
  }

  return (
    <div className="flex flex-1 overflow-y-auto px-6 py-10">
      <form onSubmit={handleSubmit} className="m-auto w-full max-w-[400px]">
        <h4 className="text-2xl font-black tracking-[-0.04em] text-[#171717] sm:text-3xl">First, who am I meeting?</h4>
        <p className="mt-2 text-sm text-[#555]">Then pick a time that works for you.</p>

        {/* Same fields as the calendar's own form, where the last name is optional too */}
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            First name
            <input
              name="firstName"
              type="text"
              autoComplete="given-name"
              maxLength={60}
              required
              onInput={(e) => e.currentTarget.setCustomValidity('')}
              className={FIELD}
            />
          </label>
          <label className="block text-sm font-semibold">
            Last name <span className="font-normal text-[#666]">(optional)</span>
            <input name="lastName" type="text" autoComplete="family-name" maxLength={60} className={FIELD} />
          </label>
        </div>
        <label className="mt-4 block text-sm font-semibold">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            pattern="[^@\s]+@[^@\s]+\.[^@\s]+"
            title="name@example.com"
            required
            className={FIELD}
          />
        </label>

        <button
          type="submit"
          className="mt-6 w-full cursor-pointer rounded-full bg-brand-red px-6 py-3.5 text-base font-bold text-white transition-colors hover:bg-brand-red-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
        >
          Choose a time
        </button>
        <p className="mt-4 text-center text-xs leading-relaxed text-[#666]">
          By continuing, you agree I may email you about your call and my services. You can opt out anytime.
        </p>
      </form>
    </div>
  )
}

function BookingSteps({ url, title }) {
  const [lead, setLead] = useState(getLead)
  if (LEAD_STEP && !lead) return <LeadForm source={title} onDone={() => setLead(getLead())} />
  return <BookingFrame url={withLead(url, lead)} title={title} />
}

export default function BookingModal() {
  const booking = useSyncExternalStore(subscribe, getBooking)
  const dialogRef = useRef(null)
  const navigatingRef = useRef(false)

  useHistoryBack(Boolean(booking), closeBooking, {
    id: 'booking-modal',
    shouldSkipBack: () => navigatingRef.current,
  })

  useEffect(() => {
    const dialog = dialogRef?.current
    if (!dialog) return
    if (booking && !dialog.open) {
      navigatingRef.current = false
      dialog.showModal()
    } else if (!booking && dialog.open) {
      dialog.close()
    }
  }, [booking])

  useEffect(() => {
    if (!booking) return
    const handleMessage = (event) => {
      const fromThankYouFrame =
        event.origin === window.location.origin && event.data?.type === 'LAUNCH_READY_BOOKING_SUCCESS'
      const fromLeadConnector =
        event.origin === 'https://api.leadconnectorhq.com' && isLeadConnectorBookingComplete(event.data)

      if (fromThankYouFrame || fromLeadConnector) {
        navigatingRef.current = true
        markBooked()
        closeBooking()
        window.location.assign('/thank-you')
      }
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [booking])

  return (
    <dialog
      ref={dialogRef}
      onClose={closeBooking}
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
                {booking?.title ?? 'Book a Call'}
              </h3>
            </div>
            <div className="shrink-0">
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

          {booking && <BookingSteps key={booking.url} url={booking.url} title={booking.title} />}
        </div>
      </div>
    </dialog>
  )
}
