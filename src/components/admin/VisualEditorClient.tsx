"use client";

import { useCallback, useState } from "react";
import type { CSSProperties } from "react";
import type { Data } from "@puckeditor/core";
import { PuckEditor } from "@delmaredigital/payload-puck/client";
import { puckConfig } from "@/lib/puck-config";
import { visualEditorOverrides } from "@/lib/visual-editor-overrides";
import { SeoPanel, SeoScoreButton } from "@/app/(app)/studio/[slug]/seo-panel";

type VisualEditorClientProps = {
  pageId: string;
  pageTitle: string;
  pageSlug: string;
  initialData: Data;
  initialStatus?: "draft" | "published";
  backUrl: string;
  editorStylesheets?: string[];
};

export function VisualEditorClient({
  pageId,
  pageTitle,
  pageSlug,
  initialData,
  initialStatus,
  backUrl,
  editorStylesheets,
}: VisualEditorClientProps) {
  const [liveData, setLiveData] = useState<Data>(initialData);
  const [seoOpen, setSeoOpen] = useState(false);

  const previewUrl = useCallback((slug: string) => {
    return publicPathForSlug(slug);
  }, []);
  const publicPagePath = publicPathForSlug(pageSlug);

  function publicPathForSlug(slug: string) {
    if (!slug || slug === "home") return "/";
    return `/${slug}`;
  }

  const headerActionsStart = (
    <div
      aria-label="Page intelligence tools"
      className="cardoor-editor-quick-actions"
    >
      <SeoScoreButton
        slug={pageSlug || "page"}
        data={liveData}
        isOpen={seoOpen}
        onClick={() => setSeoOpen((open) => !open)}
      />
      <a
        href={publicPagePath}
        title={`View the public page at ${publicPagePath}`}
        style={actionLinkStyle}
      >
        View Page
      </a>
      <a
        href="/admin/import-design"
        title="Import Stitch HTML/CSS, Figma frames, or screenshot references"
        style={actionLinkStyle}
      >
        Import Design
      </a>
      {pageSlug ? (
        <a
          href={`/studio/${pageSlug}/variants`}
          target="_blank"
          rel="noreferrer"
          title="Create variants, view analytics, and pick a winner"
          style={actionLinkStyle}
        >
          A/B Testing
        </a>
      ) : (
        <button
          type="button"
          disabled
          title="Save the page slug before opening A/B testing"
          style={{ ...actionButtonStyle, opacity: 0.55, cursor: "not-allowed" }}
        >
          A/B Testing
        </button>
      )}
    </div>
  );

  return (
    <div className="cardoor-visual-editor">
      <style>{visualEditorChromeCss}</style>
      <PuckEditor
        pageId={pageId}
        initialData={initialData}
        config={puckConfig}
        pageTitle={pageTitle}
        pageSlug={pageSlug}
        apiEndpoint="/api/editor/pages"
        initialStatus={initialStatus}
        backUrl={backUrl}
        previewUrl={previewUrl}
        headerActionsStart={headerActionsStart}
        overrides={visualEditorOverrides}
        onChange={setLiveData}
        onSaveSuccess={setLiveData}
        editorStylesheets={editorStylesheets}
      />
      <SeoPanel
        slug={pageSlug || "page"}
        pageTitle={pageTitle}
        data={liveData}
        open={seoOpen}
        onClose={() => setSeoOpen(false)}
      />
    </div>
  );
}

const actionButtonStyle = {
  alignItems: "center",
  border: "1.5px solid var(--theme-elevation-300, #d1d5db)",
  borderRadius: 999,
  color: "var(--theme-elevation-800, #1f2937)",
  display: "inline-flex",
  fontSize: 12,
  fontWeight: 700,
  gap: 6,
  lineHeight: 1,
  padding: "7px 12px",
  textDecoration: "none",
  whiteSpace: "nowrap",
} satisfies CSSProperties;

const actionLinkStyle = {
  ...actionButtonStyle,
  background: "var(--theme-elevation-0, #fff)",
} satisfies CSSProperties;

const visualEditorChromeCss = `
body:has(.cardoor-visual-editor) .app-header {
  display: none !important;
}

.cardoor-visual-editor {
  --cardoor-editor-bg: #fbfaf7;
  --cardoor-editor-border: #ded7cd;
  --cardoor-editor-ink: #1f2937;
  --cardoor-editor-muted: #667085;
  --cardoor-editor-primary: #006860;
  min-height: 100vh;
  background: var(--cardoor-editor-bg);
}

.cardoor-visual-editor [class*="_PuckLayout-header_"] {
  box-shadow: 0 1px 0 rgba(16, 24, 40, 0.08) !important;
}

.cardoor-visual-editor [class*="_PuckHeader_"] {
  background: var(--cardoor-editor-bg) !important;
  border-bottom: 1px solid var(--cardoor-editor-border) !important;
}

.cardoor-visual-editor [class*="_PuckHeader-inner_"] {
  align-items: center !important;
  display: grid !important;
  gap: 10px !important;
  grid-template-columns: auto minmax(220px, 1fr) auto !important;
  padding: 10px 14px !important;
}

.cardoor-visual-editor [class*="_PuckHeader-title_"] {
  align-items: center !important;
  color: var(--cardoor-editor-ink) !important;
  display: flex !important;
  font-size: 13px !important;
  font-weight: 750 !important;
  gap: 8px !important;
  justify-content: center !important;
  min-width: 220px !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

.cardoor-visual-editor [class*="_PuckHeader-title_"] > * {
  min-width: 0 !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

.cardoor-visual-editor [class*="_PuckHeader-title_"] [class*="_PuckHeader-path_"],
.cardoor-visual-editor [class*="_PuckHeader-title_"] small {
  align-items: center !important;
  background: #ffffff !important;
  border: 1px solid var(--cardoor-editor-border) !important;
  border-radius: 999px !important;
  color: var(--cardoor-editor-muted) !important;
  display: inline-flex !important;
  font-size: 11px !important;
  font-weight: 650 !important;
  line-height: 1 !important;
  max-width: 220px !important;
  padding: 5px 9px !important;
}

.cardoor-visual-editor [class*="_PuckHeader-tools_"] {
  gap: 8px !important;
  min-width: 0 !important;
}

.cardoor-visual-editor [class*="_MenuBar_"] {
  min-width: 0 !important;
}

.cardoor-visual-editor [class*="_MenuBar-inner_"] {
  align-items: center !important;
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 4px !important;
  justify-content: flex-end !important;
  min-width: 0 !important;
}

.cardoor-visual-editor [class*="_MenuBar-inner_"] span[style*="monospace"] {
  display: none !important;
}

.cardoor-visual-editor [class*="_MenuBar-inner_"] button,
.cardoor-visual-editor [class*="_MenuBar-inner_"] a {
  border-radius: 999px !important;
  box-shadow: none !important;
  min-height: 28px !important;
}

.cardoor-visual-editor [class*="_MenuBar-inner_"] button {
  background: #ffffff !important;
  border: 1px solid #d7d2ca !important;
  color: var(--cardoor-editor-ink) !important;
  padding: 4px 8px !important;
}

.cardoor-visual-editor [class*="_MenuBar-inner_"] button:hover,
.cardoor-visual-editor [class*="_MenuBar-inner_"] a:hover {
  border-color: rgba(0, 104, 96, 0.42) !important;
}

.cardoor-visual-editor [class*="_MenuBar-inner_"] button:disabled {
  background: #f4f1ed !important;
  color: #9a948b !important;
}

.cardoor-visual-editor [class*="_MenuBar-inner_"] button:has(svg.lucide-external-link) {
  display: none !important;
}

.cardoor-editor-quick-actions {
  align-items: center;
  background: #f1ece5;
  border: 1px solid var(--cardoor-editor-border);
  border-radius: 999px;
  display: inline-flex;
  gap: 3px;
  padding: 2px;
}

.cardoor-editor-quick-actions .seo-score-btn,
.cardoor-editor-quick-actions a,
.cardoor-editor-quick-actions button {
  background: #ffffff !important;
  min-height: 26px !important;
  padding: 4px 8px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] {
  --cardoor-inspector-bg: #f6f1ea;
  --cardoor-inspector-card: #fffdf9;
  --cardoor-inspector-soft: #fbf7f1;
  --cardoor-inspector-line: #e3ddd5;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0) 180px),
    var(--cardoor-inspector-bg) !important;
  border-inline-start: 1px solid var(--cardoor-inspector-line) !important;
  box-sizing: border-box !important;
  box-shadow: inset 1px 0 0 rgba(255, 255, 255, 0.58) !important;
  color: var(--cardoor-editor-ink) !important;
  flex: 0 0 clamp(304px, 22vw, 380px) !important;
  inline-size: clamp(304px, 22vw, 380px) !important;
  max-inline-size: min(380px, 34vw) !important;
  max-width: 380px !important;
  min-inline-size: 304px !important;
  min-width: 304px !important;
  width: clamp(304px, 22vw, 380px) !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] > * {
  box-sizing: border-box !important;
  max-inline-size: 100% !important;
  min-inline-size: 0 !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_SidebarSection-title_"] {
  background: rgba(251, 250, 247, 0.95) !important;
  border-color: var(--cardoor-inspector-line) !important;
  box-shadow: 0 10px 20px -20px rgba(15, 23, 42, 0.44) !important;
  color: var(--cardoor-editor-ink) !important;
  min-height: 52px !important;
  padding: 14px 16px 12px !important;
  position: sticky !important;
  top: 0 !important;
  z-index: 4 !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_SidebarSection-breadcrumbs_"] {
  color: #756d64 !important;
  font-size: 11px !important;
  font-weight: 750 !important;
  letter-spacing: 0.02em !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_PuckFields_"] {
  background: transparent !important;
  display: grid !important;
  gap: 0 !important;
  padding: 6px 14px 24px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_PuckFields--wrapFields_"] [class*="_PuckFields-field_"] {
  background: transparent !important;
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  color: var(--cardoor-editor-ink) !important;
  margin: 0 !important;
  overflow: visible !important;
  padding: 7px 0 10px !important;
  position: relative !important;
  transition: opacity 120ms ease !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_PuckFields--wrapFields_"] [class*="_PuckFields-field_"]::before {
  content: none !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_PuckFields--wrapFields_"] [class*="_PuckFields-field_"][data-cardoor-inspector-group-start="true"] {
  border-top: 1px solid var(--cardoor-inspector-line) !important;
  margin-top: 12px !important;
  padding-top: 34px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_PuckFields--wrapFields_"] [class*="_PuckFields-field_"][data-cardoor-inspector-group-start="true"]::after {
  color: #746b61 !important;
  content: attr(data-cardoor-inspector-group-label) !important;
  font-size: 10px !important;
  font-weight: 900 !important;
  inset: 13px auto auto 0 !important;
  letter-spacing: 0.08em !important;
  line-height: 1 !important;
  position: absolute !important;
  text-transform: uppercase !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_PuckFields--wrapFields_"] [class*="_PuckFields-field_"]:focus-within {
  opacity: 1 !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_PuckFields--wrapFields_"] [class*="_PuckFields-field_"] + [class*="_PuckFields-field_"] {
  border-top: 0 !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] .cardoor-field-label,
.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input_"] {
  display: grid !important;
  gap: 8px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] .cardoor-field-label-heading {
  align-items: center !important;
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 6px !important;
  min-width: 0 !important;
  padding-bottom: 2px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] .cardoor-field-label-group {
  display: none !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] .cardoor-field-label-text,
.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input-label_"] {
  align-items: center !important;
  color: #756d64 !important;
  display: inline-flex !important;
  font-size: 11px !important;
  font-weight: 750 !important;
  gap: 5px !important;
  letter-spacing: 0.01em !important;
  min-width: 0 !important;
  padding-bottom: 0 !important;
  text-transform: none !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] .cardoor-field-label-readonly {
  color: #9a948b !important;
  font-size: 10px !important;
  font-weight: 750 !important;
  margin-inline-start: auto !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input-input_"] {
  background: #fffdf9 !important;
  border-color: var(--cardoor-inspector-line) !important;
  border-radius: 9px !important;
  color: var(--cardoor-editor-ink) !important;
  font-size: 13px !important;
  line-height: 1.35 !important;
  min-height: 36px !important;
  padding: 8px 10px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input-input_"]:focus {
  border-color: rgba(0, 104, 96, 0.48) !important;
  outline: 2px solid rgba(0, 104, 96, 0.16) !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input-radioGroupItems_"] {
  background: #f2ece4 !important;
  border-color: var(--cardoor-inspector-line) !important;
  border-radius: 999px !important;
  padding: 2px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input-radio_"] {
  border-inline-end: 0 !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input-radioInner_"] {
  border-radius: 999px !important;
  color: #756d64 !important;
  font-size: 11px !important;
  font-weight: 750 !important;
  padding: 7px 10px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input-radio_"]:has(input:checked) [class*="_Input-radioInner_"] {
  background: #ffffff !important;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1) !important;
  color: var(--cardoor-editor-primary) !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_ObjectField_"] {
  background: transparent !important;
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  overflow: visible !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_ObjectField-fieldset_"] {
  display: grid !important;
  gap: 8px !important;
  padding: 0 !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_ObjectField-fieldset_"] > *,
.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_ArrayFieldItem-fieldset_"] > * {
  background: transparent !important;
  border: 0 !important;
  border-radius: 0 !important;
  padding: 4px 0 !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_ArrayField_"] {
  background: var(--cardoor-inspector-soft) !important;
  border: 1px solid var(--cardoor-inspector-line) !important;
  border-radius: 14px !important;
  overflow: hidden !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_ArrayField-inner_"] {
  display: grid !important;
  gap: 8px !important;
  padding: 10px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_ArrayFieldItem_"] {
  border: 1px solid rgba(222, 215, 205, 0.9) !important;
  border-radius: 12px !important;
  overflow: hidden !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_ArrayFieldItem-summary_"] {
  background: #ffffff !important;
  color: var(--cardoor-editor-ink) !important;
  min-height: 40px !important;
  padding: 9px 10px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_ArrayFieldItem-fieldset_"] {
  background: #f9f5ef !important;
  display: grid !important;
  gap: 10px !important;
  padding: 10px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_ArrayField-addButton_"] {
  background: #ffffff !important;
  border: 1px dashed rgba(0, 104, 96, 0.32) !important;
  border-radius: 12px !important;
  color: var(--cardoor-editor-primary) !important;
  font-weight: 800 !important;
  min-height: 38px !important;
}

.cardoor-visual-editor .cardoor-slider-field {
  background: transparent;
  border: 0;
  border-radius: 0;
  display: grid;
  gap: 7px;
  padding: 0;
}

.cardoor-visual-editor .cardoor-slider-field-head {
  align-items: center;
  display: flex;
  gap: 8px;
  justify-content: space-between;
  min-width: 0;
}

.cardoor-visual-editor .cardoor-slider-field-label {
  color: #6b635a;
  font-size: 10px;
  font-weight: 850;
  letter-spacing: 0.06em;
  line-height: 1.1;
  overflow: hidden;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.cardoor-visual-editor .cardoor-slider-field-value {
  background: #fffdf9;
  border: 1px solid #e7ded2;
  border-radius: 999px;
  color: #495057;
  flex: 0 0 auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  min-width: 54px;
  padding: 5px 7px;
  text-align: center;
}

.cardoor-visual-editor .cardoor-slider-field-control {
  align-items: center;
  display: flex;
  gap: 10px;
  min-height: 28px;
}

.cardoor-visual-editor .cardoor-slider-field input[type="range"] {
  accent-color: var(--cardoor-editor-primary);
  flex: 1;
  min-width: 0;
}

.cardoor-visual-editor .cardoor-slider-field-help {
  color: #7f766c;
  font-size: 11px;
  line-height: 1.35;
  margin: -2px 0 0;
}

.cardoor-visual-editor .cardoor-slider-field:focus-within {
  background: transparent;
  border-color: transparent;
  box-shadow: none;
}

.cardoor-visual-editor .cardoor-color-field {
  display: grid;
  gap: 8px;
}

.cardoor-visual-editor .cardoor-color-field-summary {
  align-items: center;
  display: flex;
  gap: 8px;
  justify-content: space-between;
  min-height: 40px;
}

.cardoor-visual-editor .cardoor-color-field-toggle {
  align-items: center;
  background: #fbf8f2;
  border: 1px solid #ece4d9;
  border-radius: 12px;
  color: #5e554c;
  cursor: pointer;
  display: grid;
  flex: 1 1 auto;
  gap: 8px;
  grid-template-columns: 18px minmax(0, 1fr) auto;
  min-height: 40px;
  min-width: 0;
  padding: 7px 8px;
  text-align: left;
  transition-property: background-color, border-color, color, transform, box-shadow;
  transition-duration: 140ms;
  transition-timing-function: cubic-bezier(0.2, 0, 0, 1);
}

.cardoor-visual-editor .cardoor-color-field-toggle:hover {
  background: #fff;
  border-color: #d7cec2;
  color: #172120;
}

.cardoor-visual-editor .cardoor-color-field-toggle:focus-visible {
  outline: 2px solid rgba(0, 104, 96, 0.32);
  outline-offset: 2px;
}

.cardoor-visual-editor .cardoor-color-field-toggle:active,
.cardoor-visual-editor .cardoor-color-field-reset:active {
  transform: scale(0.96);
}

.cardoor-visual-editor .cardoor-color-field[data-open="true"] .cardoor-color-field-toggle {
  background: #fff;
  border-color: rgba(0, 104, 96, 0.32);
  box-shadow: 0 10px 22px -20px rgba(0, 58, 52, 0.65);
}

.cardoor-visual-editor .cardoor-color-field-swatch {
  background: var(--cardoor-color-preview);
  border: 1px solid rgba(23, 33, 32, 0.14);
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.4);
  height: 18px;
  width: 18px;
}

.cardoor-visual-editor .cardoor-color-field[data-empty="true"] .cardoor-color-field-swatch {
  background:
    linear-gradient(135deg, transparent 46%, #c8beb1 47%, #c8beb1 53%, transparent 54%),
    #fff;
}

.cardoor-visual-editor .cardoor-color-field-value {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cardoor-visual-editor .cardoor-color-field-meta {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.cardoor-visual-editor .cardoor-color-field-label {
  color: #7a7167;
  font-size: 10px;
  font-weight: 850;
  letter-spacing: 0.06em;
  line-height: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.cardoor-visual-editor .cardoor-color-field-action {
  background: rgba(0, 104, 96, 0.08);
  border: 1px solid rgba(0, 104, 96, 0.14);
  border-radius: 999px;
  color: var(--cardoor-editor-primary);
  font-size: 10px;
  font-weight: 850;
  line-height: 1;
  padding: 5px 7px;
  text-transform: uppercase;
}

.cardoor-visual-editor .cardoor-color-field-reset {
  background: #f8f5ef;
  border: 1px solid #ded7cd;
  border-radius: 999px;
  color: #665e54;
  cursor: pointer;
  flex: 0 0 auto;
  font-size: 11px;
  font-weight: 750;
  min-height: 40px;
  padding: 7px 9px;
  transition-property: background-color, border-color, color, transform;
  transition-duration: 140ms;
  transition-timing-function: cubic-bezier(0.2, 0, 0, 1);
}

.cardoor-visual-editor .cardoor-color-field-reset:hover {
  background: #fff;
  border-color: #cfc4b6;
  color: #172120;
}

.cardoor-visual-editor .cardoor-color-field-panel {
  background: #fffdf9;
  border: 1px solid #ece4d9;
  border-radius: 14px;
  box-shadow: 0 16px 28px -28px rgba(15, 23, 42, 0.46);
  display: grid;
  gap: 10px;
  padding: 10px;
}

.cardoor-visual-editor .cardoor-color-field-panel .puck-field {
  display: grid !important;
  gap: 8px !important;
  margin: 0 !important;
}

.cardoor-visual-editor .cardoor-color-field-panel .puck-field > div:first-of-type {
  align-items: center;
  display: grid !important;
  gap: 8px !important;
  grid-template-columns: 34px minmax(82px, 108px) minmax(64px, 1fr) 28px;
}

.cardoor-visual-editor .cardoor-color-field-panel .puck-field input[type="color"] {
  border-radius: 9px !important;
  height: 34px !important;
  width: 34px !important;
}

.cardoor-visual-editor .cardoor-color-field[data-empty="true"] .cardoor-color-field-panel .puck-field input[type="color"] {
  filter: saturate(0) !important;
  opacity: 0.22 !important;
}

.cardoor-visual-editor .cardoor-color-field[data-empty="true"] .cardoor-color-field-panel .puck-field input[type="text"]::placeholder {
  color: transparent !important;
}

.cardoor-visual-editor .cardoor-color-field-panel .puck-field input[type="text"] {
  max-width: 108px !important;
}

.cardoor-visual-editor .cardoor-color-field-panel .puck-field input[type="text"],
.cardoor-visual-editor .cardoor-color-field-panel .puck-field input[type="number"],
.cardoor-visual-editor .cardoor-color-field-raw input {
  background: #fff !important;
  border: 1px solid #ded7cd !important;
  border-radius: 9px !important;
  color: #172120 !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
  font-size: 12px !important;
  min-width: 0;
  min-height: 32px !important;
  padding: 6px 9px !important;
}

.cardoor-visual-editor .cardoor-color-field-panel .puck-field input[type="range"] {
  accent-color: var(--cardoor-editor-primary);
  min-width: 64px !important;
}

.cardoor-visual-editor .cardoor-color-field-raw {
  border-top: 1px solid #ece6dd;
  display: grid;
  gap: 6px;
  padding-top: 9px;
}

.cardoor-visual-editor .cardoor-color-field-raw label {
  color: #6b635a;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.cardoor-visual-editor .cardoor-color-field-raw-row {
  align-items: center;
  display: flex;
  gap: 7px;
}

.cardoor-visual-editor .cardoor-color-field-raw-row input {
  flex: 1;
  width: 100%;
}

.cardoor-visual-editor .cardoor-color-field-raw p {
  color: #756d64;
  font-size: 11px;
  line-height: 1.4;
  margin: 0;
}

.cardoor-visual-editor .cardoor-color-field-panel-actions {
  display: flex;
  justify-content: flex-end;
}

.cardoor-visual-editor .cardoor-color-field-done {
  background: var(--cardoor-editor-primary);
  border: 1px solid rgba(0, 104, 96, 0.18);
  border-radius: 999px;
  color: #ffffff;
  cursor: pointer;
  font-size: 11px;
  font-weight: 850;
  min-height: 30px;
  padding: 6px 12px;
  transition-property: background-color, transform, box-shadow;
  transition-duration: 140ms;
  transition-timing-function: cubic-bezier(0.2, 0, 0, 1);
}

.cardoor-visual-editor .cardoor-color-field-done:hover {
  background: #00504a;
  box-shadow: 0 10px 18px -16px rgba(0, 58, 52, 0.72);
}

.cardoor-visual-editor .cardoor-color-field-done:active {
  transform: scale(0.96);
}

.cardoor-visual-editor [class*="_PuckFields-field_"]:has(.cardoor-color-field) {
  overflow: visible !important;
  padding-block: 3px 6px !important;
  position: relative;
}

.cardoor-visual-editor [class*="_PuckFields-field_"]:has(.cardoor-color-field[data-open="true"]) {
  z-index: 25;
}

.cardoor-visual-editor .cardoor-color-field {
  gap: 4px;
  position: relative;
}

.cardoor-visual-editor .cardoor-color-field-summary {
  align-items: center;
  display: grid;
  gap: 8px;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  justify-content: initial;
  min-height: 40px;
}

.cardoor-visual-editor .cardoor-color-field-swatch-button {
  align-items: center;
  appearance: none;
  background: transparent;
  border: 0;
  border-radius: 999px;
  color: inherit;
  cursor: pointer;
  display: grid;
  height: 36px;
  justify-content: center;
  padding: 0;
  position: relative;
  transition-property: box-shadow, transform;
  transition-duration: 140ms;
  transition-timing-function: cubic-bezier(0.2, 0, 0, 1);
  width: 36px;
}

.cardoor-visual-editor .cardoor-color-field-swatch-button::before {
  border-radius: inherit;
  content: "";
  inset: -2px;
  position: absolute;
}

.cardoor-visual-editor .cardoor-color-field-swatch-button:hover {
  box-shadow: 0 10px 18px -16px rgba(15, 23, 42, 0.55);
}

.cardoor-visual-editor .cardoor-color-field-swatch-button:focus-visible {
  outline: 2px solid rgba(0, 104, 96, 0.32);
  outline-offset: 2px;
}

.cardoor-visual-editor .cardoor-color-field-swatch-button:active,
.cardoor-visual-editor .cardoor-color-field-reset:active {
  transform: scale(0.96);
}

.cardoor-visual-editor .cardoor-color-field[data-open="true"] .cardoor-color-field-swatch-button {
  box-shadow: 0 0 0 4px rgba(0, 104, 96, 0.1), 0 12px 24px -18px rgba(0, 58, 52, 0.7);
}

.cardoor-visual-editor .cardoor-color-field-swatch {
  background: var(--cardoor-color-preview);
  border: 1px solid rgba(23, 33, 32, 0.2);
  border-radius: 999px;
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.5),
    0 1px 3px rgba(15, 23, 42, 0.12);
  height: 22px;
  width: 22px;
}

.cardoor-visual-editor .cardoor-color-field[data-empty="true"] .cardoor-color-field-swatch {
  background: var(--cardoor-color-preview);
  border-style: dashed;
}

.cardoor-visual-editor .cardoor-color-field-meta {
  align-items: center;
  display: flex;
  gap: 7px;
  min-width: 0;
}

.cardoor-visual-editor .cardoor-color-field-label {
  color: #62594f;
  font-size: 11px;
  font-weight: 780;
  letter-spacing: 0.01em;
  line-height: 1.1;
  overflow: hidden;
  text-overflow: ellipsis;
  text-transform: none;
  white-space: nowrap;
}

.cardoor-visual-editor .cardoor-color-field-value {
  background: #fffdf9;
  border: 1px solid #e7ded2;
  border-radius: 999px;
  color: #756d64;
  font-family: inherit;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  font-weight: 760;
  line-height: 1;
  max-width: 126px;
  overflow: hidden;
  padding: 4px 7px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cardoor-visual-editor .cardoor-color-field:not([data-empty="true"]) .cardoor-color-field-value {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-weight: 700;
}

.cardoor-visual-editor .cardoor-color-field-reset {
  background: #f8f5ef;
  border-color: #e4dbcf;
  font-size: 10px;
  min-height: 30px;
  padding: 5px 8px;
}

.cardoor-visual-editor .cardoor-color-field-panel {
  background: #fffdf9;
  border: 1px solid #e7ded2;
  border-radius: 16px;
  box-shadow:
    0 24px 42px -30px rgba(15, 23, 42, 0.48),
    0 10px 18px -16px rgba(0, 58, 52, 0.28);
  display: grid;
  gap: 10px;
  left: 0;
  padding: 10px;
  position: absolute;
  top: calc(100% + 6px);
  width: min(100%, 320px);
  z-index: 30;
}

.cardoor-visual-editor [class*="_ComponentList-content_"] {
  overflow: visible !important;
  padding: 6px 10px 14px !important;
}

.cardoor-visual-editor [class*="_ComponentList-content_"] > [class*="_Drawer_"] {
  align-content: flex-start !important;
  align-items: start !important;
  display: grid !important;
  gap: 8px !important;
  grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
  overflow: visible !important;
}

.cardoor-visual-editor [class*="_ComponentList-content_"] > [class*="_Drawer_"] > * {
  margin: 0 !important;
  min-width: 0 !important;
  width: 100% !important;
}

.cardoor-visual-editor [class*="_ComponentList-content_"] [class*="_Drawer-draggable_"],
.cardoor-visual-editor [class*="_ComponentList-content_"] [class*="_DrawerItem_"],
.cardoor-visual-editor [class*="_ComponentList-content_"] [class*="_DrawerItem-draggable_"] {
  min-width: 0 !important;
  width: 100% !important;
}

.cardoor-visual-editor [class*="_ComponentList-title_"] {
  color: var(--cardoor-editor-muted) !important;
  font-size: 10px !important;
  font-weight: 800 !important;
  letter-spacing: 0.09em !important;
  padding: 10px 10px 8px !important;
  text-transform: uppercase !important;
}

.cardoor-visual-editor [class*="_DrawerItem_"] [class*="_DrawerItem-draggable_"] {
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  padding: 0 !important;
}

.cardoor-visual-editor .puck-drawer-card {
  align-items: center;
  background: #ffffff;
  border: 1px solid #e3ddd5;
  border-radius: 13px;
  box-sizing: border-box;
  color: var(--cardoor-editor-primary);
  cursor: grab;
  display: grid;
  height: 48px;
  justify-items: center;
  min-width: 0;
  outline: none;
  padding: 0;
  place-items: center;
  position: relative;
  transition: background 120ms ease, border-color 120ms ease, box-shadow 120ms ease, transform 120ms ease;
  user-select: none;
  width: 100%;
}

.cardoor-visual-editor .puck-drawer-card:hover,
.cardoor-visual-editor .puck-drawer-card:focus-visible {
  background: rgba(0, 104, 96, 0.045);
  border-color: rgba(0, 104, 96, 0.48);
  box-shadow: 0 8px 18px -14px rgba(0, 58, 52, 0.52);
  transform: translateY(-1px);
}

.cardoor-visual-editor .puck-drawer-card:focus-visible {
  outline: 2px solid rgba(0, 104, 96, 0.36);
  outline-offset: 2px;
}

.cardoor-visual-editor .puck-drawer-card:active {
  cursor: grabbing;
  transform: translateY(0);
}

.cardoor-visual-editor .puck-drawer-card-icon {
  align-items: center;
  background: #f4f1ed;
  border-radius: 10px;
  color: currentColor;
  display: inline-flex;
  height: 31px;
  justify-content: center;
  width: 31px;
}

.cardoor-visual-editor .puck-drawer-card-icon,
.cardoor-visual-editor .puck-drawer-card-icon *,
.cardoor-visual-editor .puck-drawer-card-label {
  pointer-events: none;
}

.cardoor-visual-editor .puck-drawer-card:hover .puck-drawer-card-icon,
.cardoor-visual-editor .puck-drawer-card:focus-visible .puck-drawer-card-icon {
  background: rgba(0, 104, 96, 0.11);
}

.cardoor-sr-only {
  border: 0;
  clip: rect(0 0 0 0);
  height: 1px;
  margin: -1px;
  overflow: hidden;
  padding: 0;
  position: absolute;
  white-space: nowrap;
  width: 1px;
}

.cardoor-drawer-tooltip {
  background: #172120;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 999px;
  box-shadow: 0 12px 28px -18px rgba(15, 23, 42, 0.8);
  color: #ffffff;
  font-size: 12px;
  font-weight: 750;
  left: 0;
  letter-spacing: -0.01em;
  line-height: 1;
  max-width: 220px;
  overflow: hidden;
  padding: 8px 10px;
  pointer-events: none;
  position: fixed;
  text-overflow: ellipsis;
  top: 0;
  transform: translateY(-50%);
  white-space: nowrap;
  z-index: 100000;
}

@media (max-width: 1380px) {
  .cardoor-visual-editor [class*="_ComponentList-content_"] > [class*="_Drawer_"] {
    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  }

  .cardoor-visual-editor [class*="_PuckHeader-inner_"] {
    grid-template-columns: auto minmax(170px, 0.72fr) minmax(360px, 1fr) !important;
  }

  .cardoor-visual-editor [class*="_PuckHeader-title_"] {
    min-width: 170px !important;
  }
}

@media (min-width: 1500px) {
  .cardoor-visual-editor [class*="_MenuBar-inner_"] {
    flex-wrap: nowrap !important;
  }
}
`;
