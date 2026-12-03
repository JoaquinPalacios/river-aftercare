import type { Metadata } from "next";

import { geistMono, geistSans } from "@/lib/branding/fonts";
import { PRODUCT_NAME } from "@/lib/branding/product-name";
import { PRODUCT_HEAD_METADATA } from "@/lib/seo/icons";
import { PRIVATE_ROBOTS } from "@/lib/seo/robots-policy";
import {
  MARKETING_THEME_STORAGE_KEY,
  PORTAL_THEME_STORAGE_KEY,
  PRODUCT_THEME_COOKIE_NAME,
  PRODUCT_THEME_QUERY_PARAM,
  productThemeCookieDomain,
  themePreferenceBootstrapScript,
} from "@/lib/branding/theme-preference";
import { getRootDomain } from "@/lib/tenancy/root-domain";
import { NavigationProgress } from "@/app/components/navigation-progress";
import { VercelSpeedInsights } from "@/lib/telemetry/vercel-speed-insights";
import { VercelWebAnalytics } from "@/lib/telemetry/vercel-web-analytics";

import "./staff.css";

export const metadata: Metadata = {
  title: PRODUCT_NAME,
  description: `Clinic aftercare portal for ${PRODUCT_NAME}.`,
  robots: PRIVATE_ROBOTS,
  ...PRODUCT_HEAD_METADATA,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieDomain = productThemeCookieDomain(getRootDomain());

  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-theme-cookie-domain={cookieDomain}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <script
          dangerouslySetInnerHTML={{
            __html: themePreferenceBootstrapScript(PORTAL_THEME_STORAGE_KEY, {
              fallbackStorageKey: MARKETING_THEME_STORAGE_KEY,
              cookieName: PRODUCT_THEME_COOKIE_NAME,
              queryParam: PRODUCT_THEME_QUERY_PARAM,
              defaultPreference: "system",
            }),
          }}
        />
        <NavigationProgress />
        {children}
        <VercelWebAnalytics />
        <VercelSpeedInsights />
      </body>
    </html>
  );
}
