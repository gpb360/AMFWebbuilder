import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import {
  parseFigmaUrl,
  fetchFigmaImage,
  fetchFigmaNodeName,
  fetchFigmaNodeTree,
} from "@/lib/figma";
import { DEFAULT_APPEARANCE } from "@/lib/appearance";
import { translateFigmaToBlocks } from "@/lib/figma-translator";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;

export async function POST(req: NextRequest) {
  let body: { slug?: string; title?: string; figmaUrl?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const slug = (body.slug ?? "").trim().toLowerCase();
  const title = (body.title ?? "").trim();
  const figmaUrl = (body.figmaUrl ?? "").trim();

  if (!slug || !title || !figmaUrl) {
    return NextResponse.json(
      { error: "slug, title, and figmaUrl are all required" },
      { status: 400 }
    );
  }
  if (!SLUG_PATTERN.test(slug)) {
    return NextResponse.json(
      { error: "slug must be lowercase letters, numbers, hyphens only" },
      { status: 400 }
    );
  }

  const parsed = parseFigmaUrl(figmaUrl);
  if (!parsed) {
    return NextResponse.json(
      { error: "Not a recognizable figma.com URL" },
      { status: 400 }
    );
  }

  const existing = await prisma.page.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json(
      { error: `A page at /${slug} already exists.` },
      { status: 409 }
    );
  }

  // If FIGMA_TOKEN is configured we try to resolve a screenshot + name so the
  // imported page lands with a visual reference. Falls back cleanly if not.
  const token = process.env.FIGMA_TOKEN;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  let screenshotUrl: string | null = null;
  let frameName: string | null = null;

  if (token) {
    if (parsed.nodeId) {
      screenshotUrl = await fetchFigmaImage(
        parsed.fileKey,
        parsed.nodeId,
        token
      );
    }
    frameName = await fetchFigmaNodeName(
      parsed.fileKey,
      parsed.nodeId,
      token
    );
  }

  // Try AI translation if we have a Figma token + nodeId. The translator
  // itself prefers the local `claude` CLI (uses the user's Claude Code
  // subscription login — no API key needed for internal/local use) and
  // falls back to ANTHROPIC_API_KEY only if that fails.
  let translatedContent: Array<{ type: string; props: Record<string, unknown> }> | null = null;
  let translationError: string | null = null;
  let translationModel: string | null = null;
  let translationVia: "cli" | "api" | null = null;

  if (token && parsed.nodeId) {
    const tree = await fetchFigmaNodeTree(parsed.fileKey, parsed.nodeId, token);
    if (tree) {
      const result = await translateFigmaToBlocks({
        figmaNode: tree,
        screenshotUrl,
        apiKey: anthropicKey ?? null,
      });
      if (result.ok) {
        translatedContent = result.content;
        translationModel = result.model;
        translationVia = result.via;
      } else {
        translationError = result.error;
      }
    } else {
      translationError = "Could not fetch Figma node tree";
    }
  }

  const content: Array<{ type: string; props: Record<string, unknown> }> = [];

  if (translatedContent) {
    // AI success — use the translated blocks, append the reference image at
    // the bottom so the designer can verify translation fidelity.
    content.push(...translatedContent);
    if (screenshotUrl) {
      content.push({
        type: "Divider",
        props: {
          id: "Divider-figma-ref",
          appearance: { ...DEFAULT_APPEARANCE, paddingY: 32 },
        },
      });
      content.push({
        type: "Paragraph",
        props: {
          id: "Paragraph-figma-ref-caption",
          text: `↓ Original Figma reference (auto-translated above by ${translationModel ?? "Claude"}${translationVia === "cli" ? " via Claude Code CLI" : ""} — compare and refine) ↓`,
          size: "sm",
          align: "center",
          appearance: { ...DEFAULT_APPEARANCE, paddingY: 8 },
        },
      });
      content.push({
        type: "Image",
        props: {
          id: "Image-figma-reference",
          src: screenshotUrl,
          alt: `Figma reference — ${frameName ?? "imported frame"}`,
          maxWidth: 0,
          aspectRatio: "auto",
          rounded: 16,
          align: "center",
          caption: `Source: ${figmaUrl}`,
          appearance: { ...DEFAULT_APPEARANCE, paddingY: 16 },
        },
      });
    }
  } else {
    // No AI translation — fall back to the original reference-image scaffold.
    const fallbackMsg = translationError
      ? `Figma URL recorded. AI translation failed (${translationError}) — use the reference image below to rebuild manually.`
      : screenshotUrl
      ? "This is your Figma frame as a reference image. Drag blocks around it to rebuild the layout with real, editable content — then remove the reference."
      : token
      ? "Figma URL recorded. No frame image returned — check the node-id or that your token has access to this file."
      : "Figma URL recorded. Set FIGMA_TOKEN in .env to auto-pull a reference screenshot on import.";

    content.push({
      type: "Heading",
      props: {
        id: "Heading-figma-import",
        text: frameName ? `Imported: ${frameName}` : "Imported from Figma",
        level: 1,
        size: 0,
        weight: "",
        align: "left",
        appearance: { ...DEFAULT_APPEARANCE, paddingY: 48 },
      },
    });
    content.push({
      type: "Paragraph",
      props: {
        id: "Paragraph-figma-ref",
        text: fallbackMsg,
        size: "md",
        align: "left",
        appearance: { ...DEFAULT_APPEARANCE, paddingY: 16 },
      },
    });

    if (screenshotUrl) {
      content.push({
        type: "Image",
        props: {
          id: "Image-figma-reference",
          src: screenshotUrl,
          alt: `Figma reference — ${frameName ?? "imported frame"}`,
          maxWidth: 0,
          aspectRatio: "auto",
          rounded: 16,
          align: "center",
          caption: `Source: ${figmaUrl}`,
          appearance: { ...DEFAULT_APPEARANCE, paddingY: 24 },
        },
      });
    }
  }

  const draftData = {
    root: { props: { figmaSource: figmaUrl } },
    content,
  };

  const page = await prisma.page.create({
    data: {
      slug,
      title,
      draftData: JSON.stringify(draftData),
      publishedData: null,
    },
  });

  return NextResponse.json(
    {
      slug: page.slug,
      title: page.title,
      hasReferenceImage: Boolean(screenshotUrl),
      frameName,
      aiTranslated: Boolean(translatedContent),
      translationModel,
      translationVia,
      translationError,
      blockCount: content.length,
    },
    { status: 201 }
  );
}
