"use client";

export function SliderField({
  contextLabel,
  scope,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = "px",
  zeroLabel,
  fallbackValue,
  description,
}: {
  contextLabel?: string;
  scope?: string;
  value?: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  zeroLabel?: string;
  fallbackValue?: number;
  description?: string;
}) {
  const v = typeof value === "number" ? value : fallbackValue ?? min;
  const displayValue = v === 0 && zeroLabel ? zeroLabel : `${v}${unit}`;
  return (
    <div
      className="cardoor-slider-field"
      data-cardoor-field-scope={scope || undefined}
    >
      {contextLabel ? (
        <div className="cardoor-slider-field-head">
          <span className="cardoor-slider-field-label">{contextLabel}</span>
          <span className="cardoor-slider-field-value">{displayValue}</span>
        </div>
      ) : null}
      <div className="cardoor-slider-field-control">
        <input
          aria-label={contextLabel || "Slider value"}
          type="range"
          min={min}
          max={max}
          step={step}
          value={v}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        {!contextLabel ? (
          <span className="cardoor-slider-field-value">{displayValue}</span>
        ) : null}
      </div>
      {description ? (
        <p className="cardoor-slider-field-help">{description}</p>
      ) : null}
    </div>
  );
}
