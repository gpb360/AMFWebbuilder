"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type SourceType = "stitch-html" | "figma-url";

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

export function ImportDesignForm() {
  const router = useRouter();
  const [sourceType, setSourceType] = useState<SourceType>("stitch-html");
  const [figmaUrl, setFigmaUrl] = useState("");
  const [html, setHtml] = useState("");
  const [css, setCss] = useState("");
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

    if (sourceType === "figma-url" && !figmaUrl.trim()) {
      setError("Paste a Figma frame URL before importing.");
      return;
    }

    setPending(true);
    setProgressMsg(
      sourceType === "stitch-html"
        ? "Reading Stitch HTML/CSS and translating into editable blocks..."
        : "Fetching Figma frame and translating into editable blocks..."
    );

    const res = await fetch("/api/pages/import-design", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceType,
        figmaUrl,
        html,
        css,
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
        body.usedElementFallback && sourceType === "stitch-html"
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
          description="Paste exported code from Stitch. Best first POC path."
          onClick={() => setSourceType("stitch-html")}
        />
        <SourceChoice
          active={sourceType === "figma-url"}
          label="Figma frame URL"
          description="Use the existing Figma frame importer as a fallback path."
          onClick={() => setSourceType("figma-url")}
        />
      </fieldset>

      {sourceType === "stitch-html" ? (
        <>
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
        </>
      ) : (
        <>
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
        </>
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
            : "Import Figma frame"}
        </button>
        <Link href="/studio" className="btn btn-ghost">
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
        borderColor: active ? "var(--primary)" : "var(--outline-variant)",
        boxShadow: active ? "inset 0 0 0 1px var(--primary)" : "none",
        color: active ? "var(--primary)" : "var(--on-surface)",
      }}
    >
      <strong style={{ display: "block", marginBottom: 4 }}>{label}</strong>
      <span style={{ color: "var(--on-surface-variant)", fontSize: 12 }}>
        {description}
      </span>
    </button>
  );
}

const monoFont = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

const fieldStyle: CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  background: "var(--surface-lowest)",
  border: "1px solid var(--outline-variant)",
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
  color: "var(--on-surface-dim)",
  marginBottom: 18,
  lineHeight: 1.45,
};

const sourceSelectorStyle: CSSProperties = {
  border: 0,
  display: "grid",
  gap: 10,
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  margin: "0 0 20px",
  padding: 0,
};

const sourceChoiceStyle: CSSProperties = {
  background: "var(--surface-lowest)",
  border: "1px solid var(--outline-variant)",
  borderRadius: "var(--radius-md)",
  cursor: "pointer",
  fontFamily: "inherit",
  padding: "12px 14px",
  textAlign: "left",
};

const slugPrefixStyle: CSSProperties = {
  padding: "12px 10px",
  background: "var(--surface-low)",
  border: "1px solid var(--outline-variant)",
  borderRight: 0,
  borderRadius: "var(--radius-md) 0 0 var(--radius-md)",
  fontSize: 14,
  color: "var(--on-surface-variant)",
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

const footnoteStyle: CSSProperties = {
  fontSize: 12,
  color: "var(--on-surface-dim)",
  marginTop: 18,
  lineHeight: 1.5,
};
