import type { Data } from "@puckeditor/core";
import { DEFAULT_APPEARANCE } from "@/lib/appearance";
import { findPageBySlug } from "@/lib/db-helpers";
import {
  buildElementContainerFallback,
  translateDesignToBlocks,
  type DesignSource,
  type TranslatedBlock,
} from "@/lib/design-translator";
import {
  fetchFigmaImage,
  fetchFigmaNodeName,
  fetchFigmaNodeTree,
  parseFigmaUrl,
} from "@/lib/figma";
import { getPayloadClient } from "@/lib/payload";
import { summarizeHtmlDesign } from "@/lib/imported-html";

export type ImportDesignBody = {
  sourceType?: "stitch-html" | "figma-url";
  slug?: string;
  title?: string;
  html?: string;
  css?: string;
  figmaUrl?: string;
};

export type ImportDesignResult = {
  id: string;
  slug: string;
  title: string;
  editorUrl: string;
  sourceType: "stitch-html" | "figma-url";
  hasReferenceImage: boolean;
  frameName: string | null;
  aiTranslated: boolean;
  translationModel: string | null;
  translationVia: "cli" | "api" | "local" | null;
  translationError: string | null;
  blockCount: number;
  usedElementFallback: boolean;
};

const SLUG_PATTERN =
  /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;

export async function importDesignPage(
  body: ImportDesignBody
): Promise<{ status: number; body: ImportDesignResult | { error: string } }> {
  const sourceType = body.sourceType ?? "figma-url";
  const slug = (body.slug ?? "").trim().toLowerCase();
  const title = (body.title ?? "").trim();

  const baseValidation = await validateBaseInput({ slug, title, sourceType });
  if (baseValidation) return baseValidation;

  const existing = await findPageBySlug(slug);
  if (existing) {
    return {
      status: 409,
      body: { error: `A page at /${slug} already exists.` },
    };
  }

  return sourceType === "stitch-html"
    ? importStitchHtmlPage({ body, slug, title })
    : importFigmaUrlPage({ body, slug, title });
}

async function validateBaseInput(args: {
  slug: string;
  title: string;
  sourceType: string;
}): Promise<{ status: number; body: { error: string } } | null> {
  if (!args.slug || !args.title) {
    return {
      status: 400,
      body: { error: "title and slug are required" },
    };
  }

  if (args.sourceType !== "stitch-html" && args.sourceType !== "figma-url") {
    return {
      status: 400,
      body: { error: "sourceType must be stitch-html or figma-url" },
    };
  }

  if (!SLUG_PATTERN.test(args.slug)) {
    return {
      status: 400,
      body: { error: "slug must be lowercase letters, numbers, hyphens only" },
    };
  }

  return null;
}

async function importStitchHtmlPage(args: {
  body: ImportDesignBody;
  slug: string;
  title: string;
}) {
  const html = (args.body.html ?? "").trim();
  const css = (args.body.css ?? "").trim();

  if (!html) {
    return {
      status: 400,
      body: { error: "html is required for Stitch HTML/CSS imports" },
    };
  }

  const source: Extract<DesignSource, { sourceType: "stitch-html" }> = {
    sourceType: "stitch-html",
    html,
    css,
    summary: summarizeHtmlDesign(html, css),
  };
  const translation = await translateDesignToBlocks({
    source,
    apiKey: process.env.ANTHROPIC_API_KEY ?? null,
  });

  let content: TranslatedBlock[];
  let translationModel: string | null = null;
  let translationVia: "cli" | "api" | "local" | null = null;
  let translationError: string | null = null;
  let aiTranslated = false;
  let usedElementFallback = false;

  if (translation.ok) {
    content = translation.content;
    translationModel = translation.model;
    translationVia = translation.via;
    aiTranslated = true;
    usedElementFallback = content.some(
      (block) => block.type === "ElementContainer"
    );
  } else {
    content = buildLocalStitchContent(source);
    translationVia = "local";
    translationError = translation.error;
    usedElementFallback = content.some(
      (block) => block.type === "ElementContainer"
    );
  }

  const rootProps = {
    designSource: "stitch-html",
    importSource: "Stitch HTML/CSS",
  };
  const page = await createDraftPage({
    slug: args.slug,
    title: args.title,
    content,
    rootProps,
  });

  return {
    status: 201,
    body: {
      id: page.id,
      slug: page.slug,
      title: page.title,
      editorUrl: `/admin/editor/pages/${page.id}`,
      sourceType: "stitch-html" as const,
      hasReferenceImage: false,
      frameName: null,
      aiTranslated,
      translationModel,
      translationVia,
      translationError,
      blockCount: content.length,
      usedElementFallback,
    },
  };
}

function buildLocalStitchContent(
  source: Extract<DesignSource, { sourceType: "stitch-html" }>
): TranslatedBlock[] {
  const content: TranslatedBlock[] = [];
  const summary = source.summary;
  const title = summary.headings[0] ?? "";
  const firstParagraph = summary.paragraphs[0] ?? "";
  const firstParagraphIsEyebrow = looksLikeEyebrow(firstParagraph);
  const eyebrow = firstParagraphIsEyebrow ? firstParagraph : "Imported design";
  const lede = firstParagraphIsEyebrow
    ? summary.paragraphs[1] ?? ""
    : firstParagraph;
  const consumedParagraphs = title ? (firstParagraphIsEyebrow ? 2 : 1) : 0;
  const ctaLabel = summary.buttons[0] ?? summary.links[0]?.text ?? "";
  const ctaHref =
    summary.links.find((link) => link.text === ctaLabel)?.href ??
    summary.links[0]?.href ??
    "";
  const firstImage = summary.images[0];

  if (title) {
    content.push({
      type: "Hero",
      props: {
        id: "Hero-stitch-local",
        eyebrow,
        title,
        titleSize: 0,
        lede,
        ctaLabel,
        ctaHref,
        sectionId: "",
        appearance: {
          ...DEFAULT_APPEARANCE,
          bg: "#ffffff",
          fg: "#172120",
          paddingY: 72,
        },
      },
    });
  }

  for (const paragraph of summary.paragraphs.slice(consumedParagraphs, 4)) {
    content.push({
      type: "Paragraph",
      props: {
        id: `Paragraph-stitch-local-${content.length}`,
        text: paragraph,
        size: "md",
        align: "left",
        appearance: { ...DEFAULT_APPEARANCE, paddingY: 8 },
      },
    });
  }

  if (firstImage) {
    content.push({
      type: "Image",
      props: {
        id: "Image-stitch-local-0",
        src: firstImage.src,
        alt: firstImage.alt,
        maxWidth: 0,
        aspectRatio: "auto",
        rounded: 16,
        align: "center",
        caption: "",
        appearance: { ...DEFAULT_APPEARANCE, paddingY: 24 },
      },
    });
  }

  if (!content.length || isLikelyComplexStitchSource(source)) {
    content.push(buildElementContainerFallback(source));
  }

  return content;
}

function isLikelyComplexStitchSource(
  source: Extract<DesignSource, { sourceType: "stitch-html" }>
) {
  const tagCount = (source.html.match(/<[a-z][\w:-]*(\s|>|\/)/gi) ?? []).length;
  return (
    tagCount > 24 ||
    source.summary.classNames.length > 12 ||
    source.summary.images.length > 1 ||
    source.summary.links.length > 4
  );
}

function looksLikeEyebrow(value: string) {
  const text = value.trim();
  if (!text || text.length > 48) return false;
  const letters = text.match(/[a-z]/gi) ?? [];
  if (letters.length < 3) return false;
  const uppercase = letters.filter((letter) => letter === letter.toUpperCase());
  return uppercase.length / letters.length > 0.72;
}

async function importFigmaUrlPage(args: {
  body: ImportDesignBody;
  slug: string;
  title: string;
}) {
  const figmaUrl = (args.body.figmaUrl ?? "").trim();
  if (!figmaUrl) {
    return {
      status: 400,
      body: { error: "figmaUrl is required for Figma imports" },
    };
  }

  const parsed = parseFigmaUrl(figmaUrl);
  if (!parsed) {
    return {
      status: 400,
      body: { error: "Not a recognizable figma.com URL" },
    };
  }

  const token = process.env.FIGMA_TOKEN;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  let screenshotUrl: string | null = null;
  let frameName: string | null = null;
  let translatedContent: TranslatedBlock[] | null = null;
  let translationError: string | null = null;
  let translationModel: string | null = null;
  let translationVia: "cli" | "api" | null = null;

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

  if (token && parsed.nodeId) {
    const tree = await fetchFigmaNodeTree(parsed.fileKey, parsed.nodeId, token);
    if (tree) {
      const result = await translateDesignToBlocks({
        source: {
          sourceType: "figma-url",
          figmaNode: tree,
          screenshotUrl,
        },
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

  const content = buildFigmaContent({
    translatedContent,
    screenshotUrl,
    frameName,
    figmaUrl,
    translationError,
    translationModel,
    translationVia,
    tokenAvailable: Boolean(token),
  });
  const page = await createDraftPage({
    slug: args.slug,
    title: args.title,
    content,
    rootProps: {
      designSource: "figma-url",
      figmaSource: figmaUrl,
      importSource: "Figma frame URL",
    },
  });

  return {
    status: 201,
    body: {
      id: page.id,
      slug: page.slug,
      title: page.title,
      editorUrl: `/admin/editor/pages/${page.id}`,
      sourceType: "figma-url" as const,
      hasReferenceImage: Boolean(screenshotUrl),
      frameName,
      aiTranslated: Boolean(translatedContent),
      translationModel,
      translationVia,
      translationError,
      blockCount: content.length,
      usedElementFallback: content.some(
        (block) => block.type === "ElementContainer"
      ),
    },
  };
}

function buildFigmaContent(params: {
  translatedContent: TranslatedBlock[] | null;
  screenshotUrl: string | null;
  frameName: string | null;
  figmaUrl: string;
  translationError: string | null;
  translationModel: string | null;
  translationVia: "cli" | "api" | null;
  tokenAvailable: boolean;
}): TranslatedBlock[] {
  const content: TranslatedBlock[] = [];

  if (params.translatedContent) {
    content.push(...params.translatedContent);
    if (params.screenshotUrl) {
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
          text: `Original Figma reference, auto-translated above by ${
            params.translationModel ?? "Claude"
          }${
            params.translationVia === "cli" ? " via Claude Code CLI" : ""
          }. Compare and refine.`,
          size: "sm",
          align: "center",
          appearance: { ...DEFAULT_APPEARANCE, paddingY: 8 },
        },
      });
      content.push(figmaReferenceImage(params));
    }
    return content;
  }

  const fallbackMsg = params.translationError
    ? `Figma URL recorded. AI translation failed (${params.translationError}). Use the reference image below to rebuild manually.`
    : params.screenshotUrl
    ? "This is your Figma frame as a reference image. Drag blocks around it to rebuild the layout with real, editable content, then remove the reference."
    : params.tokenAvailable
    ? "Figma URL recorded. No frame image returned. Check the node-id or that your token has access to this file."
    : "Figma URL recorded. Set FIGMA_TOKEN in .env to auto-pull a reference screenshot on import.";

  content.push({
    type: "Heading",
    props: {
      id: "Heading-figma-import",
      text: params.frameName
        ? `Imported: ${params.frameName}`
        : "Imported from Figma",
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

  if (params.screenshotUrl) content.push(figmaReferenceImage(params));
  return content;
}

function figmaReferenceImage(params: {
  screenshotUrl: string | null;
  frameName: string | null;
  figmaUrl: string;
}): TranslatedBlock {
  return {
    type: "Image",
    props: {
      id: "Image-figma-reference",
      src: params.screenshotUrl ?? "",
      alt: `Figma reference - ${params.frameName ?? "imported frame"}`,
      maxWidth: 0,
      aspectRatio: "auto",
      rounded: 16,
      align: "center",
      caption: `Source: ${params.figmaUrl}`,
      appearance: { ...DEFAULT_APPEARANCE, paddingY: 16 },
    },
  };
}

async function createDraftPage(args: {
  slug: string;
  title: string;
  content: TranslatedBlock[];
  rootProps: Record<string, unknown>;
}) {
  const draftData: Data = {
    root: { props: args.rootProps },
    content: args.content,
  };
  const payload = await getPayloadClient();

  return payload.create({
    collection: "pages",
    draft: true,
    data: {
      slug: args.slug,
      title: args.title,
      draftData,
      puckData: draftData,
      publishedData: null,
      editorVersion: "puck",
      pageLayout: "default",
      isHomepage: false,
      _status: "draft",
    },
  });
}
