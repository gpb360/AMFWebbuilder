/**
 * Figma → Puck content translator.
 *
 * Takes a simplified Figma node tree + optional reference screenshot and
 * asks Claude to produce a Puck content array using the CarDoor block
 * schema. Every block returned is validated against an allowlist before
 * being written to the DB, so worst case we drop unknown blocks rather
 * than letting hallucinated props corrupt a page.
 */

import { spawn } from "node:child_process";
import type { SimplifiedFigmaNode } from "./figma";
import { DEFAULT_APPEARANCE, type Appearance } from "./appearance";

export type TranslatedBlock = {
  type: string;
  props: Record<string, unknown> & { id: string };
};

export type TranslationResult = {
  ok: true;
  content: TranslatedBlock[];
  model: string;
  blockCount: number;
  via: "cli" | "api";
} | {
  ok: false;
  error: string;
};

// Keep this aligned with the Puck config. If you register a new block,
// add it here so the translator is allowed to emit it.
const ALLOWED_TYPES = new Set([
  "Hero",
  "HowItWorks",
  "WhyCardoor",
  "Testimonials",
  "SoldGrid",
  "FAQ",
  "FinalCTA",
  "Section",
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
]);

const BLOCK_SCHEMA_DOC = `AVAILABLE BLOCKS (use only these; any "type" not in this list will be dropped):

Composite marketing blocks (prefer these when a Figma section clearly matches):
- Hero: { eyebrow?: string, title: string, titleSize?: number, lede?: string, ctaLabel?: string, ctaHref?: string }
- HowItWorks: { kicker?: string, title: string, titleSize?: number, steps: Array<{ num: string, title: string, desc: string }> }
- WhyCardoor: { kicker?: string, title: string, titleSize?: number, lede?: string, items: Array<{ stat: string, suffix?: string, title: string, desc: string }> }
- Testimonials: { kicker?: string, title: string, titleSize?: number, rating?: string, ratingDetail?: string, items: Array<{ quote: string, name: string, detail?: string }> }
- SoldGrid: { kicker?: string, title: string, titleSize?: number, items: Array<{ who: string, model: string, price: string }> }
- FAQ: { kicker?: string, title: string, titleSize?: number, items: Array<{ question: string, answer: string }> }
- FinalCTA: { title: string, emphasis?: string, lede?: string, primaryLabel?: string, primaryHref?: string, secondaryLabel?: string, secondaryHref?: string }
- Header: { logoText: string, navItems: Array<{ label: string, href: string }>, ctaLabel?: string, ctaHref?: string, sticky?: boolean }
- Footer: { brandText: string, brandTagline?: string, columns: Array<{ heading: string, links: Array<{ label: string, href: string }> }>, copyright: string }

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

Container (use sparingly — only when the Figma frame clearly groups children with a shared background/padding):
- Section: { content: Array<block>, appearance?: { bg?: "#hex", fg?: "#hex", paddingY?: number, radius?: number } }

RULES:
1. Every block MUST have a unique "id" string and a "type" from the list above.
2. Every block MAY have an "appearance" prop (except Section, which already has one): { bg?: "#hex", paddingY?: number, radius?: number }. Include ONLY if the Figma frame has a clear background color or generous padding.
3. Preserve Figma text content verbatim in text props. Do not paraphrase, translate, or invent copy.
4. Map Figma structure to composite blocks when the intent is obvious (testimonial cards → Testimonials, FAQ pairs → FAQ, etc.). Otherwise use Heading + Paragraph + Image + Button.
5. Do NOT use Columns or Grid. Use Section for vertical grouping only.
6. Skip purely decorative Figma nodes (blurs, backgrounds, spacers).
7. Return ONLY valid JSON. No markdown, no prose, no code fences.`;

const SYSTEM_PROMPT = `You are a Figma-to-component translator for the CarDoor page builder. You receive a simplified Figma node tree and a reference screenshot, and you produce a Puck content array following a strict schema.

Your output is consumed by code that writes directly to a database, so:
- Output ONLY a JSON object matching { "content": TranslatedBlock[] }.
- No prose, no markdown fences, no explanations.
- If you cannot translate a section, skip it rather than inventing.
- Every block type must appear in the allowed list. Every block needs an id.`;

type ClaudeCliEnvelope = {
  type?: string;
  subtype?: string;
  result?: string;
  is_error?: boolean;
  session_id?: string;
  model?: string;
};

/**
 * Shell out to the `claude` CLI. Uses whichever Claude Code login the local
 * user is signed in with (Pro/Team/Enterprise subscription) — no API key
 * required. Returns the model's raw text output.
 *
 * Falls back through the caller to ANTHROPIC_API_KEY if the CLI is missing
 * or not authenticated.
 */
function callClaudeCli(
  prompt: string,
  model: string,
  timeoutMs: number = 120_000
): Promise<{ text: string; model: string }> {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      "claude",
      [
        "-p",
        "--output-format",
        "json",
        "--model",
        model,
        // Defense in depth: this is a pure text-in, text-out translation.
        // No tool access needed and we don't want stray tool calls mutating
        // the user's repo or polluting the response.
        "--disallowedTools",
        "Bash,Edit,Write,NotebookEdit,WebFetch,WebSearch,Read,Grep,Glob",
      ],
      {
        shell: process.platform === "win32",
        windowsHide: true,
      }
    );

    let stdout = "";
    let stderr = "";
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      proc.kill();
      reject(new Error(`claude CLI timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    proc.stdout.on("data", (d) => {
      stdout += d.toString();
    });
    proc.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    proc.on("error", (e) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(e);
    });
    proc.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (code !== 0) {
        return reject(
          new Error(
            `claude CLI exited with code ${code}${stderr ? `: ${stderr.trim().slice(0, 300)}` : ""}`
          )
        );
      }
      try {
        const env = JSON.parse(stdout) as ClaudeCliEnvelope;
        if (env.is_error || !env.result) {
          return reject(
            new Error(`claude CLI returned error envelope: ${stdout.slice(0, 300)}`)
          );
        }
        resolve({ text: env.result, model: env.model ?? model });
      } catch {
        // Not JSON — plain text fallback (older CLI versions).
        if (stdout.trim()) resolve({ text: stdout, model });
        else reject(new Error("claude CLI returned empty output"));
      }
    });

    proc.stdin.write(prompt);
    proc.stdin.end();
  });
}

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

function stripJsonFences(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fenced) return fenced[1].trim();
  return raw.trim();
}

function sanitizeBlock(
  raw: unknown,
  idx: number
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
      : `${type}-figma-${idx}-${Math.random().toString(36).slice(2, 8)}`;

  // Normalize appearance so every block has a valid shape even if Claude
  // omitted fields (Section has its own required appearance, leaves may
  // skip it entirely).
  if (props.appearance && typeof props.appearance === "object") {
    const a = props.appearance as Partial<Appearance>;
    props.appearance = { ...DEFAULT_APPEARANCE, ...a };
  }

  // Recurse into Section.content
  if (type === "Section" && Array.isArray(props.content)) {
    props.content = (props.content as unknown[])
      .map((c, i) => sanitizeBlock(c, i))
      .filter((c): c is TranslatedBlock => c !== null);
  }

  return { type, props: { ...props, id } };
}

function validateTranslation(parsed: unknown): TranslatedBlock[] {
  if (!parsed || typeof parsed !== "object") return [];
  const content = (parsed as { content?: unknown }).content;
  if (!Array.isArray(content)) return [];
  return content
    .map((b, i) => sanitizeBlock(b, i))
    .filter((b): b is TranslatedBlock => b !== null);
}

async function callAnthropicApi(
  prompt: string,
  screenshotUrl: string | null,
  apiKey: string,
  model: string
): Promise<{ text: string; model: string }> {
  const userContent: AnthropicMessage["content"] = [
    { type: "text", text: prompt },
  ];
  if (screenshotUrl) {
    userContent.unshift({
      type: "image",
      source: { type: "url", url: screenshotUrl },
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
      max_tokens: 8000,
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
  const text = body.content?.find((c) => c.type === "text")?.text ?? "";
  if (!text) throw new Error("Empty response from Anthropic API");
  return { text, model: body.model ?? model };
}

export async function translateFigmaToBlocks(params: {
  figmaNode: SimplifiedFigmaNode;
  screenshotUrl: string | null;
  apiKey?: string | null;
  preferCli?: boolean;
  model?: string;
}): Promise<TranslationResult> {
  const model = params.model ?? "claude-sonnet-4-6";
  // CLI is the default path — internal users already have Claude Code
  // logged in with a subscription. API key is only used if CLI fails or
  // if the caller explicitly opts out with preferCli: false.
  const preferCli = params.preferCli ?? true;

  const screenshotHint = params.screenshotUrl
    ? `\n\nA PNG of the Figma frame is available at: ${params.screenshotUrl}\n(You can reason about layout from the node tree alone — the URL is just context.)`
    : "";

  const prompt = `${BLOCK_SCHEMA_DOC}\n\nFIGMA NODE TREE (simplified):\n${JSON.stringify(
    params.figmaNode,
    null,
    2
  )}${screenshotHint}\n\nReturn the JSON object now. Output ONLY the JSON — no prose, no markdown fences.`;

  let text: string | null = null;
  let usedVia: "cli" | "api" | null = null;
  let usedModel = model;
  const errors: string[] = [];

  if (preferCli) {
    try {
      const full = `${SYSTEM_PROMPT}\n\n---\n\n${prompt}`;
      const r = await callClaudeCli(full, model);
      text = r.text;
      usedModel = r.model;
      usedVia = "cli";
    } catch (e) {
      errors.push(
        `CLI failed: ${e instanceof Error ? e.message : String(e)}`
      );
    }
  }

  if (!text && params.apiKey) {
    try {
      const r = await callAnthropicApi(
        prompt,
        params.screenshotUrl,
        params.apiKey,
        model
      );
      text = r.text;
      usedModel = r.model;
      usedVia = "api";
    } catch (e) {
      errors.push(
        `API failed: ${e instanceof Error ? e.message : String(e)}`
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

  const content = validateTranslation(parsed);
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
