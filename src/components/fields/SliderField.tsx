"use client";

export function SliderField({
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = "px",
  zeroLabel,
}: {
  value?: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  zeroLabel?: string;
}) {
  const v = typeof value === "number" ? value : 0;
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ flex: 1 }}
      />
      <span
        style={{
          fontFamily: "ui-monospace, monospace",
          fontSize: 12,
          minWidth: 60,
          textAlign: "right",
          color: "#495057",
        }}
      >
        {v === 0 && zeroLabel ? zeroLabel : `${v}${unit}`}
      </span>
    </div>
  );
}
