"use client";

import { useEffect, useMemo, useState } from "react";
import type { Data } from "@puckeditor/core";
import { auditPage } from "@/lib/seo-checks";
import type { SeoFinding } from "@/lib/seo-types";

type Suggestion = {
  priority: "high" | "med" | "low";
  change: string;
  reason: string;
  targetBlock?: string;
};

export type SeoPanelHandle = {
  score: number;
  findingCount: number;
};

export function SeoScoreButton({
  slug,
  data,
  onClick,
  isOpen,
}: {
  slug: string;
  data: Data;
  onClick: () => void;
  isOpen: boolean;
}) {
  const audit = useMemo(
    () =>
      auditPage({
        slug,
        pageTitle: "",
        seo: extractSeoFromData(data),
        data,
      }),
    [slug, data]
  );

  const tone =
    audit.score >= 85
      ? "var(--primary)"
      : audit.score >= 65
      ? "#c47d00"
      : "#c0392b";

  return (
    <button
      type="button"
      className="seo-score-btn"
      onClick={onClick}
      aria-pressed={isOpen}
      title="Open SEO panel"
      style={{
        background: "transparent",
        border: `1.5px solid ${tone}`,
        color: tone,
        padding: "5px 12px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        cursor: "pointer",
        whiteSpace: "nowrap",
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
      }}
    >
      <span style={{ fontWeight: 700 }}>SEO · {audit.score}</span>
      <span style={{ fontSize: 10, fontWeight: 500, opacity: 0.85 }}>
        /100
      </span>
      {audit.findings.length > 0 && (
        <span
          style={{
            fontSize: 10,
            padding: "1px 6px",
            background: tone,
            color: "white",
            borderRadius: 10,
            marginLeft: 2,
          }}
        >
          {audit.findings.length}
        </span>
      )}
    </button>
  );
}

function extractSeoFromData(data: Data) {
  const root = (data as { root?: { props?: Record<string, unknown> } }).root;
  const p = root?.props ?? {};
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  const bool = (v: unknown) => (typeof v === "boolean" ? v : undefined);
  return {
    title: str(p.seoTitle),
    description: str(p.seoDescription),
    ogImage: str(p.seoOgImage),
    canonicalUrl: str(p.seoCanonical),
    noindex: bool(p.seoNoindex),
  };
}

export function SeoPanel({
  slug,
  pageTitle,
  data,
  open,
  onClose,
}: {
  slug: string;
  pageTitle: string;
  data: Data;
  open: boolean;
  onClose: () => void;
}) {
  const [analyzing, setAnalyzing] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const audit = useMemo(
    () =>
      auditPage({
        slug,
        pageTitle,
        seo: extractSeoFromData(data),
        data,
      }),
    [slug, pageTitle, data]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const analyze = async () => {
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await fetch(`/api/pages/${slug}/analyze-seo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data,
          seo: extractSeoFromData(data),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAnalyzeError(
          (body as { error?: string }).error ?? "Analysis failed"
        );
        return;
      }
      const typed = body as { suggestions: Suggestion[] };
      setSuggestions(typed.suggestions);
    } catch (e) {
      setAnalyzeError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  if (!open) return null;

  const scoreTone =
    audit.score >= 85
      ? "var(--primary)"
      : audit.score >= 65
      ? "#c47d00"
      : "#c0392b";

  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.25)",
          zIndex: 60,
        }}
      />
      <aside
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          width: 420,
          maxWidth: "100vw",
          background: "var(--theme-elevation-0, var(--surface, #fff))",
          boxShadow: "-4px 0 24px rgba(0,0,0,0.12)",
          zIndex: 70,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <header
          style={{
            padding: "16px 20px",
            borderBottom:
              "1px solid var(--theme-elevation-150, var(--outline-variant, #e5e7eb))",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 16 }}>SEO</h2>
            <div
              style={{
                fontSize: 12,
                color: "var(--theme-elevation-500, var(--on-surface-dim, #6b7280))",
                marginTop: 2,
              }}
            >
              /{slug}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: "transparent",
              border: "none",
              fontSize: 20,
              cursor: "pointer",
              color:
                "var(--theme-elevation-600, var(--on-surface-variant, #4b5563))",
              padding: 4,
            }}
          >
            ×
          </button>
        </header>

        <div style={{ overflowY: "auto", padding: 20 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "12px 16px",
              background:
                "var(--theme-elevation-50, var(--surface-lowest, #f9fafb))",
              borderRadius: 12,
              marginBottom: 18,
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                border: `4px solid ${scoreTone}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
                fontWeight: 700,
                color: scoreTone,
                flexShrink: 0,
              }}
            >
              {audit.score}
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>
                {audit.score >= 85
                  ? "Looking good"
                  : audit.score >= 65
                  ? "Some polish available"
                  : "Needs attention"}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color:
                    "var(--theme-elevation-500, var(--on-surface-dim, #6b7280))",
                  marginTop: 2,
                }}
              >
                {audit.findings.length} finding
                {audit.findings.length === 1 ? "" : "s"} · edit SEO fields
                in the left sidebar when nothing is selected
              </div>
            </div>
          </div>

          <h3 style={sectionHeading}>Automated checks</h3>
          {audit.findings.length === 0 ? (
            <p
              style={{
                fontSize: 13,
                color:
                  "var(--theme-elevation-500, var(--on-surface-dim, #6b7280))",
              }}
            >
              No issues found. Click below for contextual suggestions from
              the assistant.
            </p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {audit.findings.map((f) => (
                <FindingRow key={f.id} finding={f} />
              ))}
            </ul>
          )}

          <h3 style={{ ...sectionHeading, marginTop: 24 }}>
            Smart analysis
          </h3>
          <p
            style={{
              fontSize: 12,
              color:
                "var(--theme-elevation-500, var(--on-surface-dim, #6b7280))",
              marginBottom: 12,
              lineHeight: 1.5,
            }}
          >
            The assistant reads your whole page and suggests specific changes
            based on what <em>this</em> page is supposed to do (inferred
            from its URL slug).
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={analyze}
            disabled={analyzing}
            style={{ width: "100%", justifyContent: "center" }}
          >
            {analyzing
              ? "Analyzing…"
              : suggestions.length > 0
              ? "Re-analyze page"
              : "Analyze page"}
          </button>

          {analyzeError && (
            <div
              style={{
                fontSize: 13,
                color: "var(--secondary)",
                background: "rgba(184,0,73,0.08)",
                padding: "10px 12px",
                borderRadius: 8,
                marginTop: 12,
              }}
            >
              {analyzeError}
            </div>
          )}

          {suggestions.length > 0 && (
            <>
              <div
                style={{
                  fontSize: 11,
                color:
                  "var(--theme-elevation-500, var(--on-surface-dim, #6b7280))",
                  marginTop: 14,
                  marginBottom: 8,
                }}
              >
                {suggestions.length} suggestion
                {suggestions.length === 1 ? "" : "s"}
              </div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {suggestions.map((s, i) => (
                  <SuggestionRow key={i} suggestion={s} />
                ))}
              </ul>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

const sectionHeading: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  color: "var(--theme-elevation-600, var(--on-surface-variant, #4b5563))",
  margin: "0 0 10px 0",
};

function FindingRow({ finding }: { finding: SeoFinding }) {
  const tone =
    finding.severity === "error"
      ? "#c0392b"
      : finding.severity === "warn"
      ? "#c47d00"
      : "#4a6a87";
  return (
    <li
      style={{
        padding: "10px 12px",
        marginBottom: 8,
        background: "var(--theme-elevation-50, var(--surface-lowest, #f9fafb))",
        borderRadius: 8,
        borderLeft: `3px solid ${tone}`,
        fontSize: 13,
        lineHeight: 1.5,
      }}
    >
      <div style={{ display: "flex", alignItems: "start", gap: 8 }}>
        <span
          style={{
            color: tone,
            fontWeight: 700,
            fontSize: 10,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            flexShrink: 0,
            marginTop: 2,
          }}
        >
          {finding.severity}
        </span>
        <span>{finding.message}</span>
      </div>
    </li>
  );
}

/**
 * Scroll the Puck iframe's rendered content to the block with the given
 * id and pulse-highlight it. Falls back gracefully if Puck's DOM surface
 * changes shape — we try three selector variants before giving up.
 */
function jumpToBlock(blockId: string) {
  // Puck renders the page preview inside an iframe; the data attributes
  // Puck adds to each block wrapper differ by version, so try a few.
  const iframe = document.querySelector<HTMLIFrameElement>(
    'iframe[id^="preview-frame"], iframe.puck-preview, iframe'
  );
  const doc = iframe?.contentDocument;
  if (!doc) return;

  // Try Puck's data attributes first; fall back to looking for any
  // element whose rendered HTML id happens to match (some wrappers use
  // the block id as an HTML id).
  const candidates = [
    `[data-puck-dnd="${CSS.escape(blockId)}"]`,
    `[data-rfd-draggable-id="${CSS.escape(blockId)}"]`,
    `[data-puck-dropzone-item="${CSS.escape(blockId)}"]`,
    `#${CSS.escape(blockId)}`,
  ];
  let target: Element | null = null;
  for (const sel of candidates) {
    target = doc.querySelector(sel);
    if (target) break;
  }
  if (!target) return;

  target.scrollIntoView({ behavior: "smooth", block: "center" });

  // Inject a short pulse style into the iframe doc once, reuse on each jump.
  const styleId = "cardoor-jump-pulse";
  if (!doc.getElementById(styleId)) {
    const style = doc.createElement("style");
    style.id = styleId;
    style.textContent = `
      @keyframes cardoor-jump-pulse {
        0% { box-shadow: 0 0 0 0 rgba(0,104,96,0.55); outline: 3px solid rgba(0,104,96,0.8); }
        100% { box-shadow: 0 0 0 16px rgba(0,104,96,0); outline: 3px solid rgba(0,104,96,0); }
      }
      .cardoor-jump-flash {
        animation: cardoor-jump-pulse 1.4s ease-out;
        outline-offset: 2px;
      }
    `;
    doc.head.appendChild(style);
  }
  target.classList.remove("cardoor-jump-flash");
  // Force reflow so the class-add re-triggers the animation on repeat clicks.
  void (target as HTMLElement).offsetWidth;
  target.classList.add("cardoor-jump-flash");
  window.setTimeout(() => target?.classList.remove("cardoor-jump-flash"), 1500);
}

function SuggestionRow({ suggestion }: { suggestion: Suggestion }) {
  const priTone =
    suggestion.priority === "high"
      ? "#c0392b"
      : suggestion.priority === "med"
      ? "#c47d00"
      : "#4a6a87";
  return (
    <li
      style={{
        padding: "12px 14px",
        marginBottom: 10,
        background: "var(--theme-elevation-50, var(--surface-lowest, #f9fafb))",
        borderRadius: 10,
        borderLeft: `3px solid ${priTone}`,
        fontSize: 13,
        lineHeight: 1.5,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 4,
        }}
      >
        <span
          style={{
            color: priTone,
            fontWeight: 700,
            fontSize: 10,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}
        >
          {suggestion.priority}
        </span>
        {suggestion.targetBlock && (
          <button
            type="button"
            onClick={() => jumpToBlock(suggestion.targetBlock!)}
            style={{
              fontSize: 11,
              fontFamily: "ui-monospace, monospace",
              color: "var(--primary)",
              background: "rgba(0, 104, 96, 0.08)",
              border: "1px solid rgba(0, 104, 96, 0.25)",
              padding: "1px 8px",
              borderRadius: 10,
              cursor: "pointer",
            }}
            title="Scroll the preview to this block and flash-highlight it"
          >
            Jump to {suggestion.targetBlock} ↓
          </button>
        )}
      </div>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{suggestion.change}</div>
      <div
        style={{
          fontSize: 12,
          color:
            "var(--theme-elevation-600, var(--on-surface-variant, #4b5563))",
        }}
      >
        {suggestion.reason}
      </div>
    </li>
  );
}
