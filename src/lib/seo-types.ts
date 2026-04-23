/**
 * Shared SEO types — persisted as JSON in Page.seo, edited via Puck root
 * props, and rendered by generateMetadata() in the public page route.
 */

export type PageSeo = {
  title?: string;
  description?: string;
  ogImage?: string;
  canonicalUrl?: string;
  noindex?: boolean;
  keywords?: string[];
};

export type SeoFindingSeverity = "error" | "warn" | "info";

export type SeoFinding = {
  id: string;
  severity: SeoFindingSeverity;
  message: string;
  /** Score deduction if this finding is present (positive number). */
  deduction: number;
  /** Optional auto-fillable value the editor can one-click apply. */
  fix?: { field: keyof PageSeo; value: string };
};

export type SeoAuditResult = {
  score: number; // 0–100
  findings: SeoFinding[];
};

export const DEFAULT_SEO: PageSeo = {
  title: "",
  description: "",
  ogImage: "",
  canonicalUrl: "",
  noindex: false,
  keywords: [],
};
