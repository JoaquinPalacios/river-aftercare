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

Vercel Web Analytics and Speed Insights are unchanged and still mount from every root layout.

## 2. Environment variables

| Variable                  | Required           | Meaning                                                                  |
| ------------------------- | ------------------ | ------------------------------------------------------------------------ |
| `NEXT_PUBLIC_GTM_ID`      | No                 | Container id. Must match `^GTM-[A-Z0-9]{6,12}$`.                         |
| `NEXT_PUBLIC_GTM_ENABLED` | No                 | Must be the exact string `true`. Anything else, including unset, is off. |
| `VERCEL_ENV`              | Supplied by Vercel | Must be `production`. Preview and local builds stay off.                 |
| `CARE_GUIDE_ROOT_DOMAIN`  | Already required   | Must be `riveraftercare.com.au` for the production gate.                 |
| `RIVER_GTM_E2E`           | No                 | Local harness only. Never set on Vercel.                                 |

`NEXT_PUBLIC_*` values are inlined when the marketing pages are prerendered. Changing them in Vercel does nothing until the next production build. Promoting a Preview deployment keeps the Preview build's inlined values, so a Preview build cannot turn the loader on.

Development, test, and Preview succeed with both variables unset.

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

Withdrawal writes `denied`, pushes a consent update when a data layer exists, expires visible `_ga`, `_ga_*`, `_gid`, `_gat`, and `_gcl_*` cookies for the host and for `.hostname`, then reloads if the container script was inserted. That reload does not sign anybody out and does not clear the theme cookie or `va-disable`. Withdrawal does not delete data already stored by Google.

A storage event for this key or `va-disable` updates other tabs. A tab that already loaded the container reloads when the new choice blocks it.

Closing the preferences dialog, scrolling, or continuing to browse is not consent.

## 7. Founder opt-out

`localStorage["va-disable"] === "1"` is the existing Vercel Web Analytics opt-out. It wins over a granted analytics choice. The container is not loaded, events are not pushed, and a document that already loaded the container reloads. The opt-out script in `lib/telemetry/vercel-web-analytics.tsx` is unchanged. Vercel Web Analytics still loads on marketing, staff, and patient documents and still drops the hit when `va-disable` is `1`. This change does not narrow that surface.

## 8. GTM loader

`loadGoogleTagManager` inserts one async script:

- Production: `https://www.googletagmanager.com/gtm.js?id={containerId}`
- Harness: `/__river/gtm-test.js?id={containerId}`

`next/script` is not used. A script in the server tree would be part of the document before consent. The element id is `river-aftercare-gtm`. A second call for the same container does nothing. A script error marks the loader failed and does not throw into the page. There is no direct GA4 snippet and no extra analytics library.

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

`select_plan` also requires `plan_type` `essential` or `practice` and `billing_interval` `monthly` or `yearly`. `talk_to_us` may include `plan_type` `group` and must not include a billing interval. Any other extra field drops the event.

`practice_specialty` is the public marketing page, not a patient condition.

## 12. Example synthetic payloads

```json
{
  "event": "page_view",
  "page_category": "specialty",
  "practice_specialty": "dental",
  "page_location": "https://riveraftercare.com.au/dental?utm_source=clinic&utm_medium=email",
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

## 13. Pageview ownership

The application emits `page_view` on the data layer. That is the only pageview.

GTM and GA4 must not also send one. Required container settings:

- GA4 Configuration tag: `send_page_view` = false
- Do not fire that configuration tag on All Pages, History Change, or `gtm.js` in a way that sends a pageview
- One GA4 Event tag named `page_view`, trigger Custom Event `page_view`, consent `analytics_storage` granted
- Map `page_location`, `page_referrer`, and `page_title` from the data layer fields of the same names

`gtm.js` in step 6 of the init sequence is the container bootstrap, not a pageview.

## 14. Successful enquiry event

`submitMarketingContactAction` returns `{ status: "success" }` only after the marketing host check, Turnstile, schema validation, honeypot, and `deliverMarketingContactEnquiry` all succeed. The contact form calls `trackAcceptedCommercialEnquiry` from an effect when that state is reached. The effect does not read form fields.

Honeypot trips, validation errors, Turnstile failures, and mailer failures return `status: "error"` and do not emit the event. A thrown measurement error is swallowed. The success panel does not depend on it.

## 15. Event deduplication

- The container script is inserted once per document.
- `page_view` is ignored when the sanitized `page_location` was just sent. A restored back-forward document may send one more.
- Events that fail the consent or route gate are dropped. They are not queued for later.
- `generate_lead` ignores another success within 1.5 seconds. That covers a duplicate render of the same success. A later success on `/contact`, at least 1.5 seconds afterwards, can count. Refreshing the success panel does not: `useActionState` returns to idle, so the effect does not run again.
- There is no database key for this. A second genuinely accepted enquiry in the same tab can still count.

## 16. Required GTM tags, triggers, and consent

Still to be configured in the container, not in this repository:

| Tag                           | Trigger                                                                      | Consent                                                        |
| ----------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------- |
| GA4 Configuration             | Consent Initialization or Initialization. `send_page_view` false             | Analytics storage granted. All four advertising signals denied |
| GA4 Event `page_view`         | Custom Event `page_view`                                                     | `analytics_storage` granted                                    |
| GA4 Event `demo_cta_click`    | Custom Event `demo_cta_click`                                                | `analytics_storage` granted                                    |
| GA4 Event `demo_view_click`   | Custom Event `demo_view_click`                                               | `analytics_storage` granted                                    |
| GA4 Event `pricing_cta_click` | Custom Event `pricing_cta_click`                                             | `analytics_storage` granted                                    |
| GA4 Event `generate_lead`     | Custom Event `generate_lead`. Mark this as the only conversion in this phase | `analytics_storage` granted                                    |

Do not add Custom HTML tags, Custom JavaScript variables, Google Ads tags, Conversion Linker, enhanced conversions, remarketing, or automatic form / scroll / outbound-click triggers. Advertising consent stays denied, so any future ads tag that requires `ad_storage` must not fire.

Set `ads_data_redaction` true and `url_passthrough` false on the Google tag as well. The application sets both before `gtm.js` loads.

## 17. Required GA4 settings

Still to be configured in GA4:

- `send_page_view` false, as above
- Google Signals off
- Ads personalization off
- Granular location and device data collection off if the property offers it
- No user-provided data, no enhanced conversions, no Measurement Protocol
- Data retention chosen by the founder during review
- Internal traffic filter for staff, if one is wanted, created in GA4 rather than inferred from clinic hostnames
- Exclude URL query parameters other than `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, and `utm_term`

## 18. Cookie scope

GA4's default `cookie_domain: auto` writes `_ga` on `.riveraftercare.com.au`. That cookie would be sent to every clinic subdomain even though those documents never load the tag.

Required GA4 field:

```text
cookie_domain: riveraftercare.com.au
cookie_flags: SameSite=Lax;Secure
cookie_update: false
```

`cookie_domain` must not have a leading dot. The application cannot force this if the container is published with the default. It is an activation blocker. On withdrawal the app expires the known Google cookie names for both the host and the parent domain.

The consent record itself is localStorage, not a parent-domain cookie.

## 19. URL and referrer sanitisation

`page_location` is the page origin plus the allowlisted pathname. The only query keys copied across are `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, and `utm_term`, each matching `^[A-Za-z0-9._~-]{1,80}$`. `gclid`, `fbclid`, email, and every other key are dropped.

`page_referrer` is origin plus pathname only when the referrer host is exactly the current host and the path is allowlisted. Clinic, demo, and staff referrers become an empty string. A privacy or terms referrer becomes an empty string.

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

Unit tests: `tests/google-tag-manager.test.ts`.

Browser network tests: `e2e/google-tag-manager.spec.ts`. They run against the normal Playwright build, which does not set the activation flag and does not call Google. A mock `fetch` to `https://www.google-analytics.com/g/collect` proves that a collector started on a commercial page does not keep running after a full navigation to privacy, terms, or sign-in.

Do not point Preview or this harness at the production container.

## 23. Activation checklist

Leave `NEXT_PUBLIC_GTM_ENABLED` false until all of these are true:

- This implementation is approved and merged
- A production deployment of that revision is verified
- The GTM workspace matches sections 13, 16, 18, and 19
- The GA4 property and measurement id are confirmed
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

- The container, GA4 property, consent configuration inside GTM, cookie domain, and URL overrides are not verified from this repository.
- Sanitised data-layer fields do not by themselves stop automatic collection of the browser URL, referrer, or title.
- CSP does not yet block a Google script on patient or staff documents. Isolation is host separation plus not requesting the script.
- Parent-domain `_ga` cookies are cleared on withdrawal only for names visible to `document.cookie`.
- `generate_lead` has no server-side id. The 1.5 second client window is the duplicate guard.
- Consent expiry does not delete historical Google data.
- Vercel Web Analytics still runs on staff and patient documents, subject to `va-disable` and its existing URL redaction.
- `Tell us about your clinic` is not measured.
