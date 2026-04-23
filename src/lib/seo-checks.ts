/**
 * Static SEO lint — runs client-side on every draft change, no LLM.
 * Produces a 0-100 score + a list of findings the SEO panel displays.
 *
 * Keep checks cheap and deterministic: this executes on every keystroke.
 * Heavy / contextual reasoning goes through the /analyze-seo Claude route.
 */

import type { Data } from "@puckeditor/core";
import type {
  PageSeo,
  SeoAuditResult,
  SeoFinding,
} from "@/lib/seo-types";

type AuditInput = {
  slug: string;
  pageTitle: string;
  seo: PageSeo | null;
  data: Data;
};

/**
 * Walks the Puck content tree and extracts text useful for SEO checks:
 * heading text by level, paragraph text, button labels, image alt strings.
 * Recurses through slot-bearing blocks (Section.content, Columns.col1..col4,
 * Grid.items) so nested content counts too.
 */
type ExtractedText = {
  headings: Array<{ level: number; text: string }>;
  paragraphs: string[];
  buttons: string[];
  images: Array<{ alt: string; src: string }>;
  blockCount: number;
};

function extractText(data: Data): ExtractedText {
  const out: ExtractedText = {
    headings: [],
    paragraphs: [],
    buttons: [],
    images: [],
    blockCount: 0,
  };

  const visit = (block: unknown) => {
    if (!block || typeof block !== "object") return;
    const b = block as { type?: string; props?: Record<string, unknown> };
    if (!b.type) return;
    out.blockCount += 1;

    const props = b.props ?? {};
    switch (b.type) {
      case "Heading": {
        const level = typeof props.level === "number" ? props.level : 2;
        const text = typeof props.text === "string" ? props.text : "";
        out.headings.push({ level, text });
        break;
      }
      case "Paragraph": {
        if (typeof props.text === "string") out.paragraphs.push(props.text);
        break;
      }
      case "Button": {
        if (typeof props.label === "string") out.buttons.push(props.label);
        break;
      }
      case "Image": {
        out.images.push({
          alt: typeof props.alt === "string" ? props.alt : "",
          src: typeof props.src === "string" ? props.src : "",
        });
        break;
      }
      case "Hero":
      case "HowItWorks":
      case "WhyCardoor":
      case "Testimonials":
      case "SoldGrid":
      case "FAQ":
      case "FinalCTA": {
        // Composite blocks expose a title field that renders as H2-ish.
        if (typeof props.title === "string") {
          out.headings.push({ level: 2, text: props.title });
        }
        if (typeof props.lede === "string") out.paragraphs.push(props.lede);
        break;
      }
    }

    // Recurse into slot-bearing container blocks.
    for (const key of ["content", "col1", "col2", "col3", "col4", "items"]) {
      const slot = props[key];
      if (Array.isArray(slot)) {
        for (const child of slot) visit(child);
      }
    }
  };

  for (const block of data.content ?? []) visit(block);
  return out;
}

function tokenizeSlug(slug: string): string[] {
  return slug
    .toLowerCase()
    .replace(/\//g, "-")
    .split("-")
    .filter((t) => t.length >= 3 && !["the", "and", "for", "with"].includes(t));
}

function find(
  findings: SeoFinding[],
  id: string,
  severity: SeoFinding["severity"],
  message: string,
  deduction: number,
  fix?: SeoFinding["fix"]
) {
  findings.push({ id, severity, message, deduction, fix });
}

export function auditPage(input: AuditInput): SeoAuditResult {
  const findings: SeoFinding[] = [];
  const text = extractText(input.data);
  const seo = input.seo ?? {};

  // --- Meta: title ---
  const title = (seo.title ?? "").trim();
  if (!title) {
    find(
      findings,
      "title-missing",
      "error",
      "Page title (<title>) is empty — search engines will use the global 'CarDoor' fallback.",
      15,
      { field: "title", value: input.pageTitle }
    );
  } else if (title.length < 30) {
    find(
      findings,
      "title-short",
      "warn",
      `Title is ${title.length} chars — aim for 30-60 to give search engines more context.`,
      5
    );
  } else if (title.length > 65) {
    find(
      findings,
      "title-long",
      "warn",
      `Title is ${title.length} chars — search engines truncate around 60.`,
      5
    );
  }

  // --- Meta: description ---
  const description = (seo.description ?? "").trim();
  if (!description) {
    find(
      findings,
      "desc-missing",
      "error",
      "Meta description is empty — Google will synthesize one from your content, often badly.",
      12
    );
  } else if (description.length < 100) {
    find(
      findings,
      "desc-short",
      "warn",
      `Description is ${description.length} chars — aim for 120-160 for a useful snippet.`,
      4
    );
  } else if (description.length > 170) {
    find(
      findings,
      "desc-long",
      "warn",
      `Description is ${description.length} chars — search engines truncate around 160.`,
      4
    );
  }

  // --- Meta: OG image ---
  const ogImage = (seo.ogImage ?? "").trim();
  if (!ogImage) {
    find(
      findings,
      "og-missing",
      "info",
      "No social share image — links posted to LinkedIn / Twitter / Slack will look blank.",
      6
    );
  }

  // --- Structure: H1 ---
  const h1s = text.headings.filter((h) => h.level === 1);
  if (h1s.length === 0) {
    find(
      findings,
      "h1-missing",
      "error",
      "No H1 heading on the page — search engines use H1 as the primary topic signal.",
      12
    );
  } else if (h1s.length > 1) {
    find(
      findings,
      "h1-multiple",
      "warn",
      `${h1s.length} H1 headings on this page — only one should be the top-level subject.`,
      6
    );
  }

  // --- Structure: paragraph + CTA ---
  if (text.paragraphs.length === 0) {
    find(
      findings,
      "no-paragraphs",
      "warn",
      "No paragraph text on the page — crawlers won't find supporting copy.",
      6
    );
  }
  if (text.buttons.length === 0) {
    find(
      findings,
      "no-cta",
      "info",
      "No Button block — marketing pages typically need a clear CTA.",
      4
    );
  }

  // --- Alt text ---
  const missingAlt = text.images.filter((i) => !i.alt.trim());
  if (missingAlt.length > 0) {
    find(
      findings,
      "alt-missing",
      "warn",
      `${missingAlt.length} image${missingAlt.length === 1 ? "" : "s"} missing alt text — hurts accessibility and image SEO.`,
      Math.min(10, missingAlt.length * 3)
    );
  }

  // --- Slug ↔ content alignment ---
  const slugTokens = tokenizeSlug(input.slug);
  if (slugTokens.length > 0) {
    const h1Text = h1s.map((h) => h.text).join(" ").toLowerCase();
    const descText = description.toLowerCase();
    const titleText = title.toLowerCase();
    const combined = `${h1Text} ${descText} ${titleText}`;
    const matchingTokens = slugTokens.filter((t) => combined.includes(t));
    if (matchingTokens.length === 0) {
      find(
        findings,
        "slug-alignment",
        "warn",
        `Your URL hints at "${slugTokens.join(", ")}" but your title, description, and H1 don't mention any of those terms.`,
        8
      );
    }
  }

  // --- Block count sanity ---
  if (text.blockCount < 3) {
    find(
      findings,
      "thin-page",
      "info",
      "Page feels thin (fewer than 3 blocks) — search engines downrank low-content pages.",
      4
    );
  } else if (text.blockCount > 30) {
    find(
      findings,
      "bloated-page",
      "info",
      `Page has ${text.blockCount} blocks — consider splitting long pages for readability + performance.`,
      2
    );
  }

  // --- Canonical URL sanity ---
  const canonical = (seo.canonicalUrl ?? "").trim();
  if (canonical && !/^https?:\/\//i.test(canonical)) {
    find(
      findings,
      "canonical-scheme",
      "error",
      "Canonical URL must start with http:// or https://.",
      6
    );
  }

  const totalDeduction = findings.reduce((sum, f) => sum + f.deduction, 0);
  const score = Math.max(0, Math.min(100, 100 - totalDeduction));

  // Sort: errors first, then warns, then infos; within each, bigger deductions first.
  const sevRank = { error: 0, warn: 1, info: 2 } as const;
  findings.sort((a, b) =>
    sevRank[a.severity] !== sevRank[b.severity]
      ? sevRank[a.severity] - sevRank[b.severity]
      : b.deduction - a.deduction
  );

  return { score, findings };
}
