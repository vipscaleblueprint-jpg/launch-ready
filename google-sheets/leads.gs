/*
 * Saves the booking pop-up's name + email form to this Google Sheet.
 *
 * Setup:
 *   1. In the sheet: Extensions > Apps Script. Replace everything with this file and save.
 *   2. Deploy > New deployment > Web app.
 *      Execute as: Me. Who has access: Anyone.
 *   3. Copy the web app URL (it ends in /exec) into LEADS_URL in src/leads.js.
 *
 * After editing this script, use Deploy > Manage deployments > Edit > New version,
 * which keeps the same URL.
 */
const SHEET_NAME = 'Leads'
const HEADERS = ['Date', 'Name', 'Email', 'Call type']

function doPost(e) {
  const lock = LockService.getScriptLock()
  try {
    lock.waitLock(20000)
    const lead = JSON.parse(e.postData.contents)
    const email = clean(lead.email, 254)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ ok: false, error: 'invalid email' })

    const book = SpreadsheetApp.getActiveSpreadsheet()
    const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME)
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS)
    sheet.appendRow([new Date(), asText(clean(lead.name, 120)), asText(email), asText(clean(lead.source, 80))])
    return reply({ ok: true })
  } catch (err) {
    return reply({ ok: false, error: String(err) })
  } finally {
    lock.releaseLock()
  }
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
