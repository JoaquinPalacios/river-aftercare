# Vercel measurement — application contract

Vercel Web Analytics (`@vercel/analytics` 2.0.1) and Speed Insights (`@vercel/speed-insights` 2.1.0) are hosting measurements. They are separate from Google Tag Manager, Google Analytics, Sentry, and Better Stack. This change does not claim that the resulting scope is regulatory compliance.

The published Privacy Policy is unchanged. The unpublished draft in [../launch/GOOGLE-ANALYTICS-PRIVACY-AMENDMENT.md](../launch/GOOGLE-ANALYTICS-PRIVACY-AMENDMENT.md) has to describe this scope before it is published.

## Where the scripts load

| Surface                                                                 | Host                            | Web Analytics | Speed Insights |
| ----------------------------------------------------------------------- | ------------------------------- | ------------- | -------------- |
| Public marketing allowlist, including `/privacy` and `/terms`           | `https://riveraftercare.com.au` | Yes           | Yes            |
| Any other apex path, including registration links that stay on the apex | Apex                            | No            | No             |
| Staff, operator, authentication, billing, account                       | `app.riveraftercare.com.au`     | No            | No             |
| Patient guides, print routes, clinic hosts                              | `<slug>.riveraftercare.com.au`  | No            | No             |
| Shared demo                                                             | `demo.riveraftercare.com.au`    | No            | No             |
| Preview, `www`, and unknown hosts                                       | Other                           | No            | No             |

`localhost` is accepted only so development and Playwright can observe the same sanitiser. It is not a production measurement host.

The allowlist is `VERCEL_MEASUREMENT_PAGE_PATHS`. A new marketing route is not measured until that list is edited. The Google Tag Manager flag does not turn these scripts on or off, and the Google Tag Manager route list does not include `/privacy` or `/terms`.

Staff and patient root layouts do not render the components. The marketing layout renders `VercelMarketingMeasurement`, which inserts scripts only after the browser host and path pass the allowlist and `localStorage["va-disable"]` is not `"1"`.

## What was verified in the installed scripts

Production script `https://va.vercel-scripts.com/v1/script.js` (script version 0.1.3, the script `@vercel/analytics` 2.0.1 loads outside development):

- Page URL `o` is `location.href`, including the query and fragment, when the reported path equals the pathname. `beforeSend` can replace `o` or cancel the POST.
- Route `dp` is sent only if `pageview({ route })` was used. The Next.js helper computes that route from dynamic params or, when there are none, from search parameters. This app calls `pageview({ path })` and does not pass `route`, so `dp` is omitted.
- Custom event name `en` and data `ed` are not on the TypeScript `beforeSend` event. The runtime object includes `payload`, and returning that property replaces `ed`. Unknown event names and fields are dropped.
- Cross-origin `document.referrer` is copied to `r` after `beforeSend`. A referrer that is not an origin-only `https` URL cancels the event. An origin-only referrer such as `https://www.google.com/` can still be sent.
- The script can also attach `userId` / `groupId` from `localStorage["__va_attribution"]` if some other code called `identify`. This application does not call `identify`.

Production Speed Insights script (`@vercel/speed-insights` 2.1.0):

- `href` defaults to `location.href`, including the query and fragment. `beforeSend` can replace `href` or drop the vital.
- `route` comes from `data-route`. The Next.js helper sets that from the same search-parameter behaviour as Web Analytics. This app uses `@vercel/speed-insights/react` and does not set a route.
- CLS, INP, and LCP attribution can include an element selector (`eventTarget`, truncated around 100 characters) and INP can include `eventType`. `beforeSend` does not receive attribution, so it cannot remove those fields. That is why Speed Insights is not loaded on clinical or authenticated documents. Marketing selectors are the page's own elements.
- The vital body has no referrer field.
- Both production scripts return immediately when `navigator.webdriver` is true or the user agent contains `Headless`. Playwright evidence in `e2e/vercel-measurement.spec.ts` hides that flag and fulfills the scripts locally. The captured POSTs are not forwarded.

Neither product is given form bodies, account tokens, or clinical guide content by application code. Query strings and fragments are removed from the URLs that are sent. A URL that is not on the production apex (or localhost in development) or not on the path allowlist is not sent.

## Founder opt-out

`localStorage["va-disable"] === "1"` is the existing key. It suppresses Google Tag Manager, the Web Analytics script insertion when it is already set, Speed Insights script insertion when it is already set, and any later event from a script that loaded before the key changed. The founder's existing snippet does not need a new key.

## What this removes from existing reports

- Staff, operator, authentication, registration, billing, and account pages no longer send Web Analytics or Speed Insights.
- Patient guides, guide print routes, clinic hosts, and the demo host no longer send them.
- Web Analytics no longer receives registration acknowledgement events (`Registration`, `Registration submission source`) because those run on the staff host, where the script is absent. `Plan selection` and `Specialty interest` still run on the marketing pages, with catalogue values only.
- Speed Insights no longer reports field performance for the staff application or patient guides. Replacing that with a normalised route category would be a separate change. This one does not add authenticated performance telemetry.
- Visits whose cross-origin referrer contains a path, query, or fragment are dropped from Web Analytics instead of forwarding that referrer.

Sentry, Better Stack uptime monitors, and platform request logs are unchanged. Those are not this browser measurement.

## Rollback

Remove `VercelMarketingMeasurement` from the marketing layout, or redeploy the previous revision. No environment variable, database, or Google setting is involved. Browsers that already loaded a script stop sending once they load a document from this revision, or immediately when `va-disable` is `1`.
