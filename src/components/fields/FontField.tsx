"use client";

export const PRESET_FONTS = [
  { label: "Brand default (Plus Jakarta Sans)", value: "" },
  { label: "Manrope", value: "Manrope" },
  { label: "Plus Jakarta Sans", value: "Plus Jakarta Sans" },
  { label: "Inter", value: "Inter" },
  { label: "Space Grotesk", value: "Space Grotesk" },
  { label: "Playfair Display (serif)", value: "Playfair Display" },
  { label: "DM Serif Display (serif)", value: "DM Serif Display" },
  { label: "Bebas Neue (display)", value: "Bebas Neue" },
  { label: "JetBrains Mono (mono)", value: "JetBrains Mono" },
];

export function FontField({
  value,
  onChange,
}: {
  value?: string;
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      style={{
        width: "100%",
        padding: "8px 10px",
        border: "1px solid #e3e5e8",
        borderRadius: 6,
        fontSize: 13,
        background: "#fff",
      }}
    >
      {PRESET_FONTS.map((f) => (
        <option key={f.value} value={f.value} style={{ fontFamily: f.value || "inherit" }}>
          {f.label}
        </option>
      ))}
    </select>
  );
}
