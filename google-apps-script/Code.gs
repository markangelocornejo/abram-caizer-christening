/**
 * Google Apps Script backend for Abram Caizer's Christening RSVP form.
 *
 * Setup:
 * 1. Create a new Google Sheet (e.g., "Abram Caizer Christening RSVPs").
 * 2. Open Extensions -> Apps Script.
 * 3. Replace the default code with this file and save.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App URL (ending in /exec) into src/data/invitationData.ts
 *    (rsvp.submissionEndpoint) or VITE_RSVP_ENDPOINT.
 */

const SHEET_NAME = 'RSVPs'

const HEADERS = [
  'Timestamp (PH)',
  'Full Name',
  'Attendance',
  'Adults',
  'Children',
  'Total Guests',
  'Message / Blessing',
  'Submitted At (ISO)',
]

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = ss.getSheetByName(SHEET_NAME)

  if (!sheet) {
    // Rename the default first sheet if it is empty, otherwise insert a new sheet
    const firstSheet = ss.getSheets()[0]
    if (firstSheet && firstSheet.getLastRow() === 0) {
      firstSheet.setName(SHEET_NAME)
      sheet = firstSheet
    } else {
      sheet = ss.insertSheet(SHEET_NAME)
    }
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS)
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length)
    headerRange.setFontWeight('bold')
    headerRange.setBackground('#EEF4FD')
    headerRange.setFontColor('#1E40AF')
    sheet.setFrozenRows(1)
  }

  return sheet
}

function doPost(e) {
  const lock = LockService.getScriptLock()
  lock.waitLock(10000)

  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}'
    const data = JSON.parse(raw)

    const name = String(data.name || '').trim()
    if (!name) {
      return jsonResponse({ ok: false, error: 'Name is required.' })
    }

    const attendance = String(data.attendance || 'attending')
    const isAttending = attendance === 'attending'
    const adults = isAttending ? Math.max(0, Number(data.adults || 0)) : 0
    const kids = isAttending ? Math.max(0, Number(data.kids || 0)) : 0
    const totalGuests = adults + kids
    const message = String(data.message || '').trim()
    const submittedAt = String(data.submittedAt || new Date().toISOString())

    const phTimestamp = Utilities.formatDate(
      new Date(),
      'Asia/Manila',
      'yyyy-MM-dd hh:mm:ss a'
    )

    const sheet = getOrCreateSheet()
    sheet.appendRow([
      phTimestamp,
      name,
      isAttending ? 'Attending' : 'Unable to Attend',
      adults,
      kids,
      totalGuests,
      message,
      submittedAt,
    ])

    return jsonResponse({ ok: true })
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) })
  } finally {
    lock.releaseLock()
  }
}

function doGet() {
  return jsonResponse({ ok: true, service: 'Abram Caizer Christening RSVP API' })
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  )
}
