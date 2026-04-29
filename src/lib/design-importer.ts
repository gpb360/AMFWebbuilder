import type { Data } from "@puckeditor/core";
import { DEFAULT_APPEARANCE } from "@/lib/appearance";
import { findPageBySlug } from "@/lib/db-helpers";
import {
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
import {
  fetchStitchScreenCode,
  parseStitchReference,
} from "@/lib/stitch-mcp";

export type ImportDesignBody = {
  sourceType?: "stitch-html" | "stitch-mcp" | "figma-url" | "screenshot-image";
  slug?: string;
  title?: string;
  html?: string;
  css?: string;
  stitchUrl?: string;
  stitchProjectId?: string;
  stitchScreenId?: string;
  figmaUrl?: string;
  imageDataUrl?: string;
  imageName?: string;
};

export type ImportDesignResult = {
  id: string;
  slug: string;
  title: string;
  editorUrl: string;
  sourceType: "stitch-html" | "stitch-mcp" | "figma-url" | "screenshot-image";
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
const STITCH_TRANSLATION_TIMEOUT_MS = 240_000;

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

  if (sourceType === "stitch-html") {
    return importStitchHtmlPage({ body, slug, title });
  }

  if (sourceType === "stitch-mcp") {
    return importStitchMcpPage({ body, slug, title });
  }

  if (sourceType === "screenshot-image") {
    return importScreenshotImagePage({ body, slug, title });
  }

  return importFigmaUrlPage({ body, slug, title });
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

  if (
    args.sourceType !== "stitch-html" &&
    args.sourceType !== "stitch-mcp" &&
    args.sourceType !== "figma-url" &&
    args.sourceType !== "screenshot-image"
  ) {
    return {
      status: 400,
      body: {
        error:
          "sourceType must be stitch-html, stitch-mcp, figma-url, or screenshot-image",
      },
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

async function importStitchMcpPage(args: {
  body: ImportDesignBody;
  slug: string;
  title: string;
}) {
  const parsed = parseStitchReference(args.body.stitchUrl ?? "");
  const projectId = (
    args.body.stitchProjectId?.trim() ||
    parsed.projectId ||
    ""
  ).trim();
  const screenId = (
    args.body.stitchScreenId?.trim() ||
    parsed.screenId ||
    ""
  ).trim();

  if (!projectId || !screenId) {
    return {
      status: 400,
      body: {
        error:
          "Stitch MCP import needs a project ID and screen ID. Paste IDs directly if the URL cannot be parsed.",
      },
    };
  }

  let screen;
  try {
    screen = await fetchStitchScreenCode({ projectId, screenId });
  } catch (error) {
    return {
      status: 424,
      body: {
        error: error instanceof Error ? error.message : String(error),
      },
    };
  }

  return importStitchHtmlPage({
    body: { ...args.body, html: screen.html },
    slug: args.slug,
    title: args.title,
    resultSourceType: "stitch-mcp",
    rootProps: {
      designSource: "stitch-mcp",
      importSource: "Stitch MCP",
      stitchProjectId: screen.projectId,
      stitchScreenId: screen.screenId,
      stitchSource: args.body.stitchUrl?.trim() || null,
    },
  });
}

async function importScreenshotImagePage(args: {
  body: ImportDesignBody;
  slug: string;
  title: string;
}) {
  const imageDataUrl = (args.body.imageDataUrl ?? "").trim();
  const imageName = (args.body.imageName ?? "").trim() || "Uploaded screenshot";

  const imageValidation = validateImageDataUrl(imageDataUrl);
  if (imageValidation) return imageValidation;

  const translation = await translateDesignToBlocks({
    source: {
      sourceType: "screenshot-image",
      imageDataUrl,
      imageName,
    },
    apiKey: process.env.ANTHROPIC_API_KEY ?? null,
    preferCli: false,
  });

  if (!translation.ok) {
    return {
      status: 424,
      body: {
        error:
          "Screenshot import requires AI image analysis. Set ANTHROPIC_API_KEY or use Stitch HTML/CSS so we can create editable blocks without flattening the design into one image.",
      },
    };
  }

  const content = [
    ...translation.content,
    {
      type: "Divider",
      props: {
        id: "Divider-screenshot-ref",
        appearance: { ...DEFAULT_APPEARANCE, paddingY: 32 },
      },
    },
    {
      type: "Paragraph",
      props: {
        id: "Paragraph-screenshot-ref-caption",
        text: `Original screenshot reference, auto-translated above by ${translation.model}. Compare and refine.`,
        size: "sm",
        align: "center",
        appearance: { ...DEFAULT_APPEARANCE, paddingY: 8 },
      },
    },
    screenshotReferenceImage({ imageDataUrl, imageName }),
  ];

  const page = await createDraftPage({
    slug: args.slug,
    title: args.title,
    content,
    rootProps: {
      designSource: "screenshot-image",
      importSource: "Screenshot image",
      screenshotSource: imageName,
    },
  });

  return {
    status: 201,
    body: {
      id: page.id,
      slug: page.slug,
      title: page.title,
      editorUrl: `/admin/editor/pages/${page.id}`,
      sourceType: "screenshot-image" as const,
      hasReferenceImage: true,
      frameName: imageName,
      aiTranslated: true,
      translationModel: translation.model,
      translationVia: translation.via,
      translationError: null,
      blockCount: content.length,
      usedElementFallback: content.some(
        (block) => block.type === "ElementContainer"
      ),
    },
  };
}

async function importStitchHtmlPage(args: {
  body: ImportDesignBody;
  slug: string;
  title: string;
  resultSourceType?: "stitch-html" | "stitch-mcp";
  rootProps?: Record<string, unknown>;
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
    timeoutMs: STITCH_TRANSLATION_TIMEOUT_MS,
  });

  if (!translation.ok) {
    return {
      status: 424,
      body: {
        error:
          `Design translation failed before import, so no page was created. ` +
          `This prevents screenshot-like/random fallback pages. Try Stitch MCP, ` +
          `a smaller screen section, or rerun the import. Details: ${translation.error}`,
      },
    };
  }

  const content = preserveStitchImages({
    content: translation.content,
    images: source.summary.images,
  });
  const usedElementFallback = content.some(
    (block) => block.type === "ElementContainer"
  );
  const rootProps = args.rootProps ?? {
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
      sourceType: args.resultSourceType ?? "stitch-html",
      hasReferenceImage: false,
      frameName: null,
      aiTranslated: true,
      translationModel: translation.model,
      translationVia: translation.via,
      translationError: null,
      blockCount: content.length,
      usedElementFallback,
    },
  };
}

function preserveStitchImages(args: {
  content: TranslatedBlock[];
  images: Array<{ src: string; alt: string }>;
}): TranslatedBlock[] {
  const sourceImages = uniqueImportImages(args.images);
  if (!sourceImages.length) return args.content;

  const usedSources = collectImageSources(args.content);
  const missingImages = sourceImages.filter(
    (image) => !usedSources.has(normalizeImageSrc(image.src))
  );
  if (!missingImages.length) return args.content;

  const imageBlocks = missingImages.slice(0, 12).map((image, index) => ({
    type: "Image",
    props: {
      id: `Image-stitch-asset-${index + 1}`,
      src: image.src,
      alt: image.alt || `Imported design image ${index + 1}`,
      maxWidth: 0,
      aspectRatio: "4/3",
      rounded: 20,
      align: "center",
      caption: "",
      appearance: { ...DEFAULT_APPEARANCE, paddingY: 0 },
    },
  }));

  const imageSection: TranslatedBlock =
    imageBlocks.length === 1
      ? imageBlocks[0]
      : {
          type: "Grid",
          props: {
            id: "Grid-stitch-image-assets",
            items: imageBlocks,
            minColumnWidth: 220,
            gap: 18,
            appearance: {
              ...DEFAULT_APPEARANCE,
              bg: "#f4f7f6",
              fg: "#172120",
              paddingY: 32,
            },
          },
        };

  const insertAfter = findImageInsertionIndex(args.content);
  return [
    ...args.content.slice(0, insertAfter + 1),
    imageSection,
    ...args.content.slice(insertAfter + 1),
  ];
}

function uniqueImportImages(images: Array<{ src: string; alt: string }>) {
  const seen = new Set<string>();
  const unique: Array<{ src: string; alt: string }> = [];

  for (const image of images) {
    const src = typeof image.src === "string" ? image.src.trim() : "";
    if (!isImportImageSrc(src)) continue;

    const key = normalizeImageSrc(src);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push({ src, alt: image.alt?.trim() ?? "" });
  }

  return unique;
}

function collectImageSources(blocks: TranslatedBlock[]) {
  const sources = new Set<string>();

  function visit(value: unknown) {
    if (!value) return;

    if (typeof value === "string") {
      for (const src of extractImageSrcsFromHtml(value)) {
        sources.add(normalizeImageSrc(src));
      }
      return;
    }

    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }

    if (typeof value !== "object") return;
    const obj = value as Record<string, unknown>;

    for (const key of ["src", "imageSrc", "url"]) {
      const src = obj[key];
      if (typeof src === "string" && isImportImageSrc(src)) {
        sources.add(normalizeImageSrc(src));
      }
    }

    for (const child of Object.values(obj)) visit(child);
  }

  visit(blocks);
  return sources;
}

function extractImageSrcsFromHtml(html: string) {
  const sources: string[] = [];
  const re = /<img\b[^>]*\bsrc\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const src = match[2] ?? match[3] ?? match[4] ?? "";
    if (isImportImageSrc(src)) sources.push(src);
  }
  return sources;
}

function isImportImageSrc(src: string) {
  const lower = src.trim().toLowerCase();
  return (
    lower.startsWith("https://") ||
    lower.startsWith("http://") ||
    lower.startsWith("/") ||
    lower.startsWith("data:image/")
  );
}

function normalizeImageSrc(src: string) {
  return src.trim();
}

function findImageInsertionIndex(content: TranslatedBlock[]) {
  const heroIndex = content.findIndex((block) => block.type === "Hero");
  if (heroIndex === -1) return Math.max(0, content.length - 1);

  const trustIndex = content.findIndex(
    (block, index) => index > heroIndex && block.type === "ElementContainer"
  );
  return trustIndex === -1 ? heroIndex : trustIndex;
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

  if (!translatedContent && screenshotUrl && anthropicKey) {
    const result = await translateDesignToBlocks({
      source: {
        sourceType: "screenshot-image",
        imageUrl: screenshotUrl,
        imageName: frameName ?? "Figma frame screenshot",
      },
      apiKey: anthropicKey,
      preferCli: false,
    });
    if (result.ok) {
      translatedContent = result.content;
      translationModel = result.model;
      translationVia = result.via;
      translationError = null;
    } else {
      translationError = translationError
        ? `${translationError}; screenshot analysis failed: ${result.error}`
        : result.error;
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

function screenshotReferenceImage(params: {
  imageDataUrl: string;
  imageName: string;
}): TranslatedBlock {
  return {
    type: "Image",
    props: {
      id: "Image-screenshot-reference",
      src: params.imageDataUrl,
      alt: `Screenshot reference - ${params.imageName}`,
      maxWidth: 0,
      aspectRatio: "auto",
      rounded: 16,
      align: "center",
      caption: `Source: ${params.imageName}`,
      appearance: { ...DEFAULT_APPEARANCE, paddingY: 16 },
    },
  };
}

function validateImageDataUrl(
  imageDataUrl: string
): { status: number; body: { error: string } } | null {
  if (!imageDataUrl) {
    return {
      status: 400,
      body: { error: "imageDataUrl is required for screenshot imports" },
    };
  }

  const match = imageDataUrl.match(
    /^data:(image\/(?:png|jpeg|webp|gif));base64,([a-z0-9+/=]+)$/i
  );
  if (!match) {
    return {
      status: 400,
      body: { error: "Upload a PNG, JPG, WebP, or GIF screenshot." },
    };
  }

  const bytes = Math.ceil((match[2].length * 3) / 4);
  if (bytes > 5 * 1024 * 1024) {
    return {
      status: 413,
      body: { error: "Screenshot must be 5 MB or smaller." },
    };
  }

  return null;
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
