/**
 * Design source to CarDoor block translator.
 *
 * Accepts structured Figma data or Stitch HTML/CSS exports, asks Claude for
 * native builder blocks, and validates every returned block before it can be
 * stored. Complex imported regions can fall back to ElementContainer, but
 * semantic CarDoor blocks should be preferred whenever the intent is obvious.
 */

import type { SimplifiedFigmaNode } from "./figma";
import type { SimplifiedHtmlDesign } from "./imported-html";
import {
  sanitizeImportedCss,
  sanitizeImportedHtml,
} from "./imported-html";
import { DEFAULT_APPEARANCE, type Appearance } from "./appearance";
import { callClaudeCli, stripJsonFences } from "./claude-cli";

export type DesignSource =
  | {
      sourceType: "figma-url";
      figmaNode: SimplifiedFigmaNode;
      screenshotUrl: string | null;
    }
  | {
      sourceType: "stitch-html";
      html: string;
      css?: string;
      summary: SimplifiedHtmlDesign;
    };

export type TranslatedBlock = {
  type: string;
  props: Record<string, unknown> & { id: string };
};

export type TranslationResult =
  | {
      ok: true;
      content: TranslatedBlock[];
      model: string;
      blockCount: number;
      via: "cli" | "api";
    }
  | {
      ok: false;
      error: string;
    };

const ALLOWED_TYPES = new Set([
  "Hero",
  "HowItWorks",
  "WhyCardoor",
  "Testimonials",
  "SoldGrid",
  "FAQ",
  "FinalCTA",
  "Section",
  "Columns",
  "Grid",
  "Heading",
  "Paragraph",
  "Button",
  "Divider",
  "Space",
  "Image",
  "Icon",
  "StatCard",
  "Header",
  "Footer",
  "Video",
  "ElementContainer",
]);

const BLOCK_SCHEMA_DOC = `AVAILABLE BLOCKS (use only these; any "type" not in this list will be dropped):

Composite marketing blocks (prefer these when a design section clearly matches):
- Hero: { eyebrow?: string, title: string, titleSize?: number, lede?: string, ctaLabel?: string, ctaHref?: string }
- HowItWorks: { kicker?: string, title: string, titleSize?: number, steps: Array<{ num: string, title: string, desc: string }> }
- WhyCardoor: { kicker?: string, title: string, titleSize?: number, lede?: string, items: Array<{ stat: string, suffix?: string, title: string, desc: string }> }
- Testimonials: { kicker?: string, title: string, titleSize?: number, rating?: string, ratingDetail?: string, items: Array<{ quote: string, name: string, detail?: string }> }
- SoldGrid: { kicker?: string, title: string, titleSize?: number, items: Array<{ who: string, model: string, price: string }> }
- FAQ: { kicker?: string, title: string, titleSize?: number, items: Array<{ question: string, answer: string }> }
- FinalCTA: { title: string, emphasis?: string, lede?: string, primaryLabel?: string, primaryHref?: string, secondaryLabel?: string, secondaryHref?: string }
- Header: { logoText: string, links: Array<{ label: string, href: string }>, ctaLabel?: string, ctaHref?: string, sticky?: boolean }
- Footer: { brandText: string, brandTagline?: string, columns: Array<{ heading: string, links: Array<{ label: string, href: string }> }>, copyright: string }

Layout blocks:
- Section: { content: Array<block>, appearance?: { bg?: "#hex", fg?: "#hex", paddingY?: number, radius?: number } }
- Columns: { columnCount: 2|3|4, gap: number, col1: Array<block>, col2: Array<block>, col3?: Array<block>, col4?: Array<block> }
- Grid: { items: Array<block>, minColumnWidth: number, gap: number }
- ElementContainer: { label: string, html: string, css?: string, notes?: string, maxWidth?: number, height?: number, paddingY?: number, background?: string, radius?: number }

Leaf content blocks:
- Heading: { text: string, level: 1|2|3|4, size?: number, weight?: ""|"400"|"500"|"600"|"700"|"800", align?: "left"|"center"|"right" }
- Paragraph: { text: string, size: "sm"|"md"|"lg", align?: "left"|"center"|"right" }
- Button: { label: string, href: string, variant: "primary"|"secondary"|"ghost", newTab?: boolean, align?: "left"|"center"|"right" }
- Image: { src: string, alt: string, maxWidth?: number, aspectRatio?: "auto"|"21/9"|"16/9"|"4/3"|"1/1"|"4/5", rounded?: number, align?: "left"|"center"|"right", caption?: string }
- Icon: { iconName: string, size?: number, color?: string, strokeWidth?: number, align?: "left"|"center"|"right" }
- StatCard: { iconName: string, metric: string, metricSuffix?: string, label: string, description?: string, align?: "left"|"center" }
- Video: { url: string, aspectRatio: "16/9"|"4/3"|"1/1"|"9/16"|"21/9", maxWidth?: number, align?: "left"|"center"|"right" }
- Divider: {}
- Space: { height: number }

RULES:
1. Every block MUST have a unique "id" string and a "type" from the list above.
2. Preserve source text verbatim in text props. Do not paraphrase, translate, or invent copy.
3. Prefer semantic CarDoor blocks over ElementContainer when the design intent is clear.
4. Use ElementContainer only for complex or high-fidelity regions that cannot be represented well as native blocks yet.
5. Do not output one full-page Image as the imported design. That repeats the screenshot failure.
6. Skip purely decorative nodes, empty wrappers, blurs, scripts, and tracking code.
7. Return ONLY valid JSON. No markdown, no prose, no code fences.`;

const SYSTEM_PROMPT = `You are translating external design source into editable CarDoor page-builder blocks.

Your output is consumed by code that writes directly to a database, so:
- Output ONLY a JSON object matching { "content": TranslatedBlock[] }.
- No prose, no markdown fences, no explanations.
- If a section is unclear, wrap that section in ElementContainer instead of inventing copy.
- Every block type must appear in the allowed list. Every block needs an id.`;

type AnthropicMessage = {
  role: "user";
  content: Array<
    | { type: "text"; text: string }
    | { type: "image"; source: { type: "url"; url: string } }
  >;
};

type AnthropicResponse = {
  content?: Array<{ type: string; text?: string }>;
  model?: string;
  error?: { message?: string };
};

function sanitizeBlock(
  raw: unknown,
  idx: number,
  source: DesignSource
): TranslatedBlock | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const type = typeof obj.type === "string" ? obj.type : null;
  if (!type || !ALLOWED_TYPES.has(type)) return null;

  const props = (obj.props && typeof obj.props === "object"
    ? (obj.props as Record<string, unknown>)
    : {}) as Record<string, unknown>;

  const id =
    typeof props.id === "string" && props.id.length > 0
      ? props.id
      : `${type}-import-${idx}-${Math.random().toString(36).slice(2, 8)}`;

  if (props.appearance && typeof props.appearance === "object") {
    const a = props.appearance as Partial<Appearance>;
    props.appearance = { ...DEFAULT_APPEARANCE, ...a };
  }

  if (type === "Section" && Array.isArray(props.content)) {
    props.content = (props.content as unknown[])
      .map((child, childIdx) => sanitizeBlock(child, childIdx, source))
      .filter((child): child is TranslatedBlock => child !== null);
  }

  if (type === "Columns") {
    for (const key of ["col1", "col2", "col3", "col4"]) {
      if (Array.isArray(props[key])) {
        props[key] = (props[key] as unknown[])
          .map((child, childIdx) => sanitizeBlock(child, childIdx, source))
          .filter((child): child is TranslatedBlock => child !== null);
      }
    }
  }

  if (type === "Grid" && Array.isArray(props.items)) {
    props.items = (props.items as unknown[])
      .map((child, childIdx) => sanitizeBlock(child, childIdx, source))
      .filter((child): child is TranslatedBlock => child !== null);
  }

  if (type === "ElementContainer") {
    const fallback = source.sourceType === "stitch-html" ? source : null;
    props.label =
      typeof props.label === "string" && props.label.trim()
        ? props.label
        : "Imported Stitch element";
    props.html = sanitizeImportedHtml(
      typeof props.html === "string" && props.html.trim()
        ? props.html
        : fallback?.html ?? ""
    );
    props.css = sanitizeImportedCss(
      typeof props.css === "string" ? props.css : fallback?.css ?? ""
    );
    props.notes =
      typeof props.notes === "string"
        ? props.notes
        : "Fallback wrapper for imported design that needs manual refinement.";
    props.maxWidth = normalizeNumber(props.maxWidth, 0);
    props.height = normalizeNumber(props.height, 560);
    props.paddingY = normalizeNumber(props.paddingY, 32);
    props.background = typeof props.background === "string" ? props.background : "";
    props.radius = normalizeNumber(props.radius, 16);
  }

  return { type, props: { ...props, id } };
}

function validateTranslation(
  parsed: unknown,
  source: DesignSource
): TranslatedBlock[] {
  if (!parsed || typeof parsed !== "object") return [];
  const content = (parsed as { content?: unknown }).content;
  if (!Array.isArray(content)) return [];
  return content
    .map((block, idx) => sanitizeBlock(block, idx, source))
    .filter((block): block is TranslatedBlock => block !== null);
}

export function buildElementContainerFallback(
  source: Extract<DesignSource, { sourceType: "stitch-html" }>
): TranslatedBlock {
  return {
    type: "ElementContainer",
    props: {
      id: `ElementContainer-stitch-${Math.random().toString(36).slice(2, 8)}`,
      label: "Imported Stitch element",
      html: sanitizeImportedHtml(source.html),
      css: sanitizeImportedCss(source.css ?? ""),
      notes:
        "Local fallback: translation was unavailable or could not map this design into native blocks.",
      maxWidth: 0,
      height: 640,
      paddingY: 32,
      background: "",
      radius: 16,
    },
  };
}

async function callAnthropicApi(
  prompt: string,
  imageUrl: string | null,
  apiKey: string,
  model: string
): Promise<{ text: string; model: string }> {
  const userContent: AnthropicMessage["content"] = [
    { type: "text", text: prompt },
  ];
  if (imageUrl) {
    userContent.unshift({
      type: "image",
      source: { type: "url", url: imageUrl },
    });
  }

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 9000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userContent }],
    }),
  });

  if (!res.ok) {
    let detail = "";
    try {
      const body = (await res.json()) as AnthropicResponse;
      detail = body.error?.message ?? "";
    } catch {
      /* noop */
    }
    throw new Error(
      `Anthropic API ${res.status}${detail ? `: ${detail}` : ""}`
    );
  }

  const body = (await res.json()) as AnthropicResponse;
  const text = body.content?.find((item) => item.type === "text")?.text ?? "";
  if (!text) throw new Error("Empty response from Anthropic API");
  return { text, model: body.model ?? model };
}

export async function translateDesignToBlocks(params: {
  source: DesignSource;
  apiKey?: string | null;
  preferCli?: boolean;
  model?: string;
}): Promise<TranslationResult> {
  const model = params.model ?? "claude-sonnet-4-6";
  const preferCli = params.preferCli ?? true;
  const prompt = buildPrompt(params.source);
  const imageUrl =
    params.source.sourceType === "figma-url" ? params.source.screenshotUrl : null;

  let text: string | null = null;
  let usedVia: "cli" | "api" | null = null;
  let usedModel = model;
  const errors: string[] = [];

  if (preferCli) {
    try {
      const full = `${SYSTEM_PROMPT}\n\n---\n\n${prompt}`;
      const result = await callClaudeCli(full, { model });
      text = result.text;
      usedModel = result.model;
      usedVia = "cli";
    } catch (error) {
      errors.push(
        `CLI failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  if (!text && params.apiKey) {
    try {
      const result = await callAnthropicApi(prompt, imageUrl, params.apiKey, model);
      text = result.text;
      usedModel = result.model;
      usedVia = "api";
    } catch (error) {
      errors.push(
        `API failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  if (!text || !usedVia) {
    return {
      ok: false,
      error: errors.length
        ? errors.join(" | ")
        : "No translation path available (install `claude` CLI or set ANTHROPIC_API_KEY)",
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonFences(text));
  } catch {
    return {
      ok: false,
      error: `${usedVia} response was not valid JSON after stripping fences`,
    };
  }

  const content = validateTranslation(parsed, params.source);
  if (content.length === 0) {
    return {
      ok: false,
      error: "No valid blocks produced (all filtered by schema validation)",
    };
  }

  return {
    ok: true,
    content,
    model: usedModel,
    blockCount: content.length,
    via: usedVia,
  };
}

function buildPrompt(source: DesignSource) {
  if (source.sourceType === "figma-url") {
    const screenshotHint = source.screenshotUrl
      ? `\n\nA PNG reference of the Figma frame is available at: ${source.screenshotUrl}\nUse it only as context. Do not output the whole frame as an Image block.`
      : "";

    return `${BLOCK_SCHEMA_DOC}\n\nSOURCE TYPE: Figma frame\n\nFIGMA NODE TREE (simplified):\n${JSON.stringify(
      source.figmaNode,
      null,
      2
    )}${screenshotHint}\n\nReturn the JSON object now. Output ONLY JSON.`;
  }

  return `${BLOCK_SCHEMA_DOC}\n\nSOURCE TYPE: Stitch HTML/CSS export\n\nHTML SUMMARY:\n${JSON.stringify(
    source.summary,
    null,
    2
  )}\n\nHTML SOURCE (sanitized excerpt):\n${sanitizeImportedHtml(source.html).slice(
    0,
    18_000
  )}\n\nCSS SOURCE (sanitized excerpt):\n${sanitizeImportedCss(source.css ?? "").slice(
    0,
    18_000
  )}\n\nReturn the JSON object now. Output ONLY JSON.`;
}

function normalizeNumber(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
