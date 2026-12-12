# Google Tag Manager — application contract

This is the application side of River Aftercare's marketing measurement. It is **disabled by default** and is not production-ready until the activation checklist below is complete. Google Tag Manager container import, the GA4 property, and advertising tags are configured outside this repository.

The container id is `GTM-MDXNQVGB` only as Vercel configuration. Application code does not hardcode it.

## 1. Application-side architecture

Three root layouts already own separate browser documents:

| Layout                       | Host                         | Google Tag Manager                                                        |
| ---------------------------- | ---------------------------- | ------------------------------------------------------------------------- |
| `app/(marketing)/layout.tsx` | Apex `riveraftercare.com.au` | Eligible only on the 13 commercial paths, and only after every gate below |
| `app/(staff)/layout.tsx`     | `app.riveraftercare.com.au`  | Never                                                                     |
| `app/(aftercare)/layout.tsx` | Clinic and demo hostnames    | Never                                                                     |

Staff and clinic links are cross-origin, so the browser already loads a new document. Privacy, terms, and any future marketing path that is not on the allowlist share the marketing root layout. Leaving an allowlisted page for one of those paths is forced into a full document load. See section 5.

`MarketingAnalytics` is mounted only from the marketing root layout. It does not render the Google snippet, a noscript iframe, or a Google preconnect. The container script is created in the browser after the gates pass.

Vercel Web Analytics and Speed Insights are not part of this Google contract. Their allowlist, sanitisation, and the surfaces that do not load them are in [VERCEL-MEASUREMENT.md](VERCEL-MEASUREMENT.md).

## 2. Environment variables

| Variable                         | Required            | Meaning                                                                                                                                               |
| -------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_GTM_ID`             | No                  | Container id. Must match `^GTM-[A-Z0-9]{6,12}$`.                                                                                                      |
| `NEXT_PUBLIC_GA4_MEASUREMENT_ID` | When GTM is enabled | GA4 measurement id. Must match `^G-[A-Z0-9]{10}$` after trim. Missing, blank, lowercase, or invalid fails closed, and the container is not requested. |
| `NEXT_PUBLIC_GTM_ENABLED`        | No                  | Must be the exact string `true`. Anything else, including unset, is off.                                                                              |
| `VERCEL_ENV`                     | Supplied by Vercel  | Must be `production`. Preview and local builds stay off.                                                                                              |
| `CARE_GUIDE_ROOT_DOMAIN`         | Already required    | Must be `riveraftercare.com.au` for the production gate.                                                                                              |
| `RIVER_GTM_E2E`                  | No                  | Local harness only. Never set on Vercel.                                                                                                              |

`NEXT_PUBLIC_*` values are inlined when the marketing pages are prerendered. Changing them in Vercel does nothing until the next production build. Promoting a Preview deployment keeps the Preview build's inlined values, so a Preview build cannot turn the loader on.

Development, test, and Preview succeed with these variables unset. When the loader is enabled, a missing measurement id fails closed and no container is requested.

The local harness also requires `RIVER_GTM_E2E=1`, no `VERCEL` / `VERCEL_ENV`, `CARE_GUIDE_ROOT_DOMAIN=localhost`, and either `NODE_ENV=development` or `CARE_GUIDE_E2E_BUILD=1`. It loads `/__river/gtm-test.js` on `localhost` only. It does not call Google.

## 3. Marketing route allowlist

These 13 paths, after `normalizePathname`, and no others:

```text
/
/about
/clinics
/pricing
/contact
/dental
/oral-surgery
/physiotherapy
/chiropractic
/podiatry
/cosmetic-clinics
/dermatology
/ophthalmology
```

`MARKETING_PAGE_PATHS` also contains `/privacy` and `/terms`. Those stay public and are not measurement pages. A unit test fails if a new public marketing path appears without an explicit decision.

## 4. Restricted routes

The container is not requested for patient guides, guide print routes, tenant or demo hostnames, staff, operator, account, login, registration, email verification, password reset, billing, API routes, unknown paths, error pages, `/privacy`, `/terms`, localhost, or Preview. A GTM trigger exclusion is not the isolation control.

## 5. Navigation isolation

`installMarketingDocumentIsolation` runs on every marketing document, including when the loader is off.

- A same-origin link or `history.pushState` / `replaceState` from an allowlisted path to any other path calls `location.assign` or `location.replace`.
- Links to `app.` and clinic hostnames are left to the browser.
- Hash-only and same-path links stay client-side.
- Modified clicks and `target="_blank"` stay as the browser handles them.
- If a container script is already in a document that no longer passes the gates, that document reloads. Removing the script node is not treated as success.
- Back-forward cache restores are checked on `pageshow`. A restored document that fails the gates reloads.

Commercial pages can still client-navigate among the 13 paths so the container is not inserted twice.

## 6. Consent persistence and withdrawal

Storage is `localStorage` key `river-aftercare:analytics-consent` on the exact origin. It is not a cookie, so it is not sent to `app.` or clinic hosts. The theme cookie remains on `.riveraftercare.com.au` and is separate.

Record:

```json
{
  "v": 1,
  "analytics": "granted",
  "updatedAt": "ISO-8601",
  "expiresAt": "ISO-8601"
}
```

The lifetime is 180 days from `updatedAt`. Missing storage, malformed JSON, a different `v`, an expiry in the past, or an expiry further ahead than the lifetime plus one day is treated as no choice. No personal or clinical data is stored.

Choices:

| Visitor action      | `analytics_storage`  | `ad_storage` | `ad_user_data` | `ad_personalization` |
| ------------------- | -------------------- | ------------ | -------------- | -------------------- |
| No choice yet       | Container not loaded | —            | —              | —                    |
| Accept analytics    | `granted`            | `denied`     | `denied`       | `denied`             |
| Decline or withdraw | `denied`             | `denied`     | `denied`       | `denied`             |

Accepting analytics does not grant advertising consent.

Withdrawal writes `denied`, expires visible `_ga`, `_ga_*`, `_gid`, `_gat`, and `_gcl_*` cookies for the host and for `.hostname`, and pushes a consent update only when this document already inserted the container. Immediately before that denied consent update, the document sets `window['ga-disable-' + measurementId] = true`. The property is not written to `localStorage`, `sessionStorage`, or a cookie, and this document never assigns it `false`. The cookie clear does not wait for `gtm.js`. `/privacy`, `/terms`, and any other document that never requested the container stay on the page and do not set the property, so a later acceptance in a document that has not loaded the container can still load it. A document that already inserted the container still reloads after the clear.

Google documents that property as an opt-out set before the tag initialises. Setting it during a session that has already loaded the tag is how this application suppresses the cookieless `user_engagement` ping observed on withdrawal. That mid-session suppression is what runtime checks have to observe. It is not a guaranteed permanent behaviour of Google's library. A hit already queued can still flush on `pagehide`, because the tag does not consult the property again at send time. Immediately before the property is set, withdrawal installs a document-local guard that makes `fetch` and `sendBeacon` report success for Google measurement URLs and leaves every other call unchanged. The guard stores nothing. The withdrawal reload discards it with the document. Do not remove it without re-running `e2e/google-analytics-withdrawal-queued-hit.spec.ts`. That spec reads `RIVER_WITHDRAWAL_GTAG_PATH` or `/tmp/withdrawal-flush/gtag.js` and fails when the file is missing or empty. The accepted validation fingerprint is SHA-256 `150c4fef708144d8cefaeed3eec52ed8dabb55969e1f05c26c189b607e4e6333`. A new document does not inherit the property. Cross-tab withdrawal sets it when that other document receives the storage event, which is not the same instant as the originating withdrawal. A hidden document does the same if the browser delivers the event. `pagehide` and a back-forward `pageshow` with `persisted` set the property only when this document already has the container and consent is no longer granted. An expired or invalid stored record is not treated as a grant, including when this document previously remembered `granted`, and the same cookie clear runs. The reload does not sign anybody out and does not clear the theme cookie or `va-disable`. Withdrawal does not delete data already stored by Google.

A storage event for this key or `va-disable` updates other tabs. A tab that already loaded the container reloads when the new choice blocks it.

Closing the preferences dialog, scrolling, or continuing to browse is not consent.

## 7. Founder opt-out

`localStorage["va-disable"] === "1"` is the existing founder opt-out. It wins over a granted analytics choice. The container is not loaded, events are not pushed, and a document that already loaded the container reloads. The same key stops Vercel Web Analytics and Speed Insights. See [VERCEL-MEASUREMENT.md](VERCEL-MEASUREMENT.md). The founder's existing snippet does not need a new storage key.

## 8. GTM loader

`loadGoogleTagManager` inserts one async script:

- Production: `https://www.googletagmanager.com/gtm.js?id={containerId}`
- Harness: `/__river/gtm-test.js?id={containerId}`

`next/script` is not used. A script in the server tree would be part of the document before consent. The element id is `river-aftercare-gtm`. A second call returns success only when both the container id and the measurement id still match the inserted values and both pass the runtime validators. A different or invalid measurement id returns false and does not insert another script. A non-string id is rejected before the regular expression runs. A script error marks the loader failed and does not throw into the page. There is no direct GA4 snippet and no extra analytics library. If this document has already set the `ga-disable` property for the configured measurement id, the loader does not insert the script.

The loader runs only when `reconcileGoogleTagManager` returns `load`: valid config, approved browser hostname, allowlisted path, stored or in-memory consent `granted`, founder opt-out off, and no script yet.

## 9. Data-layer initialisation sequence

Immediately before the script element is inserted:

1. `window.dataLayer = window.dataLayer || []`
2. `gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })`
3. `gtag('consent', 'update', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })`
4. `gtag('set', 'ads_data_redaction', true)`
5. `gtag('set', 'url_passthrough', false)`
6. `dataLayer.push({ 'gtm.start': <epoch ms>, event: 'gtm.js' })`
7. Insert `gtm.js`
8. Push the current `page_view` once

`gtag` pushes the `arguments` object, which is what Google's consent API reads. Consent default is queued before `gtm.js` is requested. The container is not requested while consent is missing or denied, so cookieless Google pings are not part of this design.

## 10. Event names

| Event               | When                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------- |
| `page_view`         | One sanitized view of an allowlisted page after consent                                   |
| `demo_cta_click`    | A link whose href is `/contact` and whose label is `Request a demo`                       |
| `demo_view_click`   | A public demonstration link (homepage, specialty demo, live example, contact success)     |
| `pricing_cta_click` | View plans, View pricing, Pricing, Get started, Explore plans, Select plan, or Talk to us |
| `generate_lead`     | The contact server action returned `status: "success"`                                    |

No other events are emitted. These names are provisional until the GTM import uses them.

`Tell us about your clinic` on the clinics hub and `See how it works` are real controls and are intentionally not events. The contact form's submit button is not a click event. The conversion is `generate_lead` after acceptance.

## 11. Event parameters and allowed values

Every transmitted event includes only:

| Parameter            | Allowed values                                                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `page_category`      | `home`, `about`, `clinics`, `pricing`, `contact`, `specialty`                                                                     |
| `practice_specialty` | `none`, `dental`, `oral-surgery`, `physiotherapy`, `chiropractic`, `podiatry`, `cosmetic-clinics`, `dermatology`, `ophthalmology` |
| `page_location`      | Sanitized absolute URL. See section 19.                                                                                           |
| `page_path`          | Allowlisted pathname                                                                                                              |
| `page_title`         | Fixed label from the path table in code. Not `document.title`.                                                                    |
| `page_referrer`      | Sanitized referrer, or an empty string                                                                                            |

Click events also include:

| Parameter      | Allowed values                                                                                                                                                                          |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cta_location` | `header`, `mobile_nav`, `hero`, `close`, `pricing_card`, `contact_success`, `inline`                                                                                                    |
| `cta_type`     | `demo_request` on `demo_cta_click`. `view_demo` on `demo_view_click`. `view_plans`, `view_pricing`, `select_plan`, `get_started`, `explore_plans`, `talk_to_us` on `pricing_cta_click`. |

`select_plan` also requires `plan_type` `essential` or `practice` and `billing_interval` `monthly` or `yearly`. `talk_to_us` may include `plan_type` `group` and must not include a billing interval. `view_plans`, `view_pricing`, `get_started`, and `explore_plans` carry neither `plan_type` nor `billing_interval`. Any other extra field drops the event.

`practice_specialty` is the public marketing page, not a patient condition.

### Optional parameter isolation

GTM keeps data-layer keys for the life of the document. A later message that omits a key does not clear it. Overwriting `window.dataLayer`, or calling the abstract model's `reset()`, is not used: either would drop consent commands, `gtm.start`, or page fields that the next event still needs.

Every application event is one `dataLayer.push` of a plain object. The six page fields are always strings for the current page. These four optional keys are always own properties of that same object:

| Key                | Present value                                                         | Absent value           |
| ------------------ | --------------------------------------------------------------------- | ---------------------- |
| `cta_location`     | One of the locations above                                            | JavaScript `undefined` |
| `cta_type`         | The type allowed for that event                                       | JavaScript `undefined` |
| `plan_type`        | `essential`, `practice`, or `group` when the CTA contract includes it | JavaScript `undefined` |
| `billing_interval` | `monthly` or `yearly` on `select_plan`                                | JavaScript `undefined` |

`undefined` here is the JavaScript value, not the string `"undefined"`, `null`, or `""`. GTM's abstract model removes a key when that message sets it to `undefined`, then runs the event's tags. A Data Layer Variable with no default then returns undefined, and the GA4 tag must omit that parameter. `JSON.stringify` drops these keys, so a logged copy of the object is not proof that the key was cleared. Tag Assistant has to show the hit after a sequence of different clicks.

`page_view` and `generate_lead` set all four optional keys to `undefined`. A click sets `cta_location` and `cta_type`, and sets `plan_type` and `billing_interval` only when that click's contract includes them.

## 12. Example synthetic payloads

```json
{
  "event": "page_view",
  "page_category": "specialty",
  "practice_specialty": "dental",
  "page_location": "https://riveraftercare.com.au/dental",
  "page_path": "/dental",
  "page_title": "Dental",
  "page_referrer": "https://riveraftercare.com.au/"
}
```

```json
{
  "event": "pricing_cta_click",
  "page_category": "pricing",
  "practice_specialty": "none",
  "page_location": "https://riveraftercare.com.au/pricing",
  "page_path": "/pricing",
  "page_title": "Pricing",
  "page_referrer": "",
  "cta_location": "pricing_card",
  "cta_type": "select_plan",
  "plan_type": "essential",
  "billing_interval": "monthly"
}
```

The next click in the same document is a general pricing navigation. `plan_type` and `billing_interval` are JavaScript `undefined` on this message, so they do not survive from the selection above:

```js
dataLayer.push({
  event: "pricing_cta_click",
  page_category: "pricing",
  practice_specialty: "none",
  page_location: "https://riveraftercare.com.au/pricing",
  page_path: "/pricing",
  page_title: "Pricing",
  page_referrer: "",
  cta_location: "header",
  cta_type: "view_plans",
  plan_type: undefined,
  billing_interval: undefined,
});
```

Practice yearly is `plan_type: "practice"` and `billing_interval: "yearly"` with `cta_type: "select_plan"`. Group enquiry is `cta_type: "talk_to_us"`, `plan_type: "group"`, and `billing_interval: undefined`.

```json
{
  "event": "generate_lead",
  "page_category": "contact",
  "practice_specialty": "none",
  "page_location": "https://riveraftercare.com.au/contact",
  "page_path": "/contact",
  "page_title": "Contact",
  "page_referrer": ""
}
```

`generate_lead` also sets `cta_location`, `cta_type`, `plan_type`, and `billing_interval` to JavaScript `undefined` on the live message. Those keys are absent from this JSON copy because JSON cannot represent `undefined`.

## 13. Pageview ownership

The application emits `page_view` on the data layer. That is the only pageview.

GTM and GA4 must not also send one. Required container settings:

- GA4 Configuration tag: `send_page_view` = false
- Do not fire that configuration tag on All Pages, History Change, or `gtm.js` in a way that sends a pageview
- One GA4 Event tag named `page_view`, trigger Custom Event `page_view`, consent `analytics_storage` granted
- Map `page_location`, `page_referrer`, and `page_title` from the data layer fields of the same names

`gtm.js` in step 6 of the init sequence is the container bootstrap, not a pageview.

## 14. Successful enquiry event

`submitMarketingContactAction` returns `{ status: "success" }` only after the marketing host check, Turnstile, schema validation, honeypot, and `deliverMarketingContactEnquiry` all succeed. After client validation passes, the form calls `beginCommercialEnquirySubmission()`. An effect then calls `trackAcceptedCommercialEnquiry` when the action returns success. The effect does not read form fields, and the submission id is not sent to Google or stored in the database.

Honeypot trips, validation errors, Turnstile failures, and mailer failures return `status: "error"` and do not emit the event. A thrown measurement error is swallowed. The success panel does not depend on it.

## 15. Event deduplication

- The container script is inserted once per document.
- `page_view` is ignored when the sanitized `page_location` was just sent. A restored back-forward document may send one more.
- Events that fail the consent or route gate are dropped. They are not queued for later.
- `generate_lead` is tied to one `beginCommercialEnquirySubmission()` call. The first `trackAcceptedCommercialEnquiry()` settles that id, including when consent or the route blocks the event, so a re-render, a strict-mode remount, a refresh, or a later consent grant cannot replay it. A later accepted enquiry needs its own begin, which the form makes on the next validated submit.
- There is no database key and no enquiry identifier in the payload. The submit control is disabled while the action is pending, so two overlapping successes are not expected. If that control were bypassed, this client id could not tell two server acceptances apart.

## 16. Required GTM tags, triggers, and consent

Still to be configured in the container, not in this repository:

| Tag                           | Trigger                                                                      | Consent                                                        |
| ----------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------- |
| GA4 Configuration             | Consent Initialization or Initialization. `send_page_view` false             | Analytics storage granted. All four advertising signals denied |
| GA4 Event `page_view`         | Custom Event `page_view`                                                     | `analytics_storage` granted                                    |
| GA4 Event `demo_cta_click`    | Custom Event `demo_cta_click`                                                | `analytics_storage` granted                                    |
| GA4 Event `demo_view_click`   | Custom Event `demo_view_click`                                               | `analytics_storage` granted                                    |
| GA4 Event `pricing_cta_click` | Custom Event `pricing_cta_click`. One tag. Do not split it by plan           | `analytics_storage` granted                                    |
| GA4 Event `generate_lead`     | Custom Event `generate_lead`. Mark this as the only conversion in this phase | `analytics_storage` granted                                    |

Do not add Custom HTML tags, Custom JavaScript variables, Google Ads tags, Conversion Linker, enhanced conversions, remarketing, or automatic form / scroll / outbound-click triggers. Advertising consent stays denied, so any future ads tag that requires `ad_storage` must not fire.

Set `ads_data_redaction` true and `url_passthrough` false on the Google tag as well. The application sets both before `gtm.js` loads.

Data Layer Variables, one per key, Data Layer Version 2, no default value:

- `page_category`, `practice_specialty`, `page_location`, `page_path`, `page_title`, `page_referrer`
- `cta_location`, `cta_type`, `plan_type`, `billing_interval`

Map the page fields onto every GA4 Event tag. Map the four optional keys onto the click tags, and leave them mapped on `page_view` and `generate_lead` as well. When the variable is undefined, leave the parameter off the GA4 hit. Do not substitute `"undefined"`, `null`, an empty string, or `(not set)` in the tag. A single `pricing_cta_click` tag is the configuration this payload supports. Tag Assistant still has to show, on one document, an Essential monthly hit followed by a general pricing hit whose collect request has no `plan_type` and no `billing_interval`. That Google runtime check is not done from this repository.

## 17. Required GA4 settings

Still to be configured in GA4:

- `send_page_view` false, as above
- Google Signals off
- Ads personalization off
- Granular location and device data collection off if the property offers it
- No user-provided data, no enhanced conversions, no Measurement Protocol
- Data retention chosen by the founder during review
- Internal traffic filter for staff, if one is wanted, created in GA4 rather than inferred from clinic hostnames
- Exclude every URL query parameter, including `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, and `utm_term`. This phase does not forward campaign query values.

## 18. Cookie scope

GA4's default `cookie_domain: auto` writes `_ga` with `Domain=.riveraftercare.com.au`. A cookie that has a Domain attribute is sent to subdomains. Removing the leading dot does not change that: `cookie_domain: riveraftercare.com.au` still sets a Domain attribute, and browsers send that cookie to `app.`, `demo.`, and clinic hosts.

Google's GA4 config reference documents `cookie_domain: none` as the value that sets the cookie without a Domain attribute. That is the required setting. The cookie is then host-only.

Required GA4 fields, not yet applied in Google:

```text
cookie_domain: none
cookie_flags: SameSite=Lax;Secure
cookie_update: false
```

Reference: <https://developers.google.com/analytics/devguides/collection/ga4/reference/config>

The application cannot force this if the container is published with another value. It remains an activation blocker. This repository has not configured a GA4 property, so the external cookie setting is not validated.

On withdrawal the app expires visible `_ga`, `_gid`, `_gat`, and `_gcl_` names three ways: with no Domain attribute (the host-only cookie), with `Domain=<hostname>`, and with `Domain=.<hostname>`. On `https:` those clear lines also include `Secure`, matching `cookie_flags`. The theme cookie and auth cookies are not in that list. HttpOnly cookies are not visible to this script.

The consent record itself is localStorage, not a parent-domain cookie.

## 19. URL and referrer sanitisation

`page_location` is the page origin plus the allowlisted pathname. The query string is never copied. `utm_*`, `gclid`, `fbclid`, email, and every other key are dropped. A character or length check does not show that a campaign value is free of names, email addresses, or clinic identifiers, so this phase does not forward them. There is no campaign-query attribution in GA4 until a controlled naming contract is approved. Advertising click identifiers are not stored.

`page_referrer` keeps origin plus pathname when the referrer host is exactly the current host and the path is allowlisted. Privacy, terms, and other paths on that host become an empty string.

An external referrer is kept only as its HTTPS origin, with no path, query, fragment, or credentials, and only for these origins:

- `https://www.google.com`
- `https://www.google.com.au`
- `https://www.bing.com`
- `https://duckduckgo.com`
- `https://www.duckduckgo.com`
- `https://search.yahoo.com`
- `https://au.search.yahoo.com`
- `https://www.linkedin.com`

Clinic, demo, and staff origins are not in that list. Unrecognised hosts, `http:` search referrers, and URLs with credentials become an empty string. Other Google country domains are omitted on purpose. Organic and referral reports will show those visits as direct until the allowlist is extended.

This does not stop GA4 from reading `document.location`, `document.referrer`, and `document.title` on its own. The GA4 event tags must overwrite `page_location`, `page_referrer`, and `page_title` with the data layer values, including an empty referrer. The fixed `page_title` values are Home, About, Clinics, Pricing, Contact, Dental, Oral surgery, Physiotherapy, Chiropractic, Podiatry, Cosmetic clinics, Dermatology, and Ophthalmology.

## 20. CSP requirements

Response CSP is unchanged:

```text
Content-Security-Policy: frame-ancestors 'none'
```

`/api/ui-theme` remains the local `.localhost` frame exception. `Referrer-Policy`, `X-Frame-Options`, `nosniff`, and `Permissions-Policy` are unchanged. `unsafe-eval` is not added.

Google's current CSP guide for GA4 without advertising features asks for:

```text
script-src-elem https://www.googletagmanager.com
img-src https://www.googletagmanager.com https://*.google-analytics.com
connect-src https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com
```

A nonce or hash for that policy would apply to every inline script on the marketing document, including Next.js flight data and the theme and motion bootstraps. A nonce would make those static pages dynamic. `'unsafe-inline'` would not constrain injected inline scripts. Phase 1 deliberately left script-src unset for that reason. This change does not add Google hosts.

The loader does not use the inline GTM bootstrap snippet, so it does not need a nonce of its own. Custom JavaScript variables would need `unsafe-eval` and must stay disabled. Preview mode needs extra hosts and is not part of the production policy.

Adding the directives above, scoped to the 13 marketing paths and still including the existing Vercel and Turnstile hosts, is a separate security review.

## 21. Required privacy policy changes

The published policy in `lib/legal/privacy.ts` is unchanged. Section 9 currently describes hosting analytics and says behavioural advertising pixels are not used. That wording is not sufficient once Google Analytics is enabled.

The draft for founder and legal review is [../launch/GOOGLE-ANALYTICS-PRIVACY-AMENDMENT.md](../launch/GOOGLE-ANALYTICS-PRIVACY-AMENDMENT.md). Publishing it, or any replacement, is an activation blocker. This pull request does not publish it.

## 22. Testing

Unit tests: `tests/google-tag-manager.test.ts` and `tests/google-tag-manager-config.test.ts`.

The default Playwright server does not set `NEXT_PUBLIC_GTM_ENABLED` or `RIVER_GTM_E2E`. `e2e/google-tag-manager.spec.ts` checks that dark build: no banner, no Google request, and a collector started in the page does not keep running after a full navigation to privacy, terms, or sign-in.

`e2e/google-analytics-cookie-scope.spec.ts` runs in that same dark Chromium session. It sets a host-only `_ga` with `document.cookie` (no Domain attribute) on `http://localhost:4173` and checks the `Cookie` header and `document.cookie` on `app.localhost`, `demo.localhost`, and `demodental.localhost`. It then applies the withdrawal clear lines and checks the host-only cookie is gone. Chromium does not treat `Domain=.localhost` as a parent of `*.localhost`, so the spec also maps `riveraftercare.test` to loopback and checks both shapes there: a cookie with no Domain attribute is not sent to `app.`, `demo.`, or `clinic.riveraftercare.test`, and a cookie set with `Domain=riveraftercare.test` is sent to all three. That is why `cookie_domain: none` is required and a Domain attribute is not. This does not validate a GA4 property.

Enabled-state coverage is a separate build:

```text
pnpm exec playwright test -c playwright.gtm-enabled.config.ts
```

That server listens on port 4174. The build sets `RIVER_GTM_E2E=1`, `NEXT_PUBLIC_GTM_ENABLED=true`, `NEXT_PUBLIC_GTM_ID=GTM-TEST1234`, `NEXT_PUBLIC_GA4_MEASUREMENT_ID=G-TEST123456`, `CARE_GUIDE_ROOT_DOMAIN=localhost`, and `CARE_GUIDE_E2E_BUILD=1`. The command unsets `VERCEL` and `VERCEL_ENV`. The hostname is `localhost`, not `riveraftercare.com.au`. `G-TEST123456` is a synthetic harness id, not the production measurement id. Production eligibility is unchanged: the harness cannot arm when `VERCEL` or `VERCEL_ENV` is set, and production mode still requires the apex host. A missing or invalid measurement id keeps this build dark.

The spec intercepts `/__river/gtm-test.js` and returns a local script. That script records `dataLayer` and starts a timer requesting `https://www.google-analytics.com/g/collect`, which the spec also fulfills. Requests to `googletagmanager.com` are aborted and counted. The spec exercises the application loader: no container request before consent or after refusal, one initialisation after acceptance, consent default before update, advertising consent denied, client navigation between allowlisted pages, full loads for privacy, terms, and restricted routes, back and forward, withdrawal, `va-disable`, cross-tab storage, and invalid or expired consent.

This is mocked network isolation. It is not validation of a published container, a GA4 property, or `cookie_domain: none` inside Google.

Do not point Preview or this harness at the production container.

## 23. Activation checklist

Leave `NEXT_PUBLIC_GTM_ENABLED` false until all of these are true:

- This implementation is approved and merged
- A production deployment of that revision is verified
- The GTM workspace matches sections 13, 16, 18, and 19
- `NEXT_PUBLIC_GA4_MEASUREMENT_ID` is the confirmed GA4 web-stream id and matches `^G-[A-Z0-9]{10}$`
- The five event names and parameters match the published container
- One pageview per navigation is verified in Tag Assistant
- Basic Consent Mode matches section 9, with advertising signals denied
- Clinic and tenant documents make no Google measurement request
- `va-disable=1` still suppresses both Vercel and Google measurement
- The privacy amendment is approved and published
- CSP, if changed later, is reviewed
- Tag Assistant is run with an authorised test configuration
- The founder sets `NEXT_PUBLIC_GTM_ENABLED=true` and ships a new production build

Do not flip the flag in this repository.

## 24. Rollback

1. Set `NEXT_PUBLIC_GTM_ENABLED=false` on Vercel Production.
2. Build and deploy that production revision. The public variable is baked at build time.
3. If a container version was published, publish the previous container version in Google Tag Manager.
4. Documents that already loaded `gtm.js` keep running until they reload or navigate. The flag is not a live kill switch for those documents.
5. Withdrawal and the founder opt-out still reload a document that has the script, but only for browsers that execute this application code.

## 25. Known limitations

- The container, GA4 property, consent configuration inside GTM, `cookie_domain: none`, and the GA4 URL overrides are not verified against Google. Local Chromium evidence covers host-only cookies, a mocked container, and a pinned copy of Google's public `gtag/js` exercised outside the application runtime. Authenticated GTM Preview is a separate runbook and is not accepted from the mock or the direct library test.
- `window['ga-disable-MEASUREMENT_ID']` is documented by Google as a pre-initialisation opt-out. Mid-session suppression, including of the withdrawal `user_engagement` ping, is an observation about the pinned library, not a permanent guarantee. The property is not a kill switch for a document that never executes this application code.
- Another tab learns of withdrawal when its storage event runs. That is later than the originating `setItem`. A background tab is covered only when the browser delivers that event.
- Sanitised data-layer fields do not by themselves stop automatic collection of the browser URL, referrer, or title.
- CSP does not yet block a Google script on patient or staff documents. Isolation is host separation plus not requesting the script.
- Parent-domain `_ga` cookies are cleared on withdrawal only for names visible to `document.cookie`.
- `generate_lead` has no server-side id. Deduplication is the client submission lifecycle described in section 15. Campaign query attribution is absent, as described in section 19.
- Consent expiry does not delete historical Google data. It does clear Google analytics cookies this document can see.
- Vercel measurement is limited to the marketing allowlist in [VERCEL-MEASUREMENT.md](VERCEL-MEASUREMENT.md). Staff and patient documents do not load those scripts.
- `Tell us about your clinic` is not measured.
