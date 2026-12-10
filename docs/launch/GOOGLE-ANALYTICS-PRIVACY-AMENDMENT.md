# Draft privacy amendment — optional marketing analytics

**Status: superseded for publication. Not legal advice. Not a compliance claim.**

On 10 December 2026 the founder approved publication of Privacy sections 9, 10 and 11. The published Privacy Policy is `lib/legal/privacy.ts`, dated `2026-12-10`. Do not replace that published text from this draft. The description of "current section 9" below is the 28 November 2026 wording, kept as the review record. Google Tag Manager stays off until the activation checklist in [../architecture/GOOGLE-TAG-MANAGER.md](../architecture/GOOGLE-TAG-MANAGER.md) is complete.

## Technical correction before this draft is published

Vercel Web Analytics and Speed Insights do **not** run on all three application surfaces. The implementation in [../architecture/VERCEL-MEASUREMENT.md](../architecture/VERCEL-MEASUREMENT.md) loads them only on the public marketing allowlist at `riveraftercare.com.au`, including `/privacy` and `/terms`. Patient guides, clinic hostnames, the demo hostname, and the staff application do not load either script.

Any published wording that says those hosting tools measure the staff portal or patient guides would be inaccurate. The paragraph below is the technical description to give the legal reviewer. It is not approved legal text.

## Why the current section 9 would be inaccurate

Section 9 currently says River Aftercare uses privacy-focused, aggregated web analytics through its hosting infrastructure and does not use that information to build behavioural advertising profiles. It also says behavioural advertising pixels and cookie-based advertising trackers are not currently used, and that the Policy will be updated if that changes.

Once Google Analytics is enabled, even with advertising storage denied:

- Google Tag Manager and Google Analytics 4 are a second measurement system, not the existing Vercel hosting measurement.
- Google can process IP addresses, device and browser characteristics, and the page URL as part of operating the tag. River Aftercare not sending form fields does not mean Google receives no personal information.
- Cookies such as `_ga` can identify a browser across visits on the marketing site.
- Advertising features are not part of this phase, but the Policy should not imply that a later advertising use can be added silently.

Section 10 names Google for email routing. It does not name Google Analytics. Section 11 already says information processed through Google may be processed outside Australia. A published update should say that marketing analytics can be included in that processing.

## Proposed replacement for the analytics paragraphs in section 9

Keep the existing paragraphs on the staff session cookie, appearance preferences, Turnstile, and Stripe-hosted pages. Replace the two analytics paragraphs with wording in this direction:

> River Aftercare's public commercial website at riveraftercare.com.au may use optional analytics to understand how that website is used and to improve it for clinics and practices. This measurement is off until a visitor chooses Accept analytics. Decline optional analytics leaves the website and demo enquiry form usable.
>
> When analytics is accepted, Google Tag Manager loads Google Analytics 4 on the commercial marketing pages only. The measurement records page views and a small set of commercial actions, such as choosing a plan or a successfully accepted enquiry. It is not used to record contact-form contents, patient information, clinical guides, or account identifiers. Accepting analytics does not turn on advertising cookies or advertising personalisation.
>
> Patient aftercare guides, clinic subdomains, the demo clinic, and the staff application do not load Google Tag Manager or Google Analytics.
>
> The choice is stored in the browser on riveraftercare.com.au for up to 180 days. Privacy preferences in the footer can change or withdraw it. Withdrawal stops future measurement in that browser. It does not delete information Google may already hold.
>
> Google Analytics may set a first-party cookie such as `_ga` on riveraftercare.com.au. Choosing Decline optional analytics, or withdrawing that choice later, removes that cookie in the browser, including on the privacy and terms pages where Google Tag Manager is not loaded. Withdrawal does not delete information Google may already hold.
>
> River Aftercare also uses Vercel Web Analytics and Vercel Speed Insights on its public marketing pages, including the privacy and terms pages. Those tools are not loaded on patient aftercare guides, clinic or demo hostnames, or the staff application. They are separate from Google Analytics. The marketing measurement does not include the page's query string or fragment. It is not used to record contact-form contents, patient information, clinical guide identifiers, or account tokens.
>
> River Aftercare does not currently use Google Ads, remarketing, or advertising pixels. If advertising measurement is introduced, this Policy will be updated before that measurement is enabled.

## Proposed addition to section 10

Add Google Analytics, operated by Google, as a service provider for optional measurement of the public commercial website. State that contact-form contents, patient guides, and clinic account data are not sent to Google Analytics for this purpose. Keep the existing sentence that personal information is not sold.

## Proposed addition to section 11

State that optional marketing analytics, when a visitor has accepted it, may be processed by Google outside Australia, including in the United States. This is the same overseas-processing disclosure already used for other Google services, applied specifically to analytics.

## What this draft does not say

- It does not say Google collects no personal information.
- It does not say the implementation complies with the Privacy Act, the APPs, or any other law.
- It does not authorise Google Signals, advertising personalisation, enhanced conversions, or Customer Match.
