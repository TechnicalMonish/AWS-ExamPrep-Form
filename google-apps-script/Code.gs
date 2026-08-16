/**
 * ============================================================
 * AWS Student Builder Group @ MBU — Sheets backend
 * ============================================================
 *
 * SETUP (about 3 minutes)
 * -----------------------
 * 1. Create a new Google Sheet. Name it whatever you like.
 * 2. In that Sheet: Extensions > Apps Script.
 * 3. Delete the sample code, paste this whole file in, and Save.
 * 4. Deploy > New deployment > gear icon > Web app.
 *      Description:     SBG onboarding
 *      Execute as:      Me
 *      Who has access:  Anyone            <-- required, "Anyone with Google
 *                                             account" will NOT work
 * 5. Click Deploy, then Authorize access and accept the prompts.
 *    (Google shows an "unverified app" warning for your own scripts —
 *    click Advanced > Go to <project> to continue.)
 * 6. Copy the Web app URL. It ends in /exec.
 * 7. Paste it into config.js as WEB_APP_URL.
 *
 * The header row is created automatically on the first submission.
 *
 * IMPORTANT: after editing this file you must run
 * Deploy > Manage deployments > edit > Version: New version > Deploy.
 * Saving alone does not update the live URL.
 */

/* ── Settings ────────────────────────────────────────────── */

/** Tab name used inside the spreadsheet. Created if missing. */
var SHEET_NAME = 'Registrations';

/** Set to true to allow the same e-mail to register more than once. */
var ALLOW_DUPLICATE_EMAILS = false;

/** Optional shared secret. If set, config.js must send a matching token. */
var SHARED_SECRET = '';

var HEADERS = [
  'Timestamp',
  'Name',
  'E-Mail',
  'Builder Alias',
  'Joined Meetup',
  'Joined WhatsApp',
  'Followed @technicalmonish',
  'Time Zone',
  'Source',
  'User Agent'
];

/* ── Entry points ────────────────────────────────────────── */

/**
 * Handles form submissions from the website.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();

  try {
    // Serialise writes so two people submitting at once cannot
    // land on the same row.
    lock.waitLock(30000);
  } catch (lockErr) {
    return jsonOut_({ ok: false, error: 'Server is busy. Please try again in a moment.' });
  }

  try {
    var data = parseRequest_(e);

    if (SHARED_SECRET && String(data.token || '') !== SHARED_SECRET) {
      return jsonOut_({ ok: false, error: 'Unauthorized request.' });
    }

    // Bot trap mirrored from the front end.
    if (String(data.hp_company || '').trim() !== '') {
      return jsonOut_({ ok: true, skipped: true });
    }

    var record = normalise_(data);
    var problem = validate_(record);
    if (problem) {
      return jsonOut_({ ok: false, error: problem });
    }

    var sheet = getSheet_();

    if (!ALLOW_DUPLICATE_EMAILS && emailExists_(sheet, record.email)) {
      return jsonOut_({
        ok: false,
        error: 'This e-mail is already registered. Reach out on LinkedIn if you need it changed.'
      });
    }

    sheet.appendRow([
      new Date(),
      record.name,
      record.email,
      '@' + record.alias,
      record.meetup,
      record.whatsapp,
      record.follow,
      record.timezone,
      record.source,
      record.userAgent
    ]);

    return jsonOut_({
      ok: true,
      row: sheet.getLastRow(),
      message: 'Registration saved.'
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: 'Server error: ' + (err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Visiting the /exec URL in a browser hits this. Handy for a quick
 * "is my deployment live?" check.
 */
function doGet() {
  return jsonOut_({
    ok: true,
    service: 'AWS SBG @ MBU onboarding',
    status: 'deployed',
    sheet: SHEET_NAME
  });
}

/* ── Helpers ─────────────────────────────────────────────── */

/**
 * Accepts form-encoded params, a JSON body, or a text/plain JSON body.
 */
function parseRequest_(e) {
  if (!e) return {};

  if (e.parameter && Object.keys(e.parameter).length > 0) {
    return e.parameter;
  }

  if (e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (parseErr) {
      // Not JSON — try to read it as a query string.
      var out = {};
      e.postData.contents.split('&').forEach(function (pair) {
        var bits = pair.split('=');
        if (bits[0]) {
          out[decodeURIComponent(bits[0])] = decodeURIComponent((bits[1] || '').replace(/\+/g, ' '));
        }
      });
      return out;
    }
  }

  return {};
}

function normalise_(data) {
  return {
    name: trim_(data.name, 120),
    email: trim_(data.email, 160).toLowerCase(),
    alias: trim_(data.alias, 80).replace(/^@+/, ''),
    meetup: yesNo_(data.meetup),
    whatsapp: yesNo_(data.whatsapp),
    follow: yesNo_(data.follow),
    timezone: trim_(data.timezone, 60),
    source: trim_(data.source, 120),
    userAgent: trim_(data.userAgent, 300)
  };
}

function trim_(value, max) {
  var s = (value === null || value === undefined) ? '' : String(value).trim();
  return s.length > max ? s.substring(0, max) : s;
}

function yesNo_(value) {
  var s = String(value || '').trim().toLowerCase();
  if (s === 'yes' || s === 'true' || s === 'y') return 'Yes';
  if (s === 'no' || s === 'false' || s === 'n') return 'No';
  return '';
}

function validate_(r) {
  if (!r.name || r.name.length < 2) return 'Please provide your full name.';
  if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(r.email)) return 'Please provide a valid e-mail address.';
  if (!/^[A-Za-z0-9._-]{2,60}$/.test(r.alias)) return 'Please provide a valid Builder Center username.';
  if (!r.meetup) return 'Please answer the Meetup question.';
  if (!r.whatsapp) return 'Please answer the WhatsApp question.';
  if (!r.follow) return 'Please answer the Builder Center follow question.';
  return '';
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);

    var header = sheet.getRange(1, 1, 1, HEADERS.length);
    header
      .setFontWeight('bold')
      .setFontColor('#ffffff')
      .setBackground('#4c1d95')
      .setVerticalAlignment('middle');

    sheet.setFrozenRows(1);
    sheet.setRowHeight(1, 34);

    // Roughly size the columns so the sheet is readable straight away.
    var widths = [150, 190, 240, 180, 130, 150, 210, 150, 150, 320];
    widths.forEach(function (px, i) {
      sheet.setColumnWidth(i + 1, px);
    });
  }

  return sheet;
}

/**
 * Case-insensitive lookup against the E-Mail column.
 */
function emailExists_(sheet, email) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;

  var emailCol = HEADERS.indexOf('E-Mail') + 1;
  var values = sheet.getRange(2, emailCol, lastRow - 1, 1).getValues();

  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim().toLowerCase() === email) {
      return true;
    }
  }

  return false;
}

function jsonOut_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
