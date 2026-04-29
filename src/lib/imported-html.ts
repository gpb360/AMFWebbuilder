export type SimplifiedHtmlDesign = {
  kind: "html";
  headings: string[];
  paragraphs: string[];
  buttons: string[];
  links: Array<{ text: string; href: string }>;
  images: Array<{ src: string; alt: string }>;
  classNames: string[];
  textPreview: string;
};

const BLOCKED_TAGS =
  /<\/?(script|style|iframe|object|embed|link|meta|base|form|input|textarea|select|option|canvas)[^>]*>/gi;
const BLOCKED_TAG_CONTENT =
  /<(script|style|iframe|object|embed|form|select|textarea|canvas)\b[^>]*>[\s\S]*?<\/\1>/gi;
const EVENT_ATTRS = /\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
const DANGEROUS_ATTRS =
  /\s+(srcdoc|formaction|xlink:href)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
const DANGEROUS_URL_ATTRS =
  /\s+(href|src)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const STYLE_ATTRS = /\s+style\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi;

export function sanitizeImportedHtml(raw: string) {
  let html = String(raw ?? "").slice(0, 80_000);

  html = html
    .replace(/<!doctype[^>]*>/gi, "")
    .replace(/<\/?(html|head|body)[^>]*>/gi, "")
    .replace(BLOCKED_TAG_CONTENT, "")
    .replace(BLOCKED_TAGS, "")
    .replace(EVENT_ATTRS, "")
    .replace(DANGEROUS_ATTRS, "")
    .replace(DANGEROUS_URL_ATTRS, (full, attr, _wrapped, dbl, single, bare) => {
      const value = String(dbl ?? single ?? bare ?? "").trim();
      const lower = value.toLowerCase();
      const isSafe =
        lower.startsWith("/") ||
        lower.startsWith("#") ||
        lower.startsWith("http://") ||
        lower.startsWith("https://") ||
        lower.startsWith("mailto:") ||
        (attr.toLowerCase() === "src" && lower.startsWith("data:image/"));

      return isSafe ? ` ${attr}="${escapeHtmlAttr(value)}"` : "";
    })
    .replace(STYLE_ATTRS, (_full, _wrapped, dbl, single, bare) => {
      const value = String(dbl ?? single ?? bare ?? "").trim();
      const safe = sanitizeInlineStyle(value);
      return safe ? ` style="${escapeHtmlAttr(safe)}"` : "";
    });

  return html.trim();
}

export function sanitizeImportedCss(raw: string) {
  return String(raw ?? "")
    .slice(0, 80_000)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/@import[^;]+;/gi, "")
    .replace(/@font-face\s*{[\s\S]*?}/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/expression\s*\(/gi, "")
    .replace(/behavior\s*:/gi, "")
    .replace(/-moz-binding\s*:/gi, "")
    .replace(/[<>]/g, "")
    .trim();
}

export function buildElementContainerSrcDoc(params: {
  html: string;
  css?: string;
  label?: string;
}) {
  const html = sanitizeImportedHtml(params.html);
  const css = sanitizeImportedCss(params.css ?? "");
  const title = escapeHtml(params.label ?? "Imported design element");

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; min-height: 100%; }
  body {
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    color: #172120;
    background: transparent;
  }
  img, svg, video { max-width: 100%; height: auto; }
  a { color: inherit; }
  ${css}
</style>
</head>
<body>${html}</body>
</html>`;
}

export function summarizeHtmlDesign(html: string, css: string = ""): SimplifiedHtmlDesign {
  const source = sanitizeImportedHtml(html);
  const textPreview = collapseWhitespace(stripTags(source)).slice(0, 2800);

  return {
    kind: "html",
    headings: extractTagText(source, "h[1-6]").slice(0, 24),
    paragraphs: extractTagText(source, "p").slice(0, 40),
    buttons: [
      ...extractTagText(source, "button"),
      ...extractAnchors(source)
        .filter((link) => looksLikeButton(link.text, link.className))
        .map((link) => link.text),
    ].slice(0, 24),
    links: extractAnchors(source)
      .map(({ text, href }) => ({ text, href }))
      .slice(0, 40),
    images: extractImages(source).slice(0, 30),
    classNames: extractClassNames(source, css).slice(0, 80),
    textPreview,
  };
}

function sanitizeInlineStyle(value: string) {
  const lower = value.toLowerCase();
  if (
    lower.includes("javascript:") ||
    lower.includes("expression(") ||
    lower.includes("-moz-binding") ||
    lower.includes("behavior:")
  ) {
    return "";
  }

  return value.replace(/[<>]/g, "");
}

function extractTagText(html: string, tagPattern: string) {
  const results: string[] = [];
  const re = new RegExp(`<(${tagPattern})\\b[^>]*>([\\s\\S]*?)<\\/\\1>`, "gi");
  let match: RegExpExecArray | null;

  while ((match = re.exec(html))) {
    const text = collapseWhitespace(stripTags(match[2]));
    if (text) results.push(text);
  }

  return results;
}

function extractAnchors(html: string) {
  const results: Array<{ text: string; href: string; className: string }> = [];
  const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;

  while ((match = re.exec(html))) {
    const attrs = match[1];
    const text = collapseWhitespace(stripTags(match[2]));
    const href = getAttr(attrs, "href") ?? "";
    const className = getAttr(attrs, "class") ?? "";
    if (text || href) results.push({ text, href, className });
  }

  return results;
}

function extractImages(html: string) {
  const results: Array<{ src: string; alt: string }> = [];
  const re = /<img\b([^>]*)>/gi;
  let match: RegExpExecArray | null;

  while ((match = re.exec(html))) {
    const attrs = match[1];
    const src = getAttr(attrs, "src") ?? "";
    const alt = getAttr(attrs, "alt") ?? "";
    if (src) results.push({ src, alt });
  }

  return results;
}

function extractClassNames(html: string, css: string) {
  const names = new Set<string>();
  const attrRe = /\sclass\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let attrMatch: RegExpExecArray | null;

  while ((attrMatch = attrRe.exec(html))) {
    const value = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? "";
    for (const name of value.split(/\s+/)) {
      if (name) names.add(name);
    }
  }

  const cssRe = /\.([_a-zA-Z][-_a-zA-Z0-9]*)/g;
  let cssMatch: RegExpExecArray | null;
  while ((cssMatch = cssRe.exec(css))) {
    names.add(cssMatch[1]);
  }

  return [...names];
}

function getAttr(attrs: string, name: string) {
  const re = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i");
  const match = attrs.match(re);
  return match ? match[2] ?? match[3] ?? match[4] ?? "" : null;
}

function looksLikeButton(text: string, className: string) {
  const haystack = `${text} ${className}`.toLowerCase();
  return /\b(button|btn|cta|start|get|sell|value|submit|continue|next)\b/.test(
    haystack
  );
}

function stripTags(html: string) {
  return html.replace(/<[^>]+>/g, " ");
}

function collapseWhitespace(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function escapeHtml(value: string) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlAttr(value: string) {
  return escapeHtml(value).replace(/"/g, "&quot;");
}
