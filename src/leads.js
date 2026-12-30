import { trackPixel } from './metaPixel'

/*
 * The name + email step shown before the calendar. Each lead goes to a Google
 * Sheet, so people who leave without booking can still be emailed.
 *
 * LEADS_URL is the sheet's Apps Script web app (see google-sheets/leads.gs).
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
  current = JSON.parse(sessionStorage.getItem(KEY))
} catch {
  // Storage blocked: remembered until the page reloads.
}
export const getLead = () => current

export function submitLead({ name, email, source }) {
  current = { name, email }
  try {
    sessionStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Same as above.
  }

  trackPixel('Lead', { content_name: source, content_category: 'booking' })

  if (!LEADS_URL) {
    console.warn('LEADS_URL is empty: this lead was not saved.')
    return
  }
  // Not awaited: a slow or failed save must never keep someone from booking.
  // Sent as plain text because Apps Script can't answer a CORS preflight.
  fetch(LEADS_URL, {
    method: 'POST',
    body: JSON.stringify({ name, email, source }),
    keepalive: true,
  })
    .then((res) => res.json())
    .then((res) => {
      if (!res.ok) throw new Error(res.error)
    })
    .catch((err) => console.warn('Lead not saved:', err))
}

// The calendar's address with the visitor's details filled in.
export function withLead(url, lead) {
  if (!lead) return url
  const [first, ...rest] = lead.name.split(/\s+/)
  const details = { full_name: lead.name, first_name: first, last_name: rest.join(' '), email: lead.email }
  const query = Object.entries(details)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
  return `${url}?${query.join('&')}`
}
