"use client";

import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import {
  ColorPickerField,
  type ColorValue,
} from "@delmaredigital/payload-puck/fields";

// Brand palette — keep in sync with tokens in globals.css.
const BRAND_SWATCHES: { name: string; value: string }[] = [
  { name: "Primary (teal)", value: "#006860" },
  { name: "Primary hover", value: "#00504a" },
  { name: "Secondary (pink)", value: "#b80049" },
  { name: "On-surface (ink)", value: "#0f1419" },
  { name: "On-surface variant", value: "#495057" },
  { name: "Surface", value: "#f8f9fa" },
  { name: "Surface low", value: "#f1f3f5" },
  { name: "White", value: "#ffffff" },
];

export function ColorField({
  contextLabel = "Color",
  scope,
  value,
  onChange,
}: {
  contextLabel?: string;
  scope?: string;
  value?: string;
  onChange: (v: string) => void;
}) {
  const panelId = useId();
  const rawId = useId();
  const fieldRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const raw = value ?? "";
  const defaultPreview = getDefaultColorPreview(contextLabel);
  const parsedValue = parseCssColor(raw);
  const defaultPickerValue = parseCssColor(defaultPreview.value);
  const pickerValue = parsedValue ?? (raw ? null : defaultPickerValue);
  const pickerKey = parsedValue
    ? `${parsedValue.hex}:${parsedValue.opacity ?? 100}`
    : raw
      ? "custom"
      : `default:${defaultPreview.value}`;
  const isCustomCssValue = Boolean(raw && !parsedValue);
  const previewColor = parsedValue?.hex ?? (raw || defaultPreview.value);
  const valueLabel = raw || `Default ${defaultPreview.label}`;
  const valueTitle = raw
    ? `${contextLabel}: ${raw}`
    : `Default ${contextLabel}: ${defaultPreview.label}`;

  function onPickerChange(next: ColorValue | null) {
    onChange(colorValueToCss(next));
  }

  useEffect(() => {
    if (!isOpen) return;

    function onDocumentPointerDown(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Node && fieldRef.current?.contains(target)) {
        return;
      }

      setIsOpen(false);
    }

    function onDocumentKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", onDocumentPointerDown, true);
    document.addEventListener("keydown", onDocumentKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onDocumentPointerDown, true);
      document.removeEventListener("keydown", onDocumentKeyDown);
    };
  }, [isOpen]);

  return (
    <div
      ref={fieldRef}
      className="cardoor-color-field"
      data-cardoor-field-scope={scope || undefined}
      data-cardoor-field-kind="color"
      data-custom={isCustomCssValue ? "true" : undefined}
      data-empty={raw ? undefined : "true"}
      data-open={isOpen ? "true" : undefined}
    >
      <div className="cardoor-color-field-summary">
        <button
          type="button"
          aria-controls={panelId}
          aria-expanded={isOpen}
          aria-label={`Edit ${contextLabel} color. ${valueTitle}`}
          className="cardoor-color-field-swatch-button"
          onClick={() => setIsOpen((open) => !open)}
          onPointerDown={(event) => event.stopPropagation()}
          title={valueTitle}
        >
          <span
            aria-hidden="true"
            className="cardoor-color-field-swatch"
            style={
              {
                "--cardoor-color-preview": previewColor || "transparent",
              } as CSSProperties
            }
          />
        </button>
        <span className="cardoor-color-field-meta">
          <span className="cardoor-color-field-label">{contextLabel}</span>
          <span className="cardoor-color-field-value" title={valueTitle}>
            {valueLabel}
          </span>
        </span>
        {raw ? (
          <button
            type="button"
            aria-label={`Reset ${contextLabel} to default`}
            className="cardoor-color-field-reset"
            onClick={() => onChange("")}
            title={`Reset ${contextLabel} to default`}
          >
            Reset
          </button>
        ) : null}
      </div>

      {isOpen ? (
        <div
          id={panelId}
          className="cardoor-color-field-panel"
          onPointerDown={(event) => event.stopPropagation()}
          style={
            {
              "--cardoor-color-preview": previewColor || "transparent",
            } as CSSProperties
          }
        >
          <ColorPickerField
            key={pickerKey}
            value={pickerValue}
            onChange={onPickerChange}
            showOpacity
            presets={BRAND_SWATCHES.map((swatch) => ({
              hex: swatch.value,
              label: swatch.name,
            }))}
          />

          {isCustomCssValue ? (
            <div className="cardoor-color-field-raw">
              <label htmlFor={rawId}>Custom CSS color</label>
              <div className="cardoor-color-field-raw-row">
                <input
                  id={rawId}
                  type="text"
                  placeholder="var(--brand), transparent, color-mix(...)"
                  value={raw}
                  onChange={(event) => onChange(event.target.value)}
                />
              </div>
              <p>
                This value is valid CSS, but the visual picker cannot parse it.
                Use the picker above to replace it with a normal hex or rgba
                color.
              </p>
            </div>
          ) : null}

          <div className="cardoor-color-field-panel-actions">
            <button
              type="button"
              className="cardoor-color-field-done"
              onClick={() => setIsOpen(false)}
            >
              Done
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function getDefaultColorPreview(label: string) {
  const normalized = label.toLowerCase();

  if (
    normalized.includes("button text") ||
    normalized.includes("button label") ||
    normalized.includes("cta button label")
  ) {
    return { label: "white", value: "#ffffff" };
  }

  if (
    normalized.includes("button background") ||
    normalized.includes("navigation hover") ||
    normalized.includes("accent") ||
    normalized.includes("eyebrow") ||
    normalized.includes("kicker") ||
    normalized.includes("icon")
  ) {
    return { label: "brand teal", value: "#006860" };
  }

  if (
    normalized.includes("navigation link") ||
    normalized.includes("body") ||
    normalized.includes("lede") ||
    normalized.includes("supporting") ||
    normalized.includes("default text")
  ) {
    return { label: "body text", value: "#495057" };
  }

  if (
    normalized.includes("background") ||
    normalized.includes("card") ||
    normalized.includes("surface")
  ) {
    return { label: "surface", value: "#ffffff" };
  }

  if (normalized.includes("overlay")) {
    return { label: "transparent", value: "rgba(15, 20, 25, 0.18)" };
  }

  if (normalized.includes("line")) {
    return { label: "divider", value: "#ded7cd" };
  }

  return { label: "ink", value: "#0f1419" };
}

function parseCssColor(value: string): ColorValue | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const hex = normalizeHex(trimmed);
  if (hex) return { hex, opacity: 100 };

  const rgba = parseRgb(trimmed);
  if (rgba) return rgba;

  return null;
}

function normalizeHex(value: string): string | null {
  const match = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return null;
  const hex = match[1];
  if (hex.length === 3) {
    return `#${hex
      .split("")
      .map((char) => char + char)
      .join("")
      .toLowerCase()}`;
  }
  return `#${hex.toLowerCase()}`;
}

function parseRgb(value: string): ColorValue | null {
  const commaMatch = value.match(
    /^rgba?\(\s*([0-9]{1,3})\s*,\s*([0-9]{1,3})\s*,\s*([0-9]{1,3})(?:\s*,\s*([0-9.]+%?))?\s*\)$/i
  );
  const spaceMatch = value.match(
    /^rgba?\(\s*([0-9]{1,3})\s+([0-9]{1,3})\s+([0-9]{1,3})(?:\s*\/\s*([0-9.]+%?))?\s*\)$/i
  );
  const match = commaMatch ?? spaceMatch;
  if (!match) return null;

  const [r, g, b] = match.slice(1, 4).map((part) => Number(part));
  if (![r, g, b].every((part) => Number.isInteger(part) && part >= 0 && part <= 255)) {
    return null;
  }

  const opacity = opacityToPercent(match[4]);
  if (opacity === null) return null;

  return { hex: rgbToHex(r, g, b), opacity };
}

function opacityToPercent(raw?: string): number | null {
  if (!raw) return 100;
  const trimmed = raw.trim();
  const value = Number(trimmed.replace("%", ""));
  if (!Number.isFinite(value)) return null;
  const percent = trimmed.endsWith("%") ? value : value * 100;
  return Math.min(100, Math.max(0, Math.round(percent)));
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b]
    .map((part) => part.toString(16).padStart(2, "0"))
    .join("")}`;
}

function colorValueToCss(value: ColorValue | null): string {
  if (!value?.hex) return "";
  const hex = normalizeHex(value.hex) ?? value.hex;
  const opacity = value.opacity ?? 100;
  if (opacity >= 100) return hex;

  const rgb = hexToRgb(hex);
  if (!rgb) return hex;

  const alpha = trimAlpha(opacity / 100);
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  return {
    r: Number.parseInt(normalized.slice(1, 3), 16),
    g: Number.parseInt(normalized.slice(3, 5), 16),
    b: Number.parseInt(normalized.slice(5, 7), 16),
  };
}

function trimAlpha(value: number): string {
  return value.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}
