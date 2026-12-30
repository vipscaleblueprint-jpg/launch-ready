import { trackPixel } from './metaPixel'

/*
 * Our own name + email step is switched off: the GoHighLevel calendar asks for
 * them first itself (Calendar > Form & confirmation > Widget order) and saves
 * the contact before a time is picked. Set to true to bring ours back; the
 * calendar's order should then go back to date first, or people are asked twice.
 */
const OWN_FORM = false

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
export const LEAD_STEP = OWN_FORM && (Boolean(LEADS_URL) || import.meta.env.DEV)

// Kept for the visit, so reopening the calendar doesn't ask (or count) again.
const KEY = 'launch-ready-lead'
let current = null
try {
  const saved = JSON.parse(sessionStorage.getItem(KEY))
  if (saved?.firstName) current = saved
} catch {
  // Storage blocked: remembered until the page reloads.
}
export const getLead = () => (LEAD_STEP ? current : null)

// A short code for an email, so a shared computer doesn't keep the address itself.
function scramble(text) {
  let hash = 5381
  for (const char of text) hash = (Math.imul(hash, 33) ^ char.codePointAt(0)) >>> 0
  return hash.toString(36)
}

// The ads' conversion: name and email given, in our form or the calendar's.
// Once per visit, so corrections and the booking itself don't count again, and
// once per email in this browser, so neither does a later visit or another tab.
const COUNTED = 'launch-ready-counted'
let counted = false
export function trackLead(source, email) {
  try {
    counted ||= sessionStorage.getItem(COUNTED) === '1'
    sessionStorage.setItem(COUNTED, '1')
    if (email) {
      const seen = JSON.parse(localStorage.getItem(COUNTED)) ?? []
      const code = scramble(email.trim().toLowerCase())
      if (seen.includes(code)) counted = true
      else localStorage.setItem(COUNTED, JSON.stringify([...seen, code]))
    }
  } catch {
    // Storage blocked: once per page load.
  }
  if (counted) return
  counted = true
  trackPixel('Schedule', { content_name: source, content_category: 'booking' })
}

// Also takes corrections ("Edit details"): `previousEmail` tells the script
// which lead this one replaces.
export function submitLead({ firstName, lastName, email, source }) {
  const previous = current
  if (
    previous?.email === email &&
    previous.firstName === firstName &&
    previous.lastName === lastName
  ) return
  current = { firstName, lastName, email }
  try {
    sessionStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Same as above.
  }

  trackLead(source, email)
  // `name` is for the first version of the script, which only knew full names.
  send({
    firstName,
    lastName,
    name: `${firstName} ${lastName}`.trim(),
    email,
    source,
    previousEmail: previous?.email,
  })
}

// They finished booking: found by the email from our form, in case they typed
// a different one in the calendar.
export function markBooked() {
  if (LEAD_STEP && current) send({ bookedEmail: current.email })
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
