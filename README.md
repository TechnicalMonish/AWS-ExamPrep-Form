# AWS-ExamPrep-Form

Onboarding form for the **AWS Student Builder Group at Mohan Babu University**. Vanilla HTML, CSS, and JavaScript with no build step and no dependencies. Submissions are appended to a Google Sheet through a Google Apps Script Web App.

**Live:** https://technicalmonish.github.io/AWS-ExamPrep-Form/

## Screenshots

The registration form, with details filled in and all three questions answered.

![Registration form showing the AWS Student Builder Group heading, the details fields and the community checklist](docs/screenshots/01-form.png)

| Community checklist                                                                                       | Validation                                                                                                      |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| ![Three Yes or No questions, each with a link and a segmented control](docs/screenshots/02-checklist.png) | ![Inline error messages beneath an invalid email address and an empty username](docs/screenshots/03-errors.png) |

Confirmation after a successful submission, including the confetti burst.

![Registration Complete panel listing the submitted values, with confetti falling across the page](docs/screenshots/04-success.png)

The layout at a 390px viewport width.

<img src="docs/screenshots/05-mobile.png" alt="The same form on a narrow phone-width screen" width="330">

## What it collects

| Field                                                                                                        | Type                                      |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| Full name                                                                                                    | text                                      |
| Email address                                                                                                | text, used for the Builder Center account |
| Builder Center username                                                                                      | text, stored with a single `@`            |
| Joined the AWS SBG at MBU Meetup                                                                             | Yes / No                                  |
| Joined the WhatsApp community                                                                                | Yes / No                                  |
| Followed [@technicalmonish](https://builder.aws.com/community/@technicalmonish?tab=badges) on Builder Center | Yes / No                                  |

Each row also records a timestamp, time zone, source host, and user agent.

## Files

```
index.html                    markup
styles.css                    theme sampled from the group logo
script.js                     validation, submission, starfield backdrop
config.js                     WEB_APP_URL goes here
assets/logo.svg               logo as vector, also the favicon
google-apps-script/Code.gs    the Google Sheets backend
docs/screenshots/             images used in this README
```

## Connecting the Google Sheet

1. Create a Google Sheet, then open **Extensions → Apps Script**.
2. Paste in all of `google-apps-script/Code.gs` and save.
3. **Deploy → New deployment → Web app**, with _Execute as: Me_ and \*Who has access: **Anyone\***.
4. Authorize the script. Google shows an unverified-app warning for your own projects; continue via **Advanced → Go to project**.
5. Copy the deployment URL, which ends in `/exec`, into `WEB_APP_URL` in `config.js`.

The header row is created automatically on the first submission. Opening the `/exec` URL in a browser returns a small JSON health check, which is a quick way to confirm the deployment is live.

After editing `Code.gs` you must redeploy as a **New version** under _Manage deployments_. Saving alone does not update the live URL.

## Running locally

Serve over HTTP rather than opening the file directly, since a `file://` origin sends `Origin: null`.

```bash
python3 -m http.server 4173
```

## Notes

Step 3 requires _Anyone_ access, which makes the endpoint publicly writable by design; anyone with the URL can append rows. A honeypot field, duplicate-email rejection, and per-field length caps limit casual abuse. `Code.gs` also has an optional `SHARED_SECRET` constant, though a secret shipped in client-side JavaScript only raises the bar rather than securing the endpoint.

Submissions post as `application/x-www-form-urlencoded` so the request stays a "simple" CORS request, because Apps Script cannot answer a preflight. If that fails at the network layer the form retries once with `mode: 'no-cors'`, which cannot be read back, so success is reported optimistically in that path. The duplicate-email check is what prevents a double write.
