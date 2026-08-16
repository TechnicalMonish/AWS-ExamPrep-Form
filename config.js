/* ============================================================
   Configuration
   ------------------------------------------------------------
   Paste the Google Apps Script Web App URL below. You get this
   after deploying google-apps-script/Code.gs as a Web App
   (Deploy > New deployment > Web app > Execute as: Me,
   Who has access: Anyone).

   It should look like:
   https://script.google.com/macros/s/AKfycb.../exec
   ============================================================ */

window.SBG_CONFIG = {
  // Required: your deployed Apps Script Web App /exec URL.
  WEB_APP_URL:
    "https://script.google.com/macros/s/AKfycbzzGiSABwE59kgOF53taOYosp4bP9AvUSuPnEiqZaTcYalSd7rYYXcBB7VVeMA9Rhms3Q/exec",

  // Abort the request after this many milliseconds.
  TIMEOUT_MS: 20000,
};
