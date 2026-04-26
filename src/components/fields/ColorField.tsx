"use client";

import { useId } from "react";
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
  value,
  onChange,
}: {
  value?: string;
  onChange: (v: string) => void;
}) {
  const rawId = useId();
  const raw = value ?? "";
  const pickerValue = parseCssColor(raw);
  const pickerKey = pickerValue
    ? `${pickerValue.hex}:${pickerValue.opacity ?? 100}`
    : raw
      ? "custom"
      : "empty";

  function onPickerChange(next: ColorValue | null) {
    onChange(colorValueToCss(next));
  }

  return (
    <div
      className="cardoor-color-field"
      data-empty={pickerValue ? undefined : "true"}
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

      <div className="cardoor-color-field-raw">
        <label htmlFor={rawId}>Raw CSS color</label>
        <div className="cardoor-color-field-raw-row">
          <input
            id={rawId}
            type="text"
            placeholder="brand default, #006860, rgba(...), var(...)"
            value={raw}
            onChange={(event) => onChange(event.target.value)}
          />
          {raw ? (
            <button type="button" onClick={() => onChange("")}>
              Reset
            </button>
          ) : null}
        </div>
        {!pickerValue && raw ? (
          <p>
            Custom value preserved. Use the picker to replace it, or edit the raw
            value directly.
          </p>
        ) : null}
      </div>
    </div>
  );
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
