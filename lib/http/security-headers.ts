/**
 * Response headers applied from `next.config.ts`.
 *
 * Framing is denied everywhere except `/api/ui-theme`. That document is the
 * only iframe in the product, and only the local `.localhost` theme sync
 * loads it. Production, preview, demo, and clinic pages do not embed the app.
 * The exception allows loopback HTTP parents only. `X-Frame-Options` is
 * omitted there because `DENY` would block that local frame even when
 * `frame-ancestors` allows it.
 *
 * Asset fallbacks set their own `Content-Security-Policy` after these rules,
 * so that policy must stay at least as strong as `default-src 'none'; sandbox`.
 * This phase does not add a script CSP. Next.js theme and motion bootstraps
 * are inline, and Turnstile loads `challenges.cloudflare.com`. Marketing
 * measurement may load Vercel analytics scripts: development uses
 * `va.vercel-scripts.com`, and production uses the same-origin `/_vercel`
 * scripts. A nonce policy would force marketing pages off static rendering.
 *
 * Google Tag Manager is not given a script-src here. The marketing pages
 * stay static, so a nonce cannot be applied per response, and a script-src
 * that allows the existing Next.js and theme inline scripts needs
 * `'unsafe-inline'`. Phase 1 left script-src unset for that reason. The
 * integration document records the GA4 directives that would be required
 * if a later change accepts that tradeoff. This file still does not add
 * Google hosts, `unsafe-inline`, or `unsafe-eval`.
 *
 * HSTS stays on Vercel's existing header. Do not set it here.
 */

export const NOSNIFF = "nosniff";
export const REFERRER_POLICY = "strict-origin-when-cross-origin";
export const AUTH_REFERRER_POLICY = "no-referrer";
export const FRAME_ANCESTORS_NONE = "frame-ancestors 'none'";
export const LOCAL_THEME_FRAME_ANCESTORS =
  "frame-ancestors http://localhost:* http://*.localhost:*";

export const ASSET_DOCUMENT_CONTENT_SECURITY_POLICY =
  "default-src 'none'; sandbox; frame-ancestors 'none'";

export const PERMISSIONS_POLICY = [
  "accelerometer=()",
  "autoplay=()",
  "bluetooth=()",
  "camera=()",
  "clipboard-read=(self)",
  "clipboard-write=(self)",
  "display-capture=()",
  "encrypted-media=()",
  "fullscreen=()",
  "geolocation=()",
  "gyroscope=()",
  "hid=()",
  "magnetometer=()",
  "microphone=()",
  "midi=()",
  "payment=()",
  "picture-in-picture=()",
  "screen-wake-lock=()",
  "serial=()",
  "usb=()",
  "web-share=()",
].join(", ");

export const FRAMING_DENY_SOURCE = "/:path((?!api/ui-theme$).*)";
export const LOCAL_THEME_SYNC_SOURCE = "/api/ui-theme";

export const SENSITIVE_AUTH_HEADER_SOURCES = [
  "/login",
  "/forgot-password",
  "/reset-password",
  "/accept-invitation",
  "/confirm-email-change",
  "/verify-registration",
  "/register",
  "/api/auth/:path*",
] as const;

type HeaderRule = {
  source: string;
  headers: Array<{ key: string; value: string }>;
};

const BASELINE_HEADERS = [
  { key: "X-Content-Type-Options", value: NOSNIFF },
  { key: "Referrer-Policy", value: REFERRER_POLICY },
  { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
];

const FRAMING_DENY_HEADERS = [
  { key: "Content-Security-Policy", value: FRAME_ANCESTORS_NONE },
  { key: "X-Frame-Options", value: "DENY" },
];

export function securityHeaderRules(): HeaderRule[] {
  return [
    {
      source: "/:path*",
      headers: BASELINE_HEADERS,
    },
    {
      source: FRAMING_DENY_SOURCE,
      headers: FRAMING_DENY_HEADERS,
    },
    {
      source: LOCAL_THEME_SYNC_SOURCE,
      headers: [
        {
          key: "Content-Security-Policy",
          value: LOCAL_THEME_FRAME_ANCESTORS,
        },
      ],
    },
    ...SENSITIVE_AUTH_HEADER_SOURCES.map((source) => ({
      source,
      headers: [{ key: "Referrer-Policy", value: AUTH_REFERRER_POLICY }],
    })),
  ];
}
