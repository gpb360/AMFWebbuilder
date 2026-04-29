"use client";

import { Fragment, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type SourceType =
  | "stitch-html"
  | "stitch-mcp"
  | "figma-url"
  | "screenshot-image";

type ImportResponse = {
  id?: string;
  slug: string;
  title: string;
  editorUrl?: string;
  sourceType?: SourceType;
  aiTranslated?: boolean;
  translationModel?: string | null;
  translationVia?: "cli" | "api" | "local" | null;
  translationError?: string | null;
  blockCount?: number;
  usedElementFallback?: boolean;
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function ImportDesignForm({
  apiEndpoint = "/api/pages/import-design",
  cancelHref = "/studio",
}: {
  apiEndpoint?: string;
  cancelHref?: string;
}) {
  const router = useRouter();
  const [sourceType, setSourceType] = useState<SourceType>("stitch-mcp");
  const [stitchUrl, setStitchUrl] = useState("");
  const [stitchProjectId, setStitchProjectId] = useState("");
  const [stitchScreenId, setStitchScreenId] = useState("");
  const [figmaUrl, setFigmaUrl] = useState("");
  const [html, setHtml] = useState("");
  const [css, setCss] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [imageName, setImageName] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [progressMsg, setProgressMsg] = useState<string | null>(null);

  function onTitleChange(value: string) {
    setTitle(value);
    if (!slugEdited) setSlug(slugify(value));
  }

  async function readTextFile(file: File | null, setter: (value: string) => void) {
    if (!file) return;
    setter(await file.text());
    if (!title.trim()) onTitleChange(file.name.replace(/\.[^.]+$/, ""));
  }

  function readScreenshotFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Upload a PNG, JPG, WebP, or GIF screenshot.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Screenshot must be 5 MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(typeof reader.result === "string" ? reader.result : "");
      setImageName(file.name);
      if (!title.trim()) onTitleChange(file.name.replace(/\.[^.]+$/, ""));
      setError(null);
    };
    reader.onerror = () => setError("Could not read that screenshot file.");
    reader.readAsDataURL(file);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!title.trim() || !slug.trim()) {
      setError("Page title and slug are required.");
      return;
    }

    if (sourceType === "stitch-html" && !html.trim()) {
      setError("Paste the Stitch HTML export before importing.");
      return;
    }

    if (
      sourceType === "stitch-mcp" &&
      !stitchUrl.trim() &&
      (!stitchProjectId.trim() || !stitchScreenId.trim())
    ) {
      setError("Paste a Stitch URL or enter both project ID and screen ID.");
      return;
    }

    if (sourceType === "figma-url" && !figmaUrl.trim()) {
      setError("Paste a Figma frame URL before importing.");
      return;
    }

    if (sourceType === "screenshot-image" && !imageDataUrl) {
      setError("Upload a screenshot before importing.");
      return;
    }

    setPending(true);
    setProgressMsg(
      sourceType === "stitch-html"
        ? "Reading Stitch HTML/CSS and translating into editable blocks..."
        : sourceType === "stitch-mcp"
        ? "Fetching Stitch screen through MCP and translating into editable blocks..."
        : sourceType === "screenshot-image"
        ? "Analyzing screenshot and composing editable block structure..."
        : "Fetching Figma frame and translating into editable blocks..."
    );

    const res = await fetch(apiEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceType,
        stitchUrl,
        stitchProjectId,
        stitchScreenId,
        figmaUrl,
        html,
        css,
        imageDataUrl,
        imageName,
        title,
        slug,
      }),
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => ({ error: "import failed" }))) as {
        error?: string;
      };
      setError(body.error ?? "Could not import this design.");
      setPending(false);
      setProgressMsg(null);
      return;
    }

    const body = (await res.json().catch(() => null)) as ImportResponse | null;
    if (body?.aiTranslated) {
      const via =
        body.translationVia === "cli"
          ? " via Claude Code CLI"
          : body.translationVia === "api"
          ? " via Anthropic API"
          : "";
      const fallback =
        body.usedElementFallback
          ? " Some complex regions landed as Element Containers."
          : "";
      setProgressMsg(
        `Translated ${body.blockCount ?? 0} blocks with ${
          body.translationModel ?? "Claude"
        }${via}.${fallback} Opening CMS editor...`
      );
    } else if (body?.translationVia === "local") {
      const fallback =
        body.usedElementFallback
          ? " Some complex regions landed as Element Containers."
          : " Obvious sections became native editable blocks.";
      setProgressMsg(
        `Claude translation was unavailable, so the local importer created ${
          body.blockCount ?? 0
        } editable block${body.blockCount === 1 ? "" : "s"}.${fallback} Opening CMS editor...`
      );
    } else if (body?.translationError) {
      setProgressMsg(
        `Translation skipped (${body.translationError}). Opening CMS editor...`
      );
    }

    const destination =
      body?.editorUrl ?? (body?.id ? `/admin/editor/pages/${body.id}` : `/studio/${slug}`);
    setTimeout(() => router.push(destination), 600);
  }

  return (
    <form onSubmit={onSubmit}>
      <fieldset style={sourceSelectorStyle}>
        <legend style={labelStyle}>Import source</legend>
        <SourceChoice
          active={sourceType === "stitch-html"}
          label="Stitch HTML/CSS"
          description="Paste exported code when MCP is unavailable."
          onClick={() => setSourceType("stitch-html")}
        />
        <SourceChoice
          active={sourceType === "stitch-mcp"}
          label="Stitch MCP"
          description="Best demo path: fetch screen code directly."
          onClick={() => setSourceType("stitch-mcp")}
        />
        <SourceChoice
          active={sourceType === "figma-url"}
          label="Figma frame URL"
          description="Uses Figma layer data first; screenshot is reference only."
          onClick={() => setSourceType("figma-url")}
        />
        <SourceChoice
          active={sourceType === "screenshot-image"}
          label="Screenshot image"
          description="AI image analysis fallback. Never imports as one flat page."
          onClick={() => setSourceType("screenshot-image")}
        />
      </fieldset>

      {sourceType === "stitch-html" ? (
        <Fragment key="stitch-html-fields">
          <label htmlFor="stitchHtmlFile" style={labelStyle}>
            HTML file <span style={{ color: "var(--on-surface-dim, #6c757d)" }}>(optional)</span>
          </label>
          <input
            id="stitchHtmlFile"
            type="file"
            accept=".html,.htm,text/html"
            onChange={(event) =>
              void readTextFile(event.currentTarget.files?.[0] ?? null, setHtml)
            }
            style={{ ...fieldStyle, padding: 10 }}
          />
          <p style={helpStyle}>
            Upload the exported Stitch HTML file, or paste markup directly below.
          </p>

          <label htmlFor="stitchHtml" style={labelStyle}>
            Stitch HTML
          </label>
          <textarea
            id="stitchHtml"
            value={html}
            onChange={(event) => setHtml(event.target.value)}
            placeholder={'<section class="hero">...</section>'}
            autoFocus
            style={{ ...fieldStyle, minHeight: 190, fontFamily: monoFont }}
          />
          <p style={helpStyle}>
            Paste the HTML body or component markup from Stitch. Scripts and unsafe
            tags are stripped before rendering.
          </p>

          <label htmlFor="stitchCss" style={labelStyle}>
            Stitch CSS <span style={{ color: "var(--on-surface-dim)" }}>(optional)</span>
          </label>
          <input
            id="stitchCssFile"
            type="file"
            accept=".css,text/css"
            onChange={(event) =>
              void readTextFile(event.currentTarget.files?.[0] ?? null, setCss)
            }
            style={{ ...fieldStyle, padding: 10 }}
          />
          <textarea
            id="stitchCss"
            value={css}
            onChange={(event) => setCss(event.target.value)}
            placeholder=".hero { display: grid; gap: 24px; }"
            style={{ ...fieldStyle, minHeight: 130, fontFamily: monoFont }}
          />
          <p style={helpStyle}>
            CSS is scoped inside a sandboxed Element Container when fallback is
            needed, so it cannot spill into the CMS chrome.
          </p>
        </Fragment>
      ) : sourceType === "stitch-mcp" ? (
        <Fragment key="stitch-mcp-fields">
          <label htmlFor="stitchUrl" style={labelStyle}>
            Stitch screen URL{" "}
            <span style={{ color: "var(--on-surface-dim, #6c757d)" }}>
              (optional)
            </span>
          </label>
          <input
            id="stitchUrl"
            type="url"
            value={stitchUrl}
            onChange={(event) => setStitchUrl(event.target.value)}
            placeholder="https://stitch.withgoogle.com/..."
            autoFocus
            style={{
              ...fieldStyle,
              fontFamily: monoFont,
              fontSize: 13,
            }}
          />
          <p style={helpStyle}>
            If the URL does not include both IDs, paste them below. The server
            uses Stitch MCP's <code>get_screen_code</code> tool, then converts
            the returned HTML into editable blocks. Full{" "}
            <code>projects/.../screens/...</code> references are accepted and
            normalized automatically.
          </p>

          <div
            style={{
              display: "grid",
              gap: 12,
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              marginBottom: 6,
            }}
          >
            <div>
              <label htmlFor="stitchProjectId" style={labelStyle}>
                Project ID
              </label>
              <input
                id="stitchProjectId"
                type="text"
                value={stitchProjectId}
                onChange={(event) => setStitchProjectId(event.target.value)}
                placeholder="123456789"
                style={{
                  ...fieldStyle,
                  fontFamily: monoFont,
                  fontSize: 13,
                  marginBottom: 0,
                }}
              />
            </div>
            <div>
              <label htmlFor="stitchScreenId" style={labelStyle}>
                Screen ID
              </label>
              <input
                id="stitchScreenId"
                type="text"
                value={stitchScreenId}
                onChange={(event) => setStitchScreenId(event.target.value)}
                placeholder="abc123 or projects/.../screens/abc123"
                style={{
                  ...fieldStyle,
                  fontFamily: monoFont,
                  fontSize: 13,
                  marginBottom: 0,
                }}
              />
            </div>
          </div>
          <p style={helpStyle}>
            Requires local MCP auth: run{" "}
            <code>npx @_davideast/stitch-mcp init</code> or set{" "}
            <code>STITCH_API_KEY</code>. This avoids screenshot-only Figma-style
            imports and gives the translator real HTML structure.
          </p>
        </Fragment>
      ) : sourceType === "figma-url" ? (
        <Fragment key="figma-url-fields">
          <label htmlFor="figmaUrl" style={labelStyle}>
            Figma frame URL
          </label>
          <input
            id="figmaUrl"
            type="url"
            value={figmaUrl}
            onChange={(event) => setFigmaUrl(event.target.value)}
            placeholder="https://www.figma.com/design/abc123.../?node-id=10-42"
            autoFocus
            style={{
              ...fieldStyle,
              fontFamily: monoFont,
              fontSize: 13,
            }}
          />
          <p style={helpStyle}>Right-click a frame in Figma, copy link, paste here.</p>
        </Fragment>
      ) : (
        <Fragment key="screenshot-image-fields">
          <label htmlFor="screenshotFile" style={labelStyle}>
            Screenshot image
          </label>
          <input
            id="screenshotFile"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(event) =>
              readScreenshotFile(event.currentTarget.files?.[0] ?? null)
            }
            style={{ ...fieldStyle, padding: 10 }}
          />
          <p style={helpStyle}>
            Use this only when there is no Stitch HTML or Figma layer data. The
            import will fail closed if AI image analysis is unavailable, rather
            than creating another screenshot-only page.
          </p>
          {imageName ? (
            <div style={previewNoticeStyle}>
              Ready to analyze <strong>{imageName}</strong>.
            </div>
          ) : null}
        </Fragment>
      )}

      <label htmlFor="title" style={labelStyle}>
        Page title
      </label>
      <input
        id="title"
        type="text"
        value={title}
        onChange={(event) => onTitleChange(event.target.value)}
        placeholder="Stitch landing page concept"
        style={{ ...fieldStyle, marginBottom: 16 }}
      />

      <label htmlFor="slug" style={labelStyle}>
        URL slug
      </label>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 20 }}>
        <span style={slugPrefixStyle}>/</span>
        <input
          id="slug"
          type="text"
          value={slug}
          onChange={(event) => {
            setSlug(slugify(event.target.value));
            setSlugEdited(true);
          }}
          placeholder="stitch-landing-page"
          style={{
            ...fieldStyle,
            borderRadius: "0 var(--radius-md) var(--radius-md) 0",
            fontFamily: monoFont,
            fontSize: 14,
          }}
        />
      </div>

      {error && <div style={errorStyle}>{error}</div>}
      {progressMsg && !error && <div style={progressStyle}>{progressMsg}</div>}

      <div style={{ display: "flex", gap: 12 }}>
        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary"
          style={{ flex: 1, justifyContent: "center" }}
        >
          {pending
            ? "Importing design..."
            : sourceType === "stitch-html"
            ? "Import Stitch design"
            : sourceType === "stitch-mcp"
            ? "Import Stitch screen"
            : sourceType === "screenshot-image"
            ? "Import screenshot"
            : "Import Figma frame"}
        </button>
        <Link href={cancelHref} className="btn btn-ghost">
          Cancel
        </Link>
      </div>

      <p style={footnoteStyle}>
        The importer tries to create native CarDoor blocks first. Anything too
        custom lands in an Element Container, so the designer can drag it around
        now and we can progressively replace it with real blocks later.
      </p>
    </form>
  );
}

function SourceChoice({
  active,
  label,
  description,
  onClick,
}: {
  active: boolean;
  label: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        ...sourceChoiceStyle,
        borderColor: active
          ? "var(--primary)"
          : "var(--outline-variant, var(--theme-elevation-150, #e5e7eb))",
        boxShadow: active ? "inset 0 0 0 1px var(--primary)" : "none",
        color: active
          ? "var(--primary)"
          : "var(--on-surface, var(--theme-elevation-900, #0f1419))",
      }}
    >
      <strong style={{ display: "block", marginBottom: 4 }}>{label}</strong>
      <span
        style={{
          color: "var(--on-surface-variant, var(--theme-elevation-600, #495057))",
          fontSize: 12,
        }}
      >
        {description}
      </span>
    </button>
  );
}

const monoFont = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

const fieldStyle: CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  background: "var(--surface-lowest, var(--theme-elevation-0, #fff))",
  border: "1px solid var(--outline-variant, var(--theme-elevation-150, #e5e7eb))",
  borderRadius: "var(--radius-md)",
  fontSize: 15,
  fontFamily: "inherit",
  marginBottom: 6,
};

const labelStyle: CSSProperties = {
  display: "block",
  fontSize: 13,
  fontWeight: 700,
  marginBottom: 6,
};

const helpStyle: CSSProperties = {
  fontSize: 12,
  color: "var(--on-surface-dim, var(--theme-elevation-500, #6c757d))",
  marginBottom: 18,
  lineHeight: 1.45,
};

const sourceSelectorStyle: CSSProperties = {
  border: 0,
  display: "grid",
  gap: 10,
  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
  margin: "0 0 20px",
  padding: 0,
};

const sourceChoiceStyle: CSSProperties = {
  background: "var(--surface-lowest, var(--theme-elevation-0, #fff))",
  border: "1px solid var(--outline-variant, var(--theme-elevation-150, #e5e7eb))",
  borderRadius: "var(--radius-md)",
  cursor: "pointer",
  fontFamily: "inherit",
  padding: "12px 14px",
  textAlign: "left",
};

const slugPrefixStyle: CSSProperties = {
  padding: "12px 10px",
  background: "var(--surface-low, var(--theme-elevation-50, #f1f3f5))",
  border: "1px solid var(--outline-variant, var(--theme-elevation-150, #e5e7eb))",
  borderRight: 0,
  borderRadius: "var(--radius-md) 0 0 var(--radius-md)",
  fontSize: 14,
  color: "var(--on-surface-variant, var(--theme-elevation-600, #495057))",
  fontFamily: monoFont,
};

const errorStyle: CSSProperties = {
  color: "var(--secondary)",
  fontSize: 14,
  marginBottom: 16,
  padding: "10px 12px",
  background: "rgba(184, 0, 73, 0.08)",
  borderRadius: "var(--radius-sm)",
};

const progressStyle: CSSProperties = {
  color: "var(--primary)",
  fontSize: 14,
  marginBottom: 16,
  padding: "10px 12px",
  background: "rgba(0, 104, 96, 0.08)",
  borderRadius: "var(--radius-sm)",
};

const previewNoticeStyle: CSSProperties = {
  background: "rgba(0, 104, 96, 0.08)",
  border: "1px solid rgba(0, 104, 96, 0.18)",
  borderRadius: "var(--radius-sm)",
  color: "var(--primary)",
  fontSize: 13,
  marginBottom: 18,
  padding: "10px 12px",
};

const footnoteStyle: CSSProperties = {
  fontSize: 12,
  color: "var(--on-surface-dim, var(--theme-elevation-500, #6c757d))",
  marginTop: 18,
  lineHeight: 1.5,
};
