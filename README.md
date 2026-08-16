# AWS-ExamPrep-Form

Onboarding form for the **AWS Student Builder Group at Mohan Babu University**. Vanilla HTML, CSS, and JavaScript with no build step and no dependencies. Submissions are appended to a Google Sheet through a Google Apps Script Web App.

**Live:** https://technicalmonish.github.io/AWS-ExamPrep-Form/

## What it collects

| Field | Type |
| --- | --- |
| Full name | text |
| E-mail | text, used for the Builder Center account |
| Builder Center alias | text, stored with a single `@` |
| Joined the AWS SBG at MBU Meetup | Yes / No |
| Joined the WhatsApp community | Yes / No |
| Followed [@technicalmonish](https://builder.aws.com/community/@technicalmonish?tab=badges) on Builder Center | Yes / No |

Each row also records a timestamp, time zone, source host, and user agent.

## Files

```
index.html                    markup
styles.css                    theme sampled from the group logo
script.js                     validation, submission, starfield backdrop
config.js                     WEB_APP_URL goes here
assets/logo.svg               logo as vector, also the favicon
google-apps-script/Code.gs    the Google Sheets backend
```

## Connecting the Google Sheet

1. Create a Google Sheet, then open **Extensions → Apps Script**.
2. Paste in all of `google-apps-script/Code.gs` and save.
3. **Deploy → New deployment → Web app**, with *Execute as: Me* and *Who has access: **Anyone***.
4. Authorize the script. Google shows an unverified-app warning for your own projects; continue via **Advanced → Go to project**.
5. Copy the deployment URL, which ends in `/exec`, into `WEB_APP_URL` in `config.js`.

The header row is created automatically on the first submission. Opening the `/exec` URL in a browser returns a small JSON health check, which is a quick way to confirm the deployment is live.

After editing `Code.gs` you must redeploy as a **New version** under *Manage deployments*. Saving alone does not update the live URL.

## Running locally

Serve over HTTP rather than opening the file directly, since a `file://` origin sends `Origin: null`.

```bash
python3 -m http.server 4173
```

## Notes

Step 3 requires *Anyone* access, which makes the endpoint publicly writable by design; anyone with the URL can append rows. A honeypot field, duplicate-email rejection, and per-field length caps limit casual abuse. `Code.gs` also has an optional `SHARED_SECRET` constant, though a secret shipped in client-side JavaScript only raises the bar rather than securing the endpoint.

Submissions post as `application/x-www-form-urlencoded` so the request stays a "simple" CORS request, because Apps Script cannot answer a preflight. If that fails at the network layer the form retries once with `mode: 'no-cors'`, which cannot be read back, so success is reported optimistically in that path. The duplicate-email check is what prevents a double write.
