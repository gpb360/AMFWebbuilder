"use client";

import { useMemo, useState } from "react";
import { usePuck } from "@measured/puck";

/**
 * Smart link picker. Replaces a plain text input for any `href` field so
 * marketers can point at a section on the current page without typing
 * `#some-id` by hand, OR paste an external URL, OR leave the link empty.
 *
 * Discovery: walks the current page's Puck data tree via usePuck() looking
 * for any block with a non-empty `sectionId` prop. The author picks one
 * from a dropdown; we store the value as `#<sectionId>`.
 *
 * The picker auto-detects the mode from the current value:
 *   ""              → mode "none"
 *   "#something"    → mode "section"  (dropdown selected to "something")
 *   "https://..."   → mode "external" (text input shown)
 *   anything else   → mode "external" (still editable as free text)
 */
export function LinkField({
  value,
  onChange,
}: {
  value: string | undefined;
  onChange: (v: string) => void;
}) {
  const { appState } = usePuck();

  const sections = useMemo(() => collectSectionIds(appState.data), [
    appState.data,
  ]);

  const current = typeof value === "string" ? value : "";
  const initialMode: "none" | "section" | "external" = current
    ? current.startsWith("#")
      ? "section"
      : "external"
    : "none";
  const [mode, setMode] = useState<"none" | "section" | "external">(initialMode);

  // Keep internal mode in sync if the value changes externally (e.g. undo).
  // useState init only runs once, so react to prop changes here:
  const liveMode = current
    ? current.startsWith("#")
      ? "section"
      : "external"
    : "none";
  const effectiveMode = mode === liveMode ? mode : liveMode;

  const setModeAndValue = (next: "none" | "section" | "external") => {
    setMode(next);
    if (next === "none") onChange("");
    else if (next === "section")
      onChange(sections.length > 0 ? `#${sections[0].id}` : "");
    else onChange(current.startsWith("#") ? "" : current);
  };

  return (
    <div className="_Input_tf19y_1" style={{ display: "grid", gap: 6 }}>
      <div
        role="radiogroup"
        style={{
          display: "flex",
          gap: 4,
          padding: 2,
          background: "var(--puck-color-grey-11, #ececec)",
          borderRadius: 6,
          fontSize: 12,
        }}
      >
        {(["none", "section", "external"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={effectiveMode === m}
            onClick={() => setModeAndValue(m)}
            style={{
              flex: 1,
              padding: "4px 6px",
              fontSize: 11,
              fontWeight: 600,
              textTransform: "capitalize",
              border: "none",
              borderRadius: 4,
              background:
                effectiveMode === m ? "var(--puck-color-white, #fff)" : "transparent",
              color:
                effectiveMode === m
                  ? "var(--puck-color-grey-02, #000)"
                  : "var(--puck-color-grey-05, #666)",
              boxShadow:
                effectiveMode === m ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
              cursor: "pointer",
            }}
          >
            {m === "external" ? "URL" : m}
          </button>
        ))}
      </div>

      {effectiveMode === "section" &&
        (sections.length === 0 ? (
          <div
            style={{
              fontSize: 11,
              color: "var(--puck-color-grey-05, #666)",
              padding: "6px 0",
              lineHeight: 1.5,
            }}
          >
            No sections have a Section ID yet. Click any Hero / Section /
            Testimonials / FAQ block on the page, scroll its properties, and
            set a <strong>Section ID</strong> first.
          </div>
        ) : (
          <select
            value={current.startsWith("#") ? current.slice(1) : ""}
            onChange={(e) => onChange(`#${e.target.value}`)}
            style={{
              width: "100%",
              padding: "8px 10px",
              border: "1px solid var(--puck-color-grey-08, #ccc)",
              borderRadius: 6,
              fontSize: 13,
              background: "var(--puck-color-white, #fff)",
            }}
          >
            <option value="" disabled>
              Pick a section…
            </option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.id} — {s.label}
              </option>
            ))}
          </select>
        ))}

      {effectiveMode === "external" && (
        <input
          type="url"
          value={current}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://..."
          style={{
            width: "100%",
            padding: "8px 10px",
            border: "1px solid var(--puck-color-grey-08, #ccc)",
            borderRadius: 6,
            fontSize: 13,
            fontFamily: "ui-monospace, monospace",
          }}
        />
      )}

      {effectiveMode === "none" && (
        <div
          style={{
            fontSize: 11,
            color: "var(--puck-color-grey-05, #666)",
            padding: "4px 2px",
          }}
        >
          Link is empty — the button will render as a plain non-clickable label.
        </div>
      )}
    </div>
  );
}

type SectionRef = { id: string; label: string };

function pickLabel(b: { type?: string; props?: Record<string, unknown> }): string {
  const props = b.props ?? {};
  const str = (k: string) =>
    typeof props[k] === "string" ? (props[k] as string).trim() : "";
  return (
    str("title") ||
    str("text") ||
    str("kicker") ||
    str("eyebrow") ||
    b.type ||
    "Section"
  );
}

function collectSectionIds(data: unknown): SectionRef[] {
  const out: SectionRef[] = [];
  const seen = new Set<string>();
  const visit = (block: unknown) => {
    if (!block || typeof block !== "object") return;
    const b = block as {
      type?: string;
      props?: Record<string, unknown>;
    };
    const id =
      typeof b.props?.sectionId === "string" ? b.props.sectionId.trim() : "";
    if (id && !seen.has(id)) {
      seen.add(id);
      out.push({ id, label: `${b.type}: ${pickLabel(b).slice(0, 40)}` });
    }
    for (const key of ["content", "col1", "col2", "col3", "col4", "items"]) {
      const slot = b.props?.[key];
      if (Array.isArray(slot)) for (const c of slot) visit(c);
    }
  };
  const content = (data as { content?: unknown[] })?.content;
  if (Array.isArray(content)) for (const b of content) visit(b);
  return out;
}
