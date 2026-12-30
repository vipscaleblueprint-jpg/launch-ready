import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { closeBooking, getBooking, subscribe } from '../booking'
import portrait from '../assets/booking-portrait.webp'
import { ALT } from '../seo/content'
import useHistoryBack from '../hooks/useHistoryBack'
import { getLead, LEAD_STEP, markBooked, submitLead, trackLead, withLead } from '../leads'

const BOOKING_COMPLETE_EVENTS = new Set([
  'msgsndr-booking-complete',
  'booking-complete',
  'booking_complete',
  'appointment_booked',
  'appointment-booked',
])

// The calendar announces the contact it just saved from its form.
function isLeadConnectorFormSubmitted(data) {
  return Array.isArray(data) && data[0] === 'set-sticky-contacts' && data[1] === '_ud'
}

function submittedEmail(data) {
  try {
    const { email } = JSON.parse(data[2])
    return typeof email === 'string' ? email : ''
  } catch {
    return ''
  }
}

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
 * On wide screens the calendar's page is always 782px tall: blank space, then a
 * card of a fixed 700px that scrolls inside. Shown as is, the page scrolled a
 * little too, next to the card's own scrollbar. So only the card is shown,
 * scaled down a touch where it wouldn't fit. Narrower than CARD.minWidth, the
 * calendar stacks into one long page, which just scrolls.
 */
const CARD = { page: 782, top: 65, height: 700, minWidth: 1024 }
const STACKED_BELOW = 900 // px of pop-up: too narrow to scale the card into
const MIN_SCALE = 0.72

function useCardScale(ref) {
  const [scale, setScale] = useState(null) // null: stacked
  useLayoutEffect(() => {
    const box = ref.current
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = box
      setScale(
        width < STACKED_BELOW
          ? null
          : Math.max(MIN_SCALE, Math.min(1, width / CARD.minWidth, height / CARD.height)),
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => observer.disconnect()
  }, [ref])
  return scale
}

/*
 * The LeadConnector booking widget, inline on the page instead of in a
 * separate browser tab.
 */
function BookingFrame({ url, title }) {
  const [loaded, setLoaded] = useState(false)
  const boxRef = useRef(null)
  const scale = useCardScale(boxRef)

  return (
    <div ref={boxRef} className="booking-step relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-white">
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
      <div className="relative overflow-hidden" style={{ height: scale ? CARD.height * scale : '100%' }}>
        <iframe
          src={url}
          title={title}
          onLoad={() => setLoaded(true)}
          allow="payment"
          // The extra 2px push the card's own side borders out of view.
          style={
            scale
              ? {
                  position: 'absolute',
                  top: -CARD.top * scale,
                  left: -scale,
                  width: `calc(${100 / scale}% + 2px)`,
                  height: CARD.page,
                  transform: `scale(${scale})`,
                  transformOrigin: '0 0',
                }
              : { width: '100%', height: '100%' }
          }
          className={`block max-w-none border-0 transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
    </div>
  )
}

const FIELD =
  'mt-2 block w-full rounded-2xl border border-[#d9b9be] bg-white px-4 py-3.5 text-base font-normal text-[#171717] outline-none transition-[border-color,box-shadow] duration-200 hover:border-[#c98d96] focus:border-brand-red focus:ring-4 focus:ring-brand-red/15'

function CloseButton({ onClick, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close booking modal"
      className={`grid cursor-pointer place-items-center rounded-full transition-colors focus-visible:outline-2 ${className}`}
    >
      <svg className="size-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  )
}

function Title({ children, className = '' }) {
  return (
    <div className={`flex min-w-0 items-center gap-2.5 ${className}`}>
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-brand-red" />
      <h3 id="booking-modal-title" className="truncate text-sm font-bold tracking-[-0.01em] text-[#171717] sm:text-base">
        {children}
      </h3>
    </div>
  )
}

// First step: who they are, saved even if they never pick a time. The form
// beside Jenesia on the phone (above it on small screens).
function LeadForm({ source, lead, onDone, onClose }) {
  const firstNameRef = useRef(null)

  // Ready to type, except on touch screens, where the keyboard would cover it.
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const id = requestAnimationFrame(() => firstNameRef.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(id)
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const firstName = data.get('firstName').trim()
    const lastName = data.get('lastName').trim()
    const email = data.get('email').trim()
    if (!firstName) {
      firstNameRef.current.setCustomValidity('Please enter your first name.')
      firstNameRef.current.reportValidity()
      return
    }
    submitLead({ firstName, lastName, email, source })
    onDone()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:grid md:grid-cols-[1.12fr_1fr] md:overflow-hidden">
      <CloseButton
        onClick={onClose}
        className="absolute top-3.5 right-3.5 z-20 size-11 bg-white/90 text-[#3a0a12] shadow-[0_4px_16px_rgba(60,0,12,0.25)] hover:bg-white focus-visible:outline-offset-2 focus-visible:outline-white"
      />

      <div className="booking-photo relative h-[170px] shrink-0 overflow-hidden md:order-2 md:h-auto">
        <div aria-hidden="true" className="booking-mesh">
          <i />
          <i />
          <i />
          <i />
        </div>
        <p aria-hidden="true" className="booking-script font-smooth">
          let&rsquo;s <br className="md:hidden" />
          talk!
        </p>
        <img src={portrait} alt={ALT.telephone} width="1040" height="1418" className="booking-portrait" />
      </div>

      <div className="booking-paper flex flex-1 flex-col px-6 pt-5 pb-6 sm:px-10 md:min-h-0 md:overflow-y-auto md:px-12 md:py-[min(36px,4vh)] lg:px-16">
        <Title className="booking-rise">{source}</Title>

        <form onSubmit={handleSubmit} className="my-auto w-full pt-5 md:pt-6 md:pb-0">
          <h4 className="booking-rise text-[clamp(32px,min(4.4vw,6.4vh),56px)] leading-[0.95] font-black tracking-[-0.06em] text-balance text-[#222]">
            {lead ? 'Let’s fix your details' : 'First, who am I meeting?'}
          </h4>
          <p className="booking-rise mt-3 text-base text-[#5c4a4d] md:mt-4 md:text-lg">
            {lead ? 'Then it’s back to picking a time.' : 'Then pick a time that works for you.'}
          </p>

          {/* Same fields as the calendar's own form, where the last name is optional too */}
          <div className="booking-rise mt-5 grid gap-4 min-[380px]:grid-cols-2 min-[380px]:gap-3 sm:gap-4 md:mt-[min(36px,4vh)]">
            <label className="block text-sm font-semibold">
              First name
              <input
                ref={firstNameRef}
                name="firstName"
                type="text"
                autoComplete="given-name"
                defaultValue={lead?.firstName}
                maxLength={60}
                required
                onInput={(e) => e.currentTarget.setCustomValidity('')}
                className={FIELD}
              />
            </label>
            <label className="block text-sm font-semibold">
              Last name <span className="font-normal text-[#6b5a5d]">(optional)</span>
              <input
                name="lastName"
                type="text"
                autoComplete="family-name"
                defaultValue={lead?.lastName}
                maxLength={60}
                className={FIELD}
              />
            </label>
          </div>
          <label className="booking-rise mt-4 block text-sm font-semibold md:mt-5">
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={lead?.email}
              maxLength={254}
              pattern="[^@\s]+@[^@\s]+\.[^@\s]+"
              title="name@example.com"
              required
              className={FIELD}
            />
          </label>

          <div className="booking-rise mt-6 md:mt-[min(32px,3.6vh)]">
            <button
              type="submit"
              className="group flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-brand-red px-6 py-4 text-lg font-bold tracking-[-0.02em] text-white shadow-[0_12px_28px_-10px_rgba(214,40,57,0.7)] transition-[background-color,scale] duration-200 hover:bg-brand-red-dark active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-red"
            >
              Choose a time
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5 transition-transform duration-200 group-hover:translate-x-1"
              >
                <path d="M4 12h15m-6.5-7 7 7-7 7" />
              </svg>
            </button>
            <p className="mt-4 text-xs leading-relaxed text-pretty text-[#6b5a5d]">
              By continuing, you agree I may email you about your call and my services. You can opt out anytime.
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}

function BookingSteps({ url, title, onClose }) {
  const [lead, setLead] = useState(getLead)
  const [editing, setEditing] = useState(false)
  if (LEAD_STEP && (!lead || editing)) {
    const done = () => {
      setLead(getLead())
      setEditing(false)
    }
    return <LeadForm source={title} lead={lead} onDone={done} onClose={onClose} />
  }
  return (
    <>
      <div className="flex shrink-0 items-center gap-2 border-b border-black/8 px-5 py-2.5 sm:px-6">
        <Title className="mr-auto">{title}</Title>
        {lead && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-brand-red-dark transition-colors hover:bg-brand-red/10 focus-visible:outline-2 focus-visible:outline-brand-red"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <path d="M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4" />
            </svg>
            Edit details
          </button>
        )}
        <CloseButton
          onClick={onClose}
          className="size-10 shrink-0 text-[#444] hover:bg-black/6 hover:text-[#111] focus-visible:outline-brand-red"
        />
      </div>
      <BookingFrame url={withLead(url, lead)} title={title} />
    </>
  )
}

const CLOSE_MS = 260 // the closing transition in index.css, plus a little

export default function BookingModal() {
  const booking = useSyncExternalStore(subscribe, getBooking)
  const dialogRef = useRef(null)
  const navigatingRef = useRef(false)
  // What was open stays in place while the pop-up shrinks away.
  const [last, setLast] = useState(null)
  const shown = booking ?? last
  useEffect(() => {
    if (!booking) return
    return () => {
      setLast(booking)
      setTimeout(() => setLast((now) => (now === booking ? null : now)), CLOSE_MS)
    }
  }, [booking])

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
      const leadConnector = event.origin === 'https://api.leadconnectorhq.com'
      const fromLeadConnector = leadConnector && isLeadConnectorBookingComplete(event.data)
      if (leadConnector && isLeadConnectorFormSubmitted(event.data)) {
        trackLead(booking.title, submittedEmail(event.data))
      }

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
      style={
        shown && {
          '--from-x': `${shown.from.x - window.innerWidth / 2}px`,
          '--from-y': `${shown.from.y - window.innerHeight / 2}px`,
        }
      }
      className="booking-dialog fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden overscroll-contain bg-transparent p-0 text-left backdrop:bg-[#222]/70 backdrop:backdrop-blur-[4px]"
    >
      <div
        className="flex h-full items-center justify-center"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogRef.current?.close()
        }}
      >
        <div className="booking-panel relative flex h-[min(92dvh,800px)] w-[min(1100px,94vw)] min-[960px]:h-[min(94dvh,761px)] flex-col overflow-hidden rounded-[24px] bg-white text-[#171717] shadow-2xl">
          {shown && (
            <BookingSteps key={shown.url} url={shown.url} title={shown.title} onClose={() => dialogRef.current?.close()} />
          )}
        </div>
      </div>
    </dialog>
  )
}
