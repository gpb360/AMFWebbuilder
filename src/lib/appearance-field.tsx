import type { ObjectField } from "@puckeditor/core";
import { ColorField } from "@/components/fields/ColorField";
import { FontField } from "@/components/fields/FontField";
import { SliderField } from "@/components/fields/SliderField";
import { ImageField } from "@/components/fields/ImageField";
import { DEFAULT_APPEARANCE, type Appearance } from "@/lib/appearance";

export const heroAppearanceDefault: Appearance = {
  ...DEFAULT_APPEARANCE,
  bgImageOpacity: 100,
  bgOverlay: "",
  bgOverlayOpacity: 0,
};

export const appearanceField: ObjectField<Appearance> = {
  type: "object",
  label: "Block wrapper · Background, text, and spacing",
  objectFields: {
    bg: {
      type: "custom",
      label: "Block wrapper · Background color",
      render: ({ value, onChange }) => (
        <ColorField
          contextLabel="Wrapper background"
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    bgImage: {
      type: "custom",
      label: "Block wrapper · Background image",
      render: ({ value, onChange }) => (
        <ImageField
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    fg: {
      type: "custom",
      label: "Block wrapper · Default text color",
      render: ({ value, onChange }) => (
        <ColorField
          contextLabel="Wrapper text"
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    accent: {
      type: "custom",
      label: "Block wrapper · Accent/kicker color",
      render: ({ value, onChange }) => (
        <ColorField
          contextLabel="Accent/kicker"
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    paddingY: {
      type: "custom",
      label: "Block wrapper · Vertical padding",
      render: ({ value, onChange }) => (
        <SliderField
          contextLabel="Block vertical padding"
          value={value as number | undefined}
          onChange={(v) => onChange(v)}
          min={0}
          max={200}
          step={4}
          unit="px"
          fallbackValue={DEFAULT_APPEARANCE.paddingY}
          description="Space above and below the selected block."
        />
      ),
    },
    headingFont: {
      type: "custom",
      label: "Typography · Heading font",
      render: ({ value, onChange }) => (
        <FontField
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    radius: {
      type: "custom",
      label: "Block wrapper · Corner radius",
      render: ({ value, onChange }) => (
        <SliderField
          contextLabel="Wrapper corner radius"
          value={value as number | undefined}
          onChange={(v) => onChange(v)}
          min={0}
          max={48}
          unit="px"
          zeroLabel="none"
          description="Rounds the block background edge when a background is visible."
        />
      ),
    },
  },
};

export const appearanceDefault = DEFAULT_APPEARANCE;

export const heroAppearanceField: ObjectField<Appearance> = {
  type: "object",
  label: "Section background · Background and spacing",
  objectFields: {
    bg: {
      type: "custom",
      label: "Section background · Background color",
      render: ({ value, onChange }) => (
        <ColorField
          contextLabel="Background"
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    bgImage: {
      type: "custom",
      label: "Section background · Background image",
      render: ({ value, onChange }) => (
        <ImageField
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    bgImageOpacity: {
      type: "custom",
      label: "Section background · Image opacity",
      render: ({ value, onChange }) => (
        <SliderField
          contextLabel="Image opacity"
          value={value as number | undefined}
          onChange={(v) => onChange(v)}
          min={0}
          max={100}
          step={5}
          unit="%"
          fallbackValue={heroAppearanceDefault.bgImageOpacity}
        />
      ),
    },
    bgOverlay: {
      type: "custom",
      label: "Section background · Overlay color",
      render: ({ value, onChange }) => (
        <ColorField
          contextLabel="Overlay"
          value={value as string | undefined}
          onChange={(v) => onChange(v)}
        />
      ),
    },
    bgOverlayOpacity: {
      type: "custom",
      label: "Section background · Overlay opacity",
      render: ({ value, onChange }) => (
        <SliderField
          contextLabel="Overlay opacity"
          value={value as number | undefined}
          onChange={(v) => onChange(v)}
          min={0}
          max={100}
          step={5}
          unit="%"
          fallbackValue={heroAppearanceDefault.bgOverlayOpacity}
        />
      ),
    },
    paddingY: {
      type: "custom",
      label: "Section background · Vertical padding",
      render: ({ value, onChange }) => (
        <SliderField
          contextLabel="Hero vertical padding"
          value={value as number | undefined}
          onChange={(v) => onChange(v)}
          min={0}
          max={200}
          step={4}
          unit="px"
          fallbackValue={heroAppearanceDefault.paddingY}
          description="Space above and below the hero content."
        />
      ),
    },
    radius: {
      type: "custom",
      label: "Section background · Corner radius",
      render: ({ value, onChange }) => (
        <SliderField
          contextLabel="Hero corner radius"
          value={value as number | undefined}
          onChange={(v) => onChange(v)}
          min={0}
          max={48}
          unit="px"
          zeroLabel="none"
          description="Rounds the hero section background edge."
        />
      ),
    },
  },
};
