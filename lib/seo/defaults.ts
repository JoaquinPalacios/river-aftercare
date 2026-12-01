import { PRODUCT_NAME } from "@/lib/branding/product-name";
import {
  PRIVACY_LAST_UPDATED_ISO,
  TERMS_LAST_UPDATED_ISO,
} from "@/lib/legal/status";
import { INDEXABLE_ROBOTS } from "@/lib/seo/robots-policy";
import type {
  MarketingPageSeoInput,
  MarketingSeoPath,
  PlatformSeoIdentity,
} from "@/lib/seo/types";

export const DEFAULT_PLATFORM_SEO: PlatformSeoIdentity = {
  siteName: PRODUCT_NAME,
  defaultDescription:
    "Patient aftercare software for clinics and practices. Create branded treatment, recovery and home-care instructions patients can reopen by link or QR code.",
  organizationName: PRODUCT_NAME,
  organizationDescription: `${PRODUCT_NAME} is a digital patient aftercare platform for clinics and practices. Teams publish branded treatment, recovery and home-care instructions patients can reopen after an appointment by link or QR code, without an app or login.`,
  publicContactEmail: null,
  defaultOgImagePath: null,
  sameAsUrls: [],
  updatedAt: null,
};

/**
 * Code-owned marketing SEO defaults, including sitemap lastmod.
 *
 * `lastModified` is a calendar date (`YYYY-MM-DD`) of the last material
 * public-page content change for that route (copy, title/description,
 * structured sections, or other indexable SEO content). Sitemap lastmod
 * reads this field. Update it when those change. Do not set it to deploy,
 * build, or sitemap-generation time.
 */
export type MarketingPageSeoDefault = Omit<
  MarketingPageSeoInput,
  "path" | "updatedAt"
> & {
  lastModified: string;
};

export const DEFAULT_MARKETING_PAGE_SEO: Record<
  MarketingSeoPath,
  MarketingPageSeoDefault
> = {
  "/": {
    seoTitle: "Patient Aftercare Software for Clinics | River Aftercare",
    metaDescription:
      "Digital patient aftercare software for Australian clinics. Create and share branded treatment instructions, recovery guidance and home-care plans by link or QR code.",
    ogTitle: "Aftercare that still feels like your clinic",
    ogDescription:
      "Give patients clear, branded guidance they can reopen after they leave—without an app or patient login.",
    ogImagePath: null,
    index: INDEXABLE_ROBOTS.index,
    follow: INDEXABLE_ROBOTS.follow,
    lastModified: "2026-11-25",
  },
  "/pricing": {
    seoTitle: "Patient Aftercare Software Pricing | River Aftercare",
    metaDescription: `Compare ${PRODUCT_NAME} Essential, Practice and Group plans for branded patient aftercare. Australian dollar pricing, with a 14-day trial on Essential and Practice.`,
    ogTitle: null,
    ogDescription: null,
    ogImagePath: null,
    index: INDEXABLE_ROBOTS.index,
    follow: INDEXABLE_ROBOTS.follow,
    lastModified: "2026-11-25",
  },
  "/contact": {
    seoTitle: "Request a Demo | River Aftercare",
    metaDescription: `See how ${PRODUCT_NAME} helps clinics and practices deliver branded treatment and recovery guidance patients can reopen after their appointment.`,
    ogTitle: null,
    ogDescription: null,
    ogImagePath: null,
    index: INDEXABLE_ROBOTS.index,
    follow: INDEXABLE_ROBOTS.follow,
    lastModified: "2026-10-09",
  },
  "/about": {
    seoTitle: "About River Aftercare | Digital Patient Aftercare",
    metaDescription: `${PRODUCT_NAME} helps clinics and practices deliver clear, branded treatment, recovery and home-care instructions after the appointment.`,
    ogTitle: null,
    ogDescription: null,
    ogImagePath: null,
    index: INDEXABLE_ROBOTS.index,
    follow: INDEXABLE_ROBOTS.follow,
    lastModified: "2026-09-16",
  },
  "/privacy": {
    seoTitle: "Privacy Policy",
    metaDescription: `How ${PRODUCT_NAME} handles personal information on the public website, clinic and staff accounts, business communications, and clinic-branded aftercare pages.`,
    ogTitle: null,
    ogDescription: null,
    ogImagePath: null,
    index: INDEXABLE_ROBOTS.index,
    follow: INDEXABLE_ROBOTS.follow,
    lastModified: PRIVACY_LAST_UPDATED_ISO,
  },
  "/terms": {
    seoTitle: "Terms & Conditions",
    metaDescription: `Terms for using ${PRODUCT_NAME}, a B2B aftercare publishing platform for healthcare practices.`,
    ogTitle: null,
    ogDescription: null,
    ogImagePath: null,
    index: INDEXABLE_ROBOTS.index,
    follow: INDEXABLE_ROBOTS.follow,
    lastModified: TERMS_LAST_UPDATED_ISO,
  },
  "/clinics": {
    seoTitle:
      "Digital Aftercare for Dental, Allied Health & Cosmetic Clinics | River Aftercare",
    metaDescription:
      "Explore digital patient aftercare for dental, physiotherapy, chiropractic and cosmetic clinics. One branded platform, adapted to different treatment and recovery workflows.",
    ogTitle: "Patient aftercare for treatment-based clinics",
    ogDescription:
      "Explore digital patient aftercare for dental, physiotherapy, chiropractic and cosmetic clinics. One branded platform, adapted to different treatment and recovery workflows.",
    ogImagePath: null,
    index: INDEXABLE_ROBOTS.index,
    follow: INDEXABLE_ROBOTS.follow,
    lastModified: "2026-11-25",
  },
  "/dental": {
    seoTitle: "Dental Aftercare & Postoperative Instructions | River Aftercare",
    metaDescription:
      "Digital dental aftercare software for practices. Create and share branded postoperative instructions, recovery guidance and patient home-care information.",
    ogTitle: "Dental Aftercare & Postoperative Instructions | River Aftercare",
    ogDescription:
      "Digital dental aftercare software for practices. Create and share branded postoperative instructions, recovery guidance and patient home-care information.",
    ogImagePath: null,
    index: true,
    follow: true,
    lastModified: "2026-11-25",
  },
  "/physiotherapy": {
    seoTitle: "Physiotherapy Aftercare & Home Exercise Plans | River Aftercare",
    metaDescription:
      "Create and share branded home exercise plans, recovery guidance and patient home-care instructions for physiotherapy clinics, accessible by link or QR code.",
    ogTitle: "Physiotherapy Aftercare & Home Exercise Plans | River Aftercare",
    ogDescription:
      "Create and share branded home exercise plans, recovery guidance and patient home-care instructions for physiotherapy clinics, accessible by link or QR code.",
    ogImagePath: null,
    index: true,
    follow: true,
    lastModified: "2026-11-25",
  },
  "/chiropractic": {
    seoTitle: "Chiropractic Patient Aftercare Software | River Aftercare",
    metaDescription:
      "Digital patient instructions and home-care guidance for chiropractic practices. Share practice-branded aftercare patients can revisit between appointments.",
    ogTitle: "Chiropractic Patient Aftercare Software | River Aftercare",
    ogDescription:
      "Digital patient instructions and home-care guidance for chiropractic practices. Share practice-branded aftercare patients can revisit between appointments.",
    ogImagePath: null,
    index: true,
    follow: true,
    lastModified: "2026-11-25",
  },
  "/cosmetic-clinics": {
    seoTitle: "Cosmetic & Aesthetic Aftercare Software | River Aftercare",
    metaDescription:
      "Digital aftercare software for cosmetic and aesthetic clinics. Create branded post-treatment instructions patients and clients can revisit by link or QR code.",
    ogTitle: "Cosmetic & Aesthetic Aftercare Software | River Aftercare",
    ogDescription:
      "Digital aftercare software for cosmetic and aesthetic clinics. Create branded post-treatment instructions patients and clients can revisit by link or QR code.",
    ogImagePath: null,
    index: true,
    follow: true,
    lastModified: "2026-11-25",
  },
  "/oral-surgery": {
    seoTitle: "Oral Surgery Aftercare Software | River Aftercare",
    metaDescription:
      "Digital aftercare for oral surgery practices. Share clinic-branded postoperative instructions patients can reopen by link or QR code, without an app or login.",
    ogTitle: "Oral Surgery Aftercare Software | River Aftercare",
    ogDescription:
      "Digital aftercare for oral surgery practices. Share clinic-branded postoperative instructions patients can reopen by link or QR code, without an app or login.",
    ogImagePath: "/marketing/og/oral-surgery.png",
    index: true,
    follow: true,
    lastModified: "2026-11-30",
  },
  "/podiatry": {
    seoTitle: "Podiatry Patient Aftercare Software | River Aftercare",
    metaDescription:
      "Digital aftercare for podiatry practices. Share clinic-branded post-treatment and home-care guidance patients can revisit between appointments.",
    ogTitle: "Podiatry Patient Aftercare Software | River Aftercare",
    ogDescription:
      "Digital aftercare for podiatry practices. Share clinic-branded post-treatment and home-care guidance patients can revisit between appointments.",
    ogImagePath: "/marketing/og/podiatry.png",
    index: true,
    follow: true,
    lastModified: "2026-12-01",
  },
  "/dermatology": {
    seoTitle: "Dermatology Aftercare Software | River Aftercare",
    metaDescription:
      "Digital aftercare for dermatology practices. Share clinic-approved guidance after skin procedures that patients can reopen by link or QR code.",
    ogTitle: "Dermatology Aftercare Software | River Aftercare",
    ogDescription:
      "Digital aftercare for dermatology practices. Share clinic-approved guidance after skin procedures that patients can reopen by link or QR code.",
    ogImagePath: "/marketing/og/dermatology.png",
    index: true,
    follow: true,
    lastModified: "2026-11-30",
  },
  "/ophthalmology": {
    seoTitle: "Ophthalmology Patient Aftercare Software | River Aftercare",
    metaDescription:
      "Digital aftercare for ophthalmology practices. Share clinician-approved recovery guidance patients and carers can reopen by link or QR code.",
    ogTitle: "Ophthalmology Patient Aftercare Software | River Aftercare",
    ogDescription:
      "Digital aftercare for ophthalmology practices. Share clinician-approved recovery guidance patients and carers can reopen by link or QR code.",
    ogImagePath: "/marketing/og/ophthalmology.png",
    index: true,
    follow: true,
    lastModified: "2026-12-01",
  },
};

export function marketingPageSeoFields(
  path: MarketingSeoPath
): Omit<MarketingPageSeoInput, "path" | "updatedAt"> {
  const { lastModified, ...fields } = DEFAULT_MARKETING_PAGE_SEO[path];
  void lastModified;
  return fields;
}

export const MARKETING_PAGE_LABELS: Record<MarketingSeoPath, string> = {
  "/": "Home",
  "/pricing": "Pricing",
  "/contact": "Contact",
  "/about": "About",
  "/privacy": "Privacy Policy",
  "/terms": "Terms & Conditions",
  "/clinics": "Clinics",
  "/dental": "Dental",
  "/oral-surgery": "Oral surgery",
  "/physiotherapy": "Physiotherapy",
  "/chiropractic": "Chiropractic",
  "/podiatry": "Podiatry",
  "/cosmetic-clinics": "Cosmetic & aesthetic",
  "/dermatology": "Dermatology",
  "/ophthalmology": "Ophthalmology",
};

export const TITLE_GUIDE_LENGTH = 60;
export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_GUIDE_LENGTH = 160;
export const DESCRIPTION_MAX_LENGTH = 320;
export const ORGANIZATION_DESCRIPTION_MAX_LENGTH = 400;
export const SITE_NAME_MAX_LENGTH = 80;
