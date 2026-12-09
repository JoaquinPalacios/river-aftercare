# GA4 consent-withdrawal runtime runbook

For the River Aftercare Analytics & Conversion Tracking agent, after separate approval. This runbook does not authorise publishing a container, signing into a Google account from an unapproved environment, or turning production analytics on.

Production `NEXT_PUBLIC_GTM_ENABLED` stays `false`. Do not change Vercel environment variables, Preview or Production `DATABASE_URL`, or either GTM container as part of this check.

## What the application does

When a document has already inserted the container and analytics consent is withdrawn, the founder opt-out becomes active, or a restored document no longer has a grant:

1. Set `window['ga-disable-' + measurementId] = true` synchronously.
2. Push the existing denied consent update.
3. Expire the existing Google cookie names.
4. Reload only if this document already inserted the container.

The property is not written to storage and this document never assigns it `false`. A document that has not inserted the container does not set the property, so a decline followed by acceptance can still load the container.

Google documents that property as an opt-out set before the tag initialises. Setting it after `gtm.js` is already running is the mitigation for the cookieless `user_engagement` ping. That mid-session behaviour has to be observed. It is not a guaranteed permanent behaviour of Google's library.

Another tab sets the property when that document receives the `storage` event. That time is later than the originating withdrawal. A hidden tab is covered only if the browser delivers the event or runs the listener when the tab becomes visible.

## Do not treat these as Tag Assistant acceptance

Mocked `/__river/gtm-test.js` tests and a direct load of pinned `gtag/js` do not exercise the published container. Do not mark GTM Preview acceptance as passed from those results.

Pinned library used for the direct check, not committed and not imported by the app:

- Source: `https://www.googletagmanager.com/gtag/js?id=G-TEST123456`
- Retrieved: 2026-12-09
- SHA-256: `242a23a6fc261d3f0ab8a1440e09a03f44fc543b5d6f243c621e95f5c6336a50`
- Local path in the cloud run: `/tmp/ga4-library/gtag.js`

## Preview session

Use an already approved GTM Preview session. Do not publish. Do not connect a production GA4 property to a new data stream for this check. Prefer the existing empty or draft container and a test stream if Preview cannot show GA4 hits without one. If Preview cannot show a collect request, record that limit and stop. Do not enable production tags to manufacture the hit.

Record the container version, the workspace name, and the measurement id you are watching. The application reads that id from `NEXT_PUBLIC_GA4_MEASUREMENT_ID` at build time. A preview build with the flag still false will not insert the container. A local harness build can insert the mocked container only. Seeing the real tag requires a build that was deliberately given the public ids and is not this repository's default production configuration.

## Checks

On an allowlisted marketing page, after accepting analytics:

1. Confirm one page view and no second page view for that same document.
2. In the console, before withdrawing, confirm `window['ga-disable-' + measurementId]` is not `true`.
3. Withdraw analytics. In the same turn, before the reload completes, confirm the property is `true` and that it was set before the denied `consent` `update`. The document then reloads.
4. After reload, confirm no further collect, fetch, XHR, image, or beacon requests to Google. Confirm the property was not copied into `localStorage`, `sessionStorage`, or a cookie.
5. Open privacy preferences and accept again. Confirm the container can load in that new document. The previous document's property must not still be blocking it.
6. Repeat the withdrawal with a second tab already measuring. Record the originating click time and the time the second document sets the property. Do not describe those as the same instant.
7. If a background tab can be reproduced, record whether the property was set while the tab stayed hidden or only after it became visible.
8. Restore a measuring page from the back-forward cache after consent is denied elsewhere. Confirm the property is set before any further collect, then the document reloads.
9. With the container loaded, set the existing founder opt-out `localStorage['va-disable'] = '1'` in this tab and in another tab. Confirm the property is set before the denied update, then the document reloads. Confirm Vercel Web Analytics and Speed Insights stay suppressed by that same key.
10. Reload a document whose stored choice is already `denied`. Confirm the container is not requested.
11. Decline before any acceptance. Confirm the container is not requested and the property is not set. Accept afterwards and confirm the container loads.
12. On page hide while consent is still granted, confirm the property is not set. After consent is denied and the container is still in the document, dispatch `pagehide` and confirm the property is set before unload requests.
13. Staff, clinic, patient, demo, login, and other non-allowlisted documents still make no Google request. `/privacy` and `/terms` still do not load the container. Withdrawing there still clears visible Google cookies and does not reload that document.

Watch the network for `user_engagement` after withdrawal, including a cookieless hit (`gcs` denied, a new or absent client id). Also watch fetch, XHR, image, and `sendBeacon` requests to `google-analytics.com`, `analytics.google.com`, `googletagmanager.com`, and doubleclick hosts. A hit that appears after the property was set is a failure of this mitigation for that library build.

## Stop conditions

Stop and report, without publishing, if:

- The property is set after the denied consent update rather than before it.
- A collect request is sent after the property is `true`.
- The property is written to storage or later assigned `false` in the same document.
- Re-consent in a new document stays dark.
- A patient, staff, clinic, or authentication document requests Google.
- The only way to see a hit is to publish a container or enable production analytics.
