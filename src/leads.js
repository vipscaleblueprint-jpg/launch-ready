import { trackPixel } from './metaPixel'

/*
 * The name + email step shown before the calendar. Each lead goes to
 * GoHighLevel's contacts and a Google Sheet, so people who leave without
 * booking can still be emailed.
 *
 * LEADS_URL is the Apps Script web app that does it (see google-sheets/leads.gs).
 * While it's empty, the live site skips the step and opens the calendar
 * directly; the dev server still shows it, without saving anything.
 */
const LEADS_URL =
  'https://script.google.com/macros/s/AKfycbztUds8dhVU_3vVDCyXHe79lvAQHWXNN6BXmq8NJZr4vi6qBudh5JTCUqUz5phgsKvP/exec'
export const LEAD_STEP = Boolean(LEADS_URL) || import.meta.env.DEV

// Kept for the visit, so reopening the calendar doesn't ask (or count) again.
const KEY = 'launch-ready-lead'
let current = null
try {
  const saved = JSON.parse(sessionStorage.getItem(KEY))
  if (saved?.firstName) current = saved
} catch {
  // Storage blocked: remembered until the page reloads.
}
export const getLead = () => current

export function submitLead({ firstName, lastName, email, source }) {
  current = { firstName, lastName, email }
  try {
    sessionStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Same as above.
  }

  trackPixel('Lead', { content_name: source, content_category: 'booking' })
  // `name` is for the first version of the script, which only knew full names.
  send({ firstName, lastName, name: `${firstName} ${lastName}`.trim(), email, source })
}

// They finished booking: found by the email from our form, in case they typed
// a different one in the calendar.
export function markBooked() {
  if (current) send({ bookedEmail: current.email })
}

// Not awaited: a slow or failed save must never keep someone from booking.
// Sent as plain text because Apps Script can't answer a CORS preflight, and
// kept alive because the page may be on its way to /thank-you.
function send(data) {
  if (!LEADS_URL) {
    console.warn('LEADS_URL is empty: nothing was saved.')
    return
  }
  fetch(LEADS_URL, { method: 'POST', body: JSON.stringify(data), keepalive: true })
    .then((res) => res.json())
    .then((res) => {
      if (!res.ok) throw new Error(res.error)
    })
    .catch((err) => console.warn('Lead not saved:', err))
}

// The calendar's address with the visitor's details filled in.
export function withLead(url, lead) {
  if (!lead) return url
  const details = { first_name: lead.firstName, last_name: lead.lastName, email: lead.email }
  const query = Object.entries(details)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
  return `${url}?${query.join('&')}`
}
