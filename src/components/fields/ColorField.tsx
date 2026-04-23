"use client";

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
  { name: "Transparent", value: "" },
];

export function ColorField({
  value,
  onChange,
}: {
  value?: string;
  onChange: (v: string) => void;
}) {
  const hex = value ?? "";
  return (
    <div>
      {/* Brand swatches — one-click picks */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 4,
          marginBottom: 8,
        }}
      >
        {BRAND_SWATCHES.map((s) => {
          const active = hex.toLowerCase() === s.value.toLowerCase();
          const isTransparent = s.value === "";
          return (
            <button
              key={s.name}
              type="button"
              title={`${s.name}${s.value ? " · " + s.value : ""}`}
              onClick={() => onChange(s.value)}
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                border: active
                  ? "2px solid #006860"
                  : "1px solid rgba(15,20,25,0.12)",
                background: isTransparent
                  ? "repeating-linear-gradient(45deg, #eee 0 4px, #fafafa 4px 8px)"
                  : s.value,
                cursor: "pointer",
                padding: 0,
              }}
            />
          );
        })}
      </div>

      {/* Freeform color input */}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input
          type="color"
          value={hex || "#ffffff"}
          onChange={(e) => onChange(e.target.value)}
          style={{
            width: 40,
            height: 32,
            padding: 0,
            border: "1px solid #e3e5e8",
            borderRadius: 6,
            background: "transparent",
            cursor: "pointer",
          }}
        />
        <input
          type="text"
          placeholder="(brand default)"
          value={hex}
          onChange={(e) => onChange(e.target.value)}
          style={{
            flex: 1,
            padding: "6px 10px",
            border: "1px solid #e3e5e8",
            borderRadius: 6,
            fontFamily: "ui-monospace, monospace",
            fontSize: 12,
          }}
        />
        {hex && (
          <button
            type="button"
            onClick={() => onChange("")}
            style={{
              border: 0,
              background: "transparent",
              color: "#6c757d",
              cursor: "pointer",
              fontSize: 11,
              padding: "2px 6px",
            }}
          >
            reset
          </button>
        )}
      </div>
    </div>
  );
}
