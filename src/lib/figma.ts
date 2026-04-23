/**
 * Thin Figma helpers — parses design/file/make URLs and pulls frame images
 * via the Figma REST API. Used by the /api/pages/import-figma endpoint.
 */

export type FigmaTarget = {
  fileKey: string;
  nodeId: string | null;
  kind: "design" | "file" | "board" | "make" | "unknown";
};

/**
 * Accepts any of:
 *   https://www.figma.com/design/<fileKey>/<name>?node-id=<nodeId>
 *   https://www.figma.com/file/<fileKey>/<name>?node-id=<nodeId>   (legacy)
 *   https://www.figma.com/board/<fileKey>/<name>                    (FigJam)
 *   https://www.figma.com/make/<fileKey>/<name>                     (Figma Make)
 *
 * Figma URL node-ids use hyphens in place of colons; we restore the colon
 * format that the REST API expects (e.g., "123-456" → "123:456").
 */
export function parseFigmaUrl(raw: string): FigmaTarget | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (!/\bfigma\.com$/i.test(u.hostname)) return null;

  const m = u.pathname.match(/^\/(design|file|board|make)\/([a-zA-Z0-9]+)/);
  if (!m) return null;

  const kind = m[1] as FigmaTarget["kind"];
  const fileKey = m[2];
  const rawNodeId = u.searchParams.get("node-id");
  const nodeId = rawNodeId ? rawNodeId.replace(/-/g, ":") : null;

  return { fileKey, nodeId, kind };
}

type FigmaImagesResponse = {
  err?: string | null;
  images?: Record<string, string | null>;
};

type FigmaNodesResponse = {
  name?: string;
  nodes?: Record<string, { document?: FigmaRawNode }>;
};

type FigmaRawNode = {
  id?: string;
  name?: string;
  type?: string;
  characters?: string;
  style?: {
    fontSize?: number;
    fontWeight?: number;
    fontFamily?: string;
    textAlignHorizontal?: string;
    lineHeightPx?: number;
  };
  layoutMode?: "HORIZONTAL" | "VERTICAL" | "NONE";
  itemSpacing?: number;
  primaryAxisAlignItems?: string;
  counterAxisAlignItems?: string;
  absoluteBoundingBox?: { x: number; y: number; width: number; height: number };
  fills?: Array<{
    type?: string;
    color?: { r: number; g: number; b: number; a?: number };
    opacity?: number;
  }>;
  strokes?: Array<unknown>;
  cornerRadius?: number;
  children?: FigmaRawNode[];
};

export type SimplifiedFigmaNode = {
  id: string;
  name: string;
  type: string;
  text?: string;
  fontSize?: number;
  fontWeight?: number;
  fontFamily?: string;
  textAlign?: string;
  layout?: "row" | "column" | "free";
  gap?: number;
  bg?: string;
  width?: number;
  height?: number;
  radius?: number;
  children?: SimplifiedFigmaNode[];
};

function rgbToHex(c: { r: number; g: number; b: number; a?: number }): string {
  const to255 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  const hex = (v: number) => to255(v).toString(16).padStart(2, "0");
  return `#${hex(c.r)}${hex(c.g)}${hex(c.b)}`;
}

function simplifyNode(node: FigmaRawNode, depth: number = 0): SimplifiedFigmaNode | null {
  if (!node || !node.type) return null;
  // Skip invisible utility nodes that just add noise
  if (node.type === "VECTOR" || node.type === "BOOLEAN_OPERATION") return null;

  const solidFill = node.fills?.find(
    (f) => f?.type === "SOLID" && f.color && (f.opacity ?? 1) > 0
  );
  const layout: SimplifiedFigmaNode["layout"] =
    node.layoutMode === "HORIZONTAL"
      ? "row"
      : node.layoutMode === "VERTICAL"
      ? "column"
      : "free";

  const simplified: SimplifiedFigmaNode = {
    id: node.id ?? "",
    name: node.name ?? "",
    type: node.type,
    layout,
  };

  if (node.characters) simplified.text = node.characters;
  if (node.style?.fontSize) simplified.fontSize = Math.round(node.style.fontSize);
  if (node.style?.fontWeight) simplified.fontWeight = node.style.fontWeight;
  if (node.style?.fontFamily) simplified.fontFamily = node.style.fontFamily;
  if (node.style?.textAlignHorizontal)
    simplified.textAlign = node.style.textAlignHorizontal.toLowerCase();
  if (node.itemSpacing) simplified.gap = Math.round(node.itemSpacing);
  if (solidFill?.color) simplified.bg = rgbToHex(solidFill.color);
  if (node.absoluteBoundingBox) {
    simplified.width = Math.round(node.absoluteBoundingBox.width);
    simplified.height = Math.round(node.absoluteBoundingBox.height);
  }
  if (node.cornerRadius) simplified.radius = Math.round(node.cornerRadius);

  // Depth cap — Figma trees nest deep; past 6 levels it's rarely translatable.
  if (depth < 6 && node.children?.length) {
    const kids = node.children
      .map((c) => simplifyNode(c, depth + 1))
      .filter((c): c is SimplifiedFigmaNode => c !== null);
    if (kids.length) simplified.children = kids;
  }

  return simplified;
}

/**
 * Pulls the full node tree and returns a compact, Claude-friendly JSON
 * representation. Drops vector paths, matrix transforms, and other noise
 * that balloons token usage without helping translation.
 */
export async function fetchFigmaNodeTree(
  fileKey: string,
  nodeId: string,
  token: string
): Promise<SimplifiedFigmaNode | null> {
  try {
    const url = new URL(`https://api.figma.com/v1/files/${fileKey}/nodes`);
    url.searchParams.set("ids", nodeId);
    url.searchParams.set("geometry", "paths");
    const res = await fetch(url.toString(), {
      headers: { "X-Figma-Token": token },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as FigmaNodesResponse;
    const raw = data.nodes?.[nodeId]?.document;
    if (!raw) return null;
    return simplifyNode(raw, 0);
  } catch {
    return null;
  }
}

/**
 * Exchanges a nodeId for a short-lived PNG URL (valid ~30 days).
 * Returns null if the API errors or the token is missing/invalid.
 */
export async function fetchFigmaImage(
  fileKey: string,
  nodeId: string,
  token: string,
  scale: number = 2
): Promise<string | null> {
  const url = new URL(`https://api.figma.com/v1/images/${fileKey}`);
  url.searchParams.set("ids", nodeId);
  url.searchParams.set("format", "png");
  url.searchParams.set("scale", String(scale));

  try {
    const res = await fetch(url.toString(), {
      headers: { "X-Figma-Token": token },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as FigmaImagesResponse;
    return data.images?.[nodeId] ?? null;
  } catch {
    return null;
  }
}

/**
 * Pulls the node's human-readable name (e.g., "Desktop — Hero v3") so we
 * can show it in the imported page's heading + title.
 */
export async function fetchFigmaNodeName(
  fileKey: string,
  nodeId: string | null,
  token: string
): Promise<string | null> {
  try {
    if (nodeId) {
      const url = new URL(`https://api.figma.com/v1/files/${fileKey}/nodes`);
      url.searchParams.set("ids", nodeId);
      url.searchParams.set("depth", "1");
      const res = await fetch(url.toString(), {
        headers: { "X-Figma-Token": token },
        cache: "no-store",
      });
      if (!res.ok) return null;
      const data = (await res.json()) as FigmaNodesResponse;
      return data.nodes?.[nodeId]?.document?.name ?? null;
    }
    // No nodeId — fetch the file's top-level name.
    const res = await fetch(`https://api.figma.com/v1/files/${fileKey}?depth=1`, {
      headers: { "X-Figma-Token": token },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as FigmaNodesResponse;
    return data.name ?? null;
  } catch {
    return null;
  }
}
