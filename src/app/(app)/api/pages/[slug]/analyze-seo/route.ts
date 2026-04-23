import { NextResponse, type NextRequest } from "next/server";
import type { Data } from "@puckeditor/core";
import { prisma } from "@/lib/db";
import { callClaudeCli, stripJsonFences } from "@/lib/claude-cli";
import type { PageSeo } from "@/lib/seo-types";

export type AnalyzeSuggestion = {
  priority: "high" | "med" | "low";
  change: string;
  reason: string;
  targetBlock?: string;
};

type ClaudeResponse = { suggestions?: unknown };

/**
 * Flatten every piece of visible text on a page into a compact string so
 * the prompt stays small. Claude doesn't need the structural envelope —
 * just the words the visitor sees.
 */
function flattenContent(data: Data): string {
  const lines: string[] = [];

  const visit = (block: unknown, depth: number = 0) => {
    if (!block || typeof block !== "object") return;
    const b = block as {
      type?: string;
      props?: Record<string, unknown>;
    };
    if (!b.type) return;
    const props = b.props ?? {};
    const id = typeof props.id === "string" ? props.id : "";
    const indent = "  ".repeat(depth);
    // Every flattened line is prefixed with the block's Puck id (if any)
    // so Claude can return it verbatim in `targetBlock` for click-to-jump.
    const prefix = id ? `id=${id} ` : "";
    const str = (k: string) =>
      typeof props[k] === "string" ? (props[k] as string).trim() : "";

    switch (b.type) {
      case "Heading":
        if (str("text")) lines.push(`${indent}[${prefix}H${props.level ?? 2}] ${str("text")}`);
        break;
      case "Paragraph":
        if (str("text")) lines.push(`${indent}[${prefix}P] ${str("text")}`);
        break;
      case "Button":
        if (str("label")) lines.push(`${indent}[${prefix}CTA] ${str("label")} → ${str("href")}`);
        break;
      case "Image":
        if (str("src")) lines.push(`${indent}[${prefix}IMG alt=${JSON.stringify(str("alt"))}] ${str("src")}`);
        break;
      case "Hero":
      case "FinalCTA":
        if (str("eyebrow")) lines.push(`${indent}[${prefix}${b.type}.eyebrow] ${str("eyebrow")}`);
        if (str("title")) lines.push(`${indent}[${prefix}${b.type}.title] ${str("title")}`);
        if (str("lede")) lines.push(`${indent}[${prefix}${b.type}.lede] ${str("lede")}`);
        if (str("ctaLabel")) lines.push(`${indent}[${prefix}${b.type}.cta] ${str("ctaLabel")}`);
        break;
      case "HowItWorks":
      case "WhyCardoor":
      case "Testimonials":
      case "SoldGrid":
      case "FAQ":
        if (str("kicker")) lines.push(`${indent}[${prefix}${b.type}.kicker] ${str("kicker")}`);
        if (str("title")) lines.push(`${indent}[${prefix}${b.type}.title] ${str("title")}`);
        if (str("lede")) lines.push(`${indent}[${prefix}${b.type}.lede] ${str("lede")}`);
        if (Array.isArray(props.steps)) {
          for (const s of props.steps as Array<{ title?: string; desc?: string }>) {
            if (s.title) lines.push(`${indent}  step: ${s.title}`);
          }
        }
        if (Array.isArray(props.items)) {
          for (const item of props.items as Array<Record<string, string>>) {
            const bits = [item.question, item.quote, item.who, item.title, item.stat]
              .filter((v) => typeof v === "string" && v.trim())
              .join(" · ");
            if (bits) lines.push(`${indent}  item: ${bits}`);
          }
        }
        break;
    }

    for (const key of ["content", "col1", "col2", "col3", "col4", "items"]) {
      const slot = props[key];
      if (Array.isArray(slot)) {
        for (const child of slot) visit(child, depth + 1);
      }
    }
  };

  for (const block of data.content ?? []) visit(block, 0);
  return lines.join("\n");
}

/**
 * Walk the data tree and collect every block id we actually have. Used
 * to reject hallucinated targetBlock values from Claude.
 */
function collectBlockIds(data: Data): Set<string> {
  const ids = new Set<string>();
  const visit = (block: unknown) => {
    if (!block || typeof block !== "object") return;
    const b = block as { props?: Record<string, unknown> };
    const id = b.props?.id;
    if (typeof id === "string" && id) ids.add(id);
    for (const key of ["content", "col1", "col2", "col3", "col4", "items"]) {
      const slot = b.props?.[key];
      if (Array.isArray(slot)) for (const c of slot) visit(c);
    }
  };
  for (const block of data.content ?? []) visit(block);
  return ids;
}

function validateSuggestions(
  raw: unknown,
  knownBlockIds: Set<string>
): AnalyzeSuggestion[] {
  // Accept either `{ suggestions: [...] }` OR a bare top-level array, so
  // minor shape drift from Claude doesn't zero us out.
  let list: unknown[] = [];
  if (Array.isArray(raw)) list = raw;
  else if (raw && typeof raw === "object") {
    const obj = raw as ClaudeResponse & { results?: unknown; items?: unknown };
    if (Array.isArray(obj.suggestions)) list = obj.suggestions as unknown[];
    else if (Array.isArray(obj.results)) list = obj.results as unknown[];
    else if (Array.isArray(obj.items)) list = obj.items as unknown[];
  }

  const out: AnalyzeSuggestion[] = [];
  for (const s of list) {
    if (!s || typeof s !== "object") continue;
    const r = s as Record<string, unknown>;

    // Priority: anything that starts with h/m/l maps; otherwise default to med.
    const rawPri = typeof r.priority === "string" ? r.priority.toLowerCase() : "";
    const priority: AnalyzeSuggestion["priority"] = rawPri.startsWith("h")
      ? "high"
      : rawPri.startsWith("l")
      ? "low"
      : "med";

    // Be lenient about field names — some models return `suggestion`,
    // `recommendation`, `description`, etc. instead of `change`.
    const change =
      typeof r.change === "string"
        ? r.change.trim()
        : typeof r.suggestion === "string"
        ? (r.suggestion as string).trim()
        : typeof r.recommendation === "string"
        ? (r.recommendation as string).trim()
        : typeof r.description === "string"
        ? (r.description as string).trim()
        : "";

    const reason =
      typeof r.reason === "string"
        ? r.reason.trim()
        : typeof r.rationale === "string"
        ? (r.rationale as string).trim()
        : typeof r.why === "string"
        ? (r.why as string).trim()
        : // Accept suggestions without a reason — synthesize a placeholder
          // so the suggestion still surfaces. Better to show an imperfect
          // suggestion than to black-hole useful advice.
          "(no rationale returned)";

    if (!change) continue;

    const rawTarget =
      typeof r.targetBlock === "string"
        ? r.targetBlock.trim()
        : typeof r.block === "string"
        ? (r.block as string).trim()
        : "";
    const targetBlock =
      rawTarget && knownBlockIds.has(rawTarget) ? rawTarget : undefined;

    out.push({ priority, change, reason, targetBlock });
  }
  const rank = { high: 0, med: 1, low: 2 } as const;
  out.sort((a, b) => rank[a.priority] - rank[b.priority]);
  return out.slice(0, 8);
}

const SYSTEM_PROMPT = `You are a senior SEO + conversion analyst. You audit a single landing page and produce 3-5 concrete, high-leverage suggestions to improve its search visibility AND its conversion rate.

You receive:
- the page's URL slug (a strong hint at what the page is FOR)
- the page's <title> and meta description
- a flattened list of the page's visible content. Each line begins with a bracketed tag that MAY include an id, like "[id=Heading-abc123 H1]" or "[id=Hero-xyz789 Hero.title]".

Rules:
- Output ONLY a JSON object: { "suggestions": [ { "priority": "high"|"med"|"low", "change": "...", "reason": "...", "targetBlock": "<id from a bracketed tag>" } ] }
- targetBlock MUST be the verbatim id value (e.g. "Heading-abc123") from a bracketed tag in the content. NEVER invent a block id, and NEVER use a block name like "Hero.title" — only real ids that appear in the input.
- If a suggestion is about the meta/SEO fields themselves (title, description, ogImage), omit targetBlock entirely.
- No prose, no markdown code fences, no preamble.
- Each suggestion must be ACTIONABLE — name the exact field or block to change.
- Prioritize suggestions that affect both SEO (search rankings, rich snippets, crawlability) AND conversion (clarity of offer, CTA, trust signals).
- Don't repeat generic SEO advice ("add keywords"). Be specific to THIS page's content.
- Reference the page slug — if it promises something the content doesn't deliver, flag it as high priority.
- 3-5 suggestions is plenty. Better to return fewer focused ones than many weak ones.`;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page) {
    return NextResponse.json({ error: "page not found" }, { status: 404 });
  }

  let data: Data;
  try {
    data = JSON.parse(page.draftData) as Data;
  } catch {
    return NextResponse.json(
      { error: "page draftData is corrupt" },
      { status: 500 }
    );
  }

  const seo: PageSeo = page.seo ? JSON.parse(page.seo) : {};
  const flattened = flattenContent(data);

  // Optional overrides from caller (lets the UI pass the LIVE in-memory
  // draft instead of whatever was last saved to the DB).
  let bodyOverride: { data?: Data; seo?: PageSeo } = {};
  try {
    bodyOverride = (await req.json()) as typeof bodyOverride;
  } catch {
    /* body is optional */
  }
  const activeData = bodyOverride.data ?? data;
  const activeSeo = bodyOverride.seo ?? seo;
  const activeFlat = bodyOverride.data ? flattenContent(activeData) : flattened;

  const prompt = `${SYSTEM_PROMPT}

---

PAGE SLUG: /${slug}
PAGE TITLE (editor): ${page.title}
SEO TITLE: ${activeSeo.title ?? "(empty)"}
SEO DESCRIPTION: ${activeSeo.description ?? "(empty)"}
OG IMAGE: ${activeSeo.ogImage ?? "(none)"}

---

VISIBLE CONTENT (block type in brackets):
${activeFlat || "(empty page)"}

---

Return the JSON object now.`;

  let r;
  try {
    r = await callClaudeCli(prompt, { timeoutMs: 60_000 });
  } catch (e) {
    return NextResponse.json(
      {
        error: `Claude CLI call failed: ${
          e instanceof Error ? e.message : "unknown"
        }`,
      },
      { status: 502 }
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonFences(r.text));
  } catch {
    return NextResponse.json(
      { error: "Claude returned non-JSON output", raw: r.text.slice(0, 500) },
      { status: 502 }
    );
  }

  const suggestions = validateSuggestions(parsed, collectBlockIds(activeData));
  if (suggestions.length === 0) {
    return NextResponse.json(
      {
        error: "Claude returned no valid suggestions (all filtered by schema)",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    suggestions,
    model: r.model,
  });
}
