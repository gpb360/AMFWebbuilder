"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type ImportResponse = {
  slug: string;
  title: string;
  aiTranslated?: boolean;
  translationModel?: string | null;
  translationVia?: "cli" | "api" | null;
  translationError?: string | null;
  blockCount?: number;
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

export function ImportFigmaForm() {
  const router = useRouter();
  const [figmaUrl, setFigmaUrl] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [progressMsg, setProgressMsg] = useState<string | null>(null);

  function onTitleChange(v: string) {
    setTitle(v);
    if (!slugEdited) setSlug(slugify(v));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!figmaUrl.trim() || !title.trim() || !slug.trim()) {
      setError("Figma URL, title, and slug are all required.");
      return;
    }

    setPending(true);
    setProgressMsg("Fetching Figma frame and asking Claude to translate…");
    const res = await fetch("/api/pages/import-figma", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ figmaUrl, title, slug }),
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => ({ error: "import failed" }))) as {
        error?: string;
      };
      setError(body.error ?? "Could not import from Figma.");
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
      setProgressMsg(
        `Translated ${body.blockCount ?? 0} blocks with ${body.translationModel ?? "Claude"}${via} — opening editor…`
      );
    } else if (body?.translationError) {
      setProgressMsg(
        `AI translation skipped (${body.translationError}). Opening editor with reference image…`
      );
    }
    // Small delay so the status message is readable before the redirect.
    setTimeout(() => router.push(`/studio/${slug}`), 600);
  }

  const fieldStyle: React.CSSProperties = {
    width: "100%",
    padding: "12px 14px",
    background: "var(--surface-lowest)",
    border: "1px solid var(--outline-variant)",
    borderRadius: "var(--radius-md)",
    fontSize: 15,
    fontFamily: "inherit",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: 13,
    fontWeight: 600,
    marginBottom: 6,
  };

  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="figmaUrl" style={labelStyle}>
        Figma frame URL
      </label>
      <input
        id="figmaUrl"
        type="url"
        value={figmaUrl}
        onChange={(e) => setFigmaUrl(e.target.value)}
        placeholder="https://www.figma.com/design/abc123.../?node-id=10-42"
        autoFocus
        style={{
          ...fieldStyle,
          marginBottom: 6,
          fontFamily: "ui-monospace, monospace",
          fontSize: 13,
        }}
      />
      <p style={{ fontSize: 12, color: "var(--on-surface-dim)", marginBottom: 18 }}>
        Right-click a frame in Figma → Copy link → paste here.
      </p>

      <label htmlFor="title" style={labelStyle}>
        Page title
      </label>
      <input
        id="title"
        type="text"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder="Sell my car landing page"
        style={{ ...fieldStyle, marginBottom: 16 }}
      />

      <label htmlFor="slug" style={labelStyle}>
        URL slug
      </label>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 20 }}>
        <span
          style={{
            padding: "12px 10px",
            background: "var(--surface-low)",
            border: "1px solid var(--outline-variant)",
            borderRight: 0,
            borderRadius: "var(--radius-md) 0 0 var(--radius-md)",
            fontSize: 14,
            color: "var(--on-surface-variant)",
            fontFamily: "ui-monospace, monospace",
          }}
        >
          /
        </span>
        <input
          id="slug"
          type="text"
          value={slug}
          onChange={(e) => {
            setSlug(slugify(e.target.value));
            setSlugEdited(true);
          }}
          placeholder="sell-my-car"
          style={{
            ...fieldStyle,
            borderRadius: "0 var(--radius-md) var(--radius-md) 0",
            fontFamily: "ui-monospace, monospace",
            fontSize: 14,
          }}
        />
      </div>

      {error && (
        <div
          style={{
            color: "var(--secondary)",
            fontSize: 14,
            marginBottom: 16,
            padding: "10px 12px",
            background: "rgba(184, 0, 73, 0.08)",
            borderRadius: "var(--radius-sm)",
          }}
        >
          {error}
        </div>
      )}

      {progressMsg && !error && (
        <div
          style={{
            color: "var(--primary)",
            fontSize: 14,
            marginBottom: 16,
            padding: "10px 12px",
            background: "rgba(0, 104, 96, 0.08)",
            borderRadius: "var(--radius-sm)",
          }}
        >
          {progressMsg}
        </div>
      )}

      <div style={{ display: "flex", gap: 12 }}>
        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary"
          style={{ flex: 1, justifyContent: "center" }}
        >
          {pending ? "Importing from Figma…" : "Import frame"}
        </button>
        <Link href="/studio" className="btn btn-ghost">
          Cancel
        </Link>
      </div>

      <p
        style={{
          fontSize: 12,
          color: "var(--on-surface-dim)",
          marginTop: 18,
          lineHeight: 1.5,
        }}
      >
        With <code style={{ fontFamily: "ui-monospace, monospace" }}>FIGMA_TOKEN</code>{" "}
        in <code style={{ fontFamily: "ui-monospace, monospace" }}>.env</code>{" "}
        and the <code style={{ fontFamily: "ui-monospace, monospace" }}>claude</code>{" "}
        CLI logged in on this machine, we auto-translate the frame into real,
        editable CarDoor blocks — using your existing Claude Code subscription,
        no extra API key. Without Claude Code, you get a reference screenshot
        to rebuild manually. Translation is a starting point — expect to
        refine copy and swap composite blocks where the intent didn&apos;t
        come through.
      </p>
    </form>
  );
}
