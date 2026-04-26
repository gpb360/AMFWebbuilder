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
    if (!slug || slug === "home") return "/";
    return `/${slug}`;
  }, []);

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
  background: #f8f5ef !important;
  border-inline-start: 1px solid #ded7cd !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_SidebarSection-title_"] {
  background: #fbfaf7 !important;
  border-color: #ded7cd !important;
  color: var(--cardoor-editor-ink) !important;
  padding: 12px 14px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_SidebarSection-breadcrumbs_"] {
  color: #756d64 !important;
  font-size: 12px !important;
  font-weight: 750 !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_PuckFields_"] {
  background: #f8f5ef !important;
  padding: 4px 8px 14px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_PuckFields--wrapFields_"] [class*="_PuckFields-field_"] {
  background: #ffffff !important;
  border: 1px solid #e3ddd5 !important;
  border-radius: 14px !important;
  box-shadow: 0 10px 24px -22px rgba(15, 23, 42, 0.42) !important;
  color: var(--cardoor-editor-ink) !important;
  margin: 8px 0 0 !important;
  padding: 12px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_PuckFields--wrapFields_"] [class*="_PuckFields-field_"] + [class*="_PuckFields-field_"] {
  border-top: 1px solid #e3ddd5 !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input-label_"] {
  color: #6b635a !important;
  font-size: 10px !important;
  font-weight: 850 !important;
  letter-spacing: 0.08em !important;
  padding-bottom: 7px !important;
  text-transform: uppercase !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input-input_"] {
  background: #fff !important;
  border-color: #ded7cd !important;
  border-radius: 10px !important;
  color: var(--cardoor-editor-ink) !important;
  font-size: 13px !important;
  padding: 9px 11px !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input-input_"]:focus {
  border-color: rgba(0, 104, 96, 0.48) !important;
  outline: 2px solid rgba(0, 104, 96, 0.16) !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_Input-radioGroupItems_"] {
  background: #f8f5ef !important;
  border-color: #ded7cd !important;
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
  background: #fbfaf7 !important;
  border: 1px solid #e3ddd5 !important;
  border-radius: 14px !important;
  overflow: hidden !important;
}

.cardoor-visual-editor [class*="_Sidebar--right_"] [class*="_ObjectField-fieldset_"] {
  display: grid !important;
  gap: 12px !important;
  padding: 12px !important;
}

.cardoor-visual-editor .cardoor-color-field {
  display: grid;
  gap: 10px;
}

.cardoor-visual-editor .cardoor-color-field .puck-field {
  display: grid !important;
  gap: 9px !important;
  margin: 0 !important;
}

.cardoor-visual-editor .cardoor-color-field .puck-field > div:first-of-type {
  align-items: center;
  display: grid !important;
  gap: 8px !important;
  grid-template-columns: 34px minmax(0, 1fr) 34px 28px;
}

.cardoor-visual-editor .cardoor-color-field .puck-field input[type="color"] {
  border-radius: 9px !important;
  height: 34px !important;
  width: 34px !important;
}

.cardoor-visual-editor .cardoor-color-field[data-empty="true"] .puck-field input[type="color"] {
  filter: saturate(0) !important;
  opacity: 0.22 !important;
}

.cardoor-visual-editor .cardoor-color-field[data-empty="true"] .puck-field input[type="text"]::placeholder {
  color: transparent !important;
}

.cardoor-visual-editor .cardoor-color-field .puck-field input[type="text"],
.cardoor-visual-editor .cardoor-color-field-raw input {
  background: #fff !important;
  border: 1px solid #ded7cd !important;
  border-radius: 9px !important;
  color: #172120 !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
  font-size: 12px !important;
  min-width: 0;
  padding: 8px 10px !important;
}

.cardoor-visual-editor .cardoor-color-field .puck-field input[type="range"] {
  accent-color: var(--cardoor-editor-primary);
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
}

.cardoor-visual-editor .cardoor-color-field-raw-row button {
  background: #f8f5ef;
  border: 1px solid #ded7cd;
  border-radius: 999px;
  color: #665e54;
  cursor: pointer;
  font-size: 11px;
  font-weight: 750;
  padding: 7px 9px;
}

.cardoor-visual-editor .cardoor-color-field-raw p {
  color: #756d64;
  font-size: 11px;
  line-height: 1.4;
  margin: 0;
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
