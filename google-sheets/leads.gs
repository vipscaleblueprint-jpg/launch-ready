/*
 * Receives the booking pop-up's form. Each lead is saved to this Google Sheet
 * (the backup) and to GoHighLevel's contacts, tagged "started-booking". When
 * the visitor finishes booking, that tag is swapped for "booked". If they
 * correct their details, the new ones are saved as their own lead and the old
 * ones marked as replaced (tag: "replaced-email").
 *
 * Follow-up emails should only go to contacts that still have "started-booking".
 *
 * Setup:
 *   1. In the sheet: Extensions > Apps Script. Replace everything with this file and save.
 *   2. Project Settings (gear) > Script Properties: add GHL_TOKEN, a GoHighLevel
 *      Private Integration token that can view and edit contacts. Never put it in the code.
 *   3. Pick checkGhl in the toolbar, press Run and approve the permissions.
 *   4. Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy.
 *      This keeps the URL that LEADS_URL in src/leads.js points to.
 *      (First time: Deploy > New deployment > Web app, Execute as: Me, access: Anyone.)
 */
const SHEET_NAME = 'Leads'
const HEADERS = ['Date', 'Name', 'Email', 'Call type', 'Booked', 'GoHighLevel', 'Note']
const EMAIL_COL = 3
const BOOKED_COL = 5
const GHL_COL = 6
const NOTE_COL = 7

const GHL_API = 'https://services.leadconnectorhq.com'
const GHL_LOCATION = 'sWKCmJzYSqs1vCfvrTyR'
const TAG_STARTED = 'started-booking'
const TAG_BOOKED = 'booked'
const TAG_REPLACED = 'replaced-email'

function doPost(e) {
  const lock = LockService.getScriptLock()
  try {
    lock.waitLock(20000)
    const data = JSON.parse(e.postData.contents)
    return reply(data.bookedEmail ? saveBooked(data) : saveLead(data))
  } catch (err) {
    return reply({ ok: false, error: String(err) })
  } finally {
    lock.releaseLock()
  }
}

function saveLead(data) {
  const email = clean(data.email, 254).toLowerCase()
  if (!isEmail(email)) return { ok: false, error: 'invalid email' }
  const first = clean(data.firstName, 60)
  const last = clean(data.lastName, 60)
  const source = clean(data.source, 80)
  const previous = clean(data.previousEmail, 254).toLowerCase()

  // The sheet first, so a GoHighLevel problem never loses a lead.
  const sheet = getSheet()
  // A correction never edits the old row or contact: anyone can call this script.
  const oldRow = isEmail(previous) ? findRow(sheet, previous) : 0
  if (oldRow) sheet.getRange(oldRow, NOTE_COL).setValue('Replaced by a corrected entry')
  sheet.appendRow([new Date(), asText(`${first} ${last}`.trim()), asText(email), asText(source), '', '', ''])
  const row = sheet.getLastRow()

  const status = attempt(() => {
    const contact = { locationId: GHL_LOCATION, firstName: first, email, source: 'Launch Ready website' }
    if (last) contact.lastName = last
    const id = ghl('post', '/contacts/upsert', contact).contact.id
    // Added separately: tags sent with an upsert can replace the contact's others.
    ghl('post', `/contacts/${id}/tags`, { tags: [TAG_STARTED] })
    if (isEmail(previous) && previous !== email) finishLead(previous, TAG_REPLACED)
  })
  sheet.getRange(row, GHL_COL).setValue(status)
  return { ok: true, ghl: status }
}

// `bookedEmail` is what they typed in our form, even if they changed it in the calendar.
function saveBooked(data) {
  const email = clean(data.bookedEmail, 254).toLowerCase()
  if (!isEmail(email)) return { ok: false, error: 'invalid email' }

  const sheet = getSheet()
  const row = findRow(sheet, email)
  if (row) sheet.getRange(row, BOOKED_COL).setValue(new Date())

  return { ok: true, ghl: attempt(() => finishLead(email, TAG_BOOKED)) }
}

// Swap "started-booking" for `tag`, so the contact gets no follow-up.
function finishLead(email, tag) {
  const query = `locationId=${GHL_LOCATION}&email=${encodeURIComponent(email)}`
  const contact = ghl('get', `/contacts/search/duplicate?${query}`).contact
  if (!contact) throw new Error('contact not found')
  ghl('delete', `/contacts/${contact.id}/tags`, { tags: [TAG_STARTED] })
  ghl('post', `/contacts/${contact.id}/tags`, { tags: [tag] })
}

// The latest row with this email, or 0.
function findRow(sheet, email) {
  const emails = sheet.getRange(1, EMAIL_COL, sheet.getLastRow(), 1).getValues()
  for (let i = emails.length - 1; i > 0; i--) {
    if (String(emails[i][0]).toLowerCase() === email) return i + 1
  }
  return 0
}

// Run this once in the editor: it asks for the permissions and tests the token.
function checkGhl() {
  ghl('get', `/contacts/search/duplicate?locationId=${GHL_LOCATION}&email=test%40example.com`)
  console.log('GoHighLevel connected.')
}

function ghl(method, path, body) {
  const token = PropertiesService.getScriptProperties().getProperty('GHL_TOKEN')
  if (!token) throw new Error('GHL_TOKEN is missing from Script Properties')
  const options = {
    method,
    headers: { Authorization: `Bearer ${token.trim()}`, Version: '2021-07-28', Accept: 'application/json' },
    muteHttpExceptions: true,
  }
  if (body) {
    options.contentType = 'application/json'
    options.payload = JSON.stringify(body)
  }
  const res = UrlFetchApp.fetch(GHL_API + path, options)
  const code = res.getResponseCode()
  if (code < 200 || code > 299) throw new Error(`GoHighLevel ${code}: ${res.getContentText().slice(0, 200)}`)
  return JSON.parse(res.getContentText())
}

function attempt(work) {
  try {
    work()
    return 'saved'
  } catch (err) {
    console.error(err)
    return String(err)
  }
}

function getSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet()
  const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME)
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
  return sheet
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function clean(value, max) {
  return String(value || '').trim().slice(0, max)
}

// Anyone can submit the form: never let what they type run as a formula.
function asText(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON)
}
