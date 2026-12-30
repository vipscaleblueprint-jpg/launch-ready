import { trackPixel } from './metaPixel.js'

/*
 * The calendar pop-up: every "Let's talk" / "Hire me" button opens it. One
 * <BookingModal /> (in App) shows whatever is set here.
 *
 *   <a href={HIRE_URL} target="_blank" rel="noreferrer" onClick={bookCall}>
 */
export const HIRE_URL = 'https://api.leadconnectorhq.com/widget/booking/nz8NI6t9QtGbIHRUxngu'
export const CONSULTATION_URL = 'https://api.leadconnectorhq.com/widget/booking/Ks5zbhNm9rIxqTHmR2MU'

let booking = null // { url, title, from } while the pop-up is open
const listeners = new Set()
const set = (next) => {
  booking = next
  listeners.forEach((listener) => listener())
}

export const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const getBooking = () => booking
export const closeBooking = () => set(null)

export function openBooking(e, url, title) {
  trackPixel('Contact', {
    content_name: title,
    content_category: url === CONSULTATION_URL ? 'consultation' : 'hire',
  })

  // Cmd/Ctrl/Shift/middle-click still open the calendar in a new tab.
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
  e.preventDefault()
  // Closing a dialog gives focus back to whatever had it: after a tap or click
  // that would leave the button looking hovered (keyboard users keep it).
  if (e.detail) e.currentTarget.blur()
  // The pop-up grows out of the button that opened it.
  const rect = e.currentTarget.getBoundingClientRect()
  const from = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  set({ url, title, from })
}

export const bookCall = (e) => openBooking(e, HIRE_URL, 'Hire Me — Book a Call')
