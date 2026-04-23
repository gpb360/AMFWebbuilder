import type { ObjectField } from "@puckeditor/core";
import { ColorField } from "@/components/fields/ColorField";
import { FontField } from "@/components/fields/FontField";
import { SliderField } from "@/components/fields/SliderField";
import { ImageField } from "@/components/fields/ImageField";
import { DEFAULT_APPEARANCE, type Appearance } from "@/lib/appearance";

export const appearanceField: ObjectField<Appearance> = {
  type: "object",
  label: "Appearance",
  objectFields: {
    bg: {
      type: "custom",
      label: "Background color",
      render: ({ value, onChange }) => (
        <ColorField
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    bgImage: {
      type: "custom",
      label: "Background image",
      render: ({ value, onChange }) => (
        <ImageField
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    fg: {
      type: "custom",
      label: "Text color",
      render: ({ value, onChange }) => (
        <ColorField
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    accent: {
      type: "custom",
      label: "Accent color (kickers, numbers, stats)",
      render: ({ value, onChange }) => (
        <ColorField
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    paddingY: {
      type: "custom",
      label: "Vertical padding",
      render: ({ value, onChange }) => (
        <SliderField
          value={value as number | undefined}
          onChange={(v) => onChange(v)}
          min={24}
          max={200}
          unit="px"
        />
      ),
    },
    headingFont: {
      type: "custom",
      label: "Heading font",
      render: ({ value, onChange }) => (
        <FontField
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    headingSize: {
      type: "custom",
      label: "Heading size override",
      render: ({ value, onChange }) => (
        <SliderField
          value={value as number | undefined}
          onChange={(v) => onChange(v)}
          min={0}
          max={96}
          unit="px"
          zeroLabel="default"
        />
      ),
    },
    radius: {
      type: "custom",
      label: "Corner radius",
      render: ({ value, onChange }) => (
        <SliderField
          value={value as number | undefined}
          onChange={(v) => onChange(v)}
          min={0}
          max={48}
          unit="px"
        />
      ),
    },
  },
};

export const appearanceDefault = DEFAULT_APPEARANCE;
