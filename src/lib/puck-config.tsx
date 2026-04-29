import type { Config } from "@puckeditor/core";
import { Hero, type HeroProps } from "@/components/blocks/Hero";
import { HowItWorks, type HowItWorksProps } from "@/components/blocks/HowItWorks";
import { WhyCardoor, type WhyCardoorProps } from "@/components/blocks/WhyCardoor";
import { Testimonials, type TestimonialsProps } from "@/components/blocks/Testimonials";
import { SoldGrid, type SoldGridProps } from "@/components/blocks/SoldGrid";
import { FAQ, type FAQProps } from "@/components/blocks/FAQ";
import { FinalCTA, type FinalCTAProps } from "@/components/blocks/FinalCTA";
import { Section, type SectionProps } from "@/components/blocks/Section";
import { Columns, type ColumnsProps } from "@/components/blocks/Columns";
import { Grid, type GridProps } from "@/components/blocks/Grid";
import {
  ElementContainer,
  type ElementContainerProps,
} from "@/components/blocks/ElementContainer";
import { Heading, type HeadingProps } from "@/components/blocks/Heading";
import { Paragraph, type ParagraphProps } from "@/components/blocks/Paragraph";
import { ButtonBlock, type ButtonBlockProps } from "@/components/blocks/Button";
import { Divider, type DividerProps } from "@/components/blocks/Divider";
import { Space, type SpaceProps } from "@/components/blocks/Space";
import { ImageBlock, type ImageBlockProps } from "@/components/blocks/ImageBlock";
import { IconBlock, type IconBlockProps } from "@/components/blocks/Icon";
import { StatCard, type StatCardProps } from "@/components/blocks/StatCard";
import { Header, type HeaderProps } from "@/components/blocks/Header";
import { Footer, type FooterProps } from "@/components/blocks/Footer";
import { Video, type VideoProps } from "@/components/blocks/Video";
import { SliderField } from "@/components/fields/SliderField";
import { ColorField } from "@/components/fields/ColorField";
import { ImageField } from "@/components/fields/ImageField";
import { IconField } from "@/components/fields/IconField";
import { LinkField } from "@/components/fields/LinkField";
import {
  appearanceField,
  appearanceDefault,
  heroAppearanceField,
  heroAppearanceDefault,
} from "@/lib/appearance-field";

// Shared custom field for any href — swaps the plain text input for a
// picker that offers the page's own section ids + an external-URL mode.
const linkField = {
  type: "custom" as const,
  label: "Actions · Link",
  render: ({ value, onChange }: { value: unknown; onChange: (v: string) => void }) => (
    <LinkField
      value={typeof value === "string" ? value : ""}
      onChange={(v) => onChange(v)}
    />
  ),
};

// Shared field for "Section ID" — an anchor target. Plain text; the
// marketer types a short id like "valuation" or "pricing" and every
// link with href="#valuation" scrolls here.
const sectionIdField = {
  type: "text" as const,
  label: "Advanced · Section ID (for #anchor links)",
};

// Puck's `root` holds page-level props that aren't tied to any block. We
// use it for SEO metadata — the designer edits these in the sidebar when
// nothing is selected, and the save route mirrors root.props into the
// Page.seo column so API routes can read it without unwrapping Puck JSON.
export type RootProps = {
  seoTitle?: string;
  seoDescription?: string;
  seoOgImage?: string;
  seoCanonical?: string;
  seoNoindex?: boolean;
};

type Components = {
  Hero: HeroProps;
  HowItWorks: HowItWorksProps;
  WhyCardoor: WhyCardoorProps;
  Testimonials: TestimonialsProps;
  SoldGrid: SoldGridProps;
  FAQ: FAQProps;
  FinalCTA: FinalCTAProps;
  Section: SectionProps;
  Columns: ColumnsProps;
  Grid: GridProps;
  ElementContainer: ElementContainerProps;
  Heading: HeadingProps;
  Paragraph: ParagraphProps;
  Button: ButtonBlockProps;
  Divider: DividerProps;
  Space: SpaceProps;
  Image: ImageBlockProps;
  Icon: IconBlockProps;
  StatCard: StatCardProps;
  Header: HeaderProps;
  Footer: FooterProps;
  Video: VideoProps;
};

// Nesting: no restrictions. Any block can go inside any container.
// Designers expect to split a column into sub-columns, tile a grid cell,
// wrap a Section in another Section, etc. Puck handles arbitrary depth
// natively via slot fields — the Appearance panel (radius, padding, bg)
// is the escape valve for visual separation, not schema rules.

// Shared "Title size" slider — 0 means use the block's responsive clamp default.
// Exposed as a top-level field on every heading-bearing block so marketers
// see it right in the sidebar instead of buried under Appearance.
const titleSizeField = {
  type: "custom" as const,
  label: "Layout · Title size",
  render: ({ value, onChange }: { value: unknown; onChange: (v: number) => void }) => (
    <SliderField
      contextLabel="Title size"
      value={value as number | undefined}
      onChange={(v) => onChange(v)}
      min={0}
      max={120}
      unit="px"
      zeroLabel="default"
      description="Overrides this block's main headline only. Default keeps the responsive theme size."
    />
  ),
};

function colorField(label: string) {
  return {
    type: "custom" as const,
    label,
    render: ({
      value,
      onChange,
    }: {
      value: unknown;
      onChange: (v: string) => void;
    }) => (
      <ColorField
        contextLabel={colorContextFromLabel(label)}
        value={value as string | undefined}
        onChange={(v) => onChange(v)}
      />
    ),
  };
}

function colorContextFromLabel(label: string) {
  const [group, ...rest] = label.split(" · ");
  const fieldLabel = rest.join(" · ") || label;
  const cleanFieldLabel = fieldLabel
    .replace(/\bcolor\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const normalized = cleanFieldLabel.toLowerCase();

  if (group && ["", "text", "label", "link", "hover", "background"].includes(normalized)) {
    return `${group} ${cleanFieldLabel}`.trim();
  }

  return cleanFieldLabel.replace(/^./, (char) => char.toUpperCase()) || "Color";
}

export const puckConfig: Config<Components, RootProps> = {
  root: {
    fields: {
      seoTitle: {
        type: "text",
        label: "SEO · Page title (<title>)",
      },
      seoDescription: {
        type: "textarea",
        label: "SEO · Meta description",
      },
      seoOgImage: {
        type: "custom",
        label: "SEO · Social share image (OG)",
        render: ({ value, onChange }) => (
          <ImageField
            value={typeof value === "string" ? value : ""}
            onChange={(v) => onChange(v)}
          />
        ),
      },
      seoCanonical: {
        type: "text",
        label: "SEO · Canonical URL",
      },
      seoNoindex: {
        type: "radio",
        label: "SEO · Search engine indexing",
        options: [
          { label: "Indexable (default)", value: false },
          { label: "Hide from search engines (noindex)", value: true },
        ],
      },
    },
    defaultProps: {
      seoTitle: "",
      seoDescription: "",
      seoOgImage: "",
      seoCanonical: "",
      seoNoindex: false,
    },
  },
  categories: {
    structure: {
      title: "Structure",
      components: ["Header", "Footer"],
    },
    layout: {
      title: "Layout",
      components: ["Section", "Columns", "Grid", "ElementContainer"],
    },
    text: {
      title: "Text",
      components: ["Heading", "Paragraph", "Button"],
    },
    media: {
      title: "Media",
      components: ["Image", "Video", "Icon", "Divider", "Space"],
    },
    marketing: {
      title: "Marketing",
      components: [
        "Hero",
        "HowItWorks",
        "WhyCardoor",
        "StatCard",
        "Testimonials",
        "SoldGrid",
        "FAQ",
        "FinalCTA",
      ],
    },
  },
  components: {
    Hero: {
      label: "Hero",
      fields: {
        eyebrow: {
          type: "text",
          label: "Hero text · Eyebrow/kicker",
          contentEditable: true,
        },
        eyebrowColor: {
          type: "custom",
          label: "Hero text · Eyebrow color",
          render: ({ value, onChange }) => (
            <ColorField
              contextLabel="Eyebrow text"
              scope="hero-eyebrow"
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        title: {
          type: "text",
          label: "Hero text · Title (H1)",
          contentEditable: true,
        },
        titleSize: {
          type: "custom",
          label: "Hero text · Title (H1) size",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Title size"
              scope="hero-title"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={0}
              max={120}
              unit="px"
              zeroLabel="default"
              description="Overrides the hero H1 only. Default keeps the responsive theme size."
            />
          ),
        },
        titleColor: {
          type: "custom",
          label: "Hero text · Title (H1) color",
          render: ({ value, onChange }) => (
            <ColorField
              contextLabel="Title text"
              scope="hero-title"
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        lede: {
          type: "textarea",
          label: "Hero text · Body/lede copy",
          contentEditable: true,
        },
        ledeColor: {
          type: "custom",
          label: "Hero text · Body/lede color",
          render: ({ value, onChange }) => (
            <ColorField
              contextLabel="Body text"
              scope="hero-lede"
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        ctaLabel: {
          type: "text",
          label: "Button · Button label",
          contentEditable: true,
        },
        ctaHref: {
          ...linkField,
          label: "Button · Button link",
        },
        ctaBgColor: {
          type: "custom",
          label: "Button · Button background color",
          render: ({ value, onChange }) => (
            <ColorField
              contextLabel="Button background"
              scope="hero-button"
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        ctaTextColor: {
          type: "custom",
          label: "Button · Button text color",
          render: ({ value, onChange }) => (
            <ColorField
              contextLabel="Button text"
              scope="hero-button"
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        appearance: heroAppearanceField,
        sectionId: sectionIdField,
      },
      defaultProps: {
        eyebrow: "Powered by MarketCheck™",
        eyebrowColor: "",
        title: "The smarter way to sell your car.",
        titleSize: 0,
        titleColor: "",
        lede: "One clear, market-backed cash offer. Free home pickup. Paid in 48 hours.",
        ledeColor: "",
        ctaLabel: "Value my car",
        ctaHref: "",
        ctaBgColor: "",
        ctaTextColor: "",
        sectionId: "",
        appearance: heroAppearanceDefault,
      },
      render: (props) => <Hero {...props} />,
    },

    HowItWorks: {
      label: "How it works",
      fields: {
        kicker: { type: "text", label: "Section headline · Kicker", contentEditable: true },
        title: { type: "text", label: "Section headline · Title", contentEditable: true },
        titleSize: {
          ...titleSizeField,
          label: "Section headline · Title size",
        },
        steps: {
          type: "array",
          label: "Step cards · Steps",
          arrayFields: {
            num: { type: "text", label: "Step card · Number", contentEditable: true },
            title: { type: "text", label: "Step card · Title", contentEditable: true },
            desc: { type: "textarea", label: "Step card · Description", contentEditable: true },
          },
          defaultItemProps: { num: "01", title: "Step title", desc: "Step description." },
          getItemSummary: (item) => `${item.num} — ${item.title}`,
        },
        sectionId: sectionIdField,
        appearance: appearanceField,
      },
      defaultProps: {
        kicker: "— How it works",
        title: "Three steps. Sold, collected, paid.",
        titleSize: 0,
        steps: [
          { num: "01", title: "Share a few details", desc: "Plate or VIN, photos, condition." },
          { num: "02", title: "Get a market-backed price", desc: "One clear cash offer." },
          { num: "03", title: "We collect. You get paid.", desc: "Pickup, paperwork, payment." },
        ],
        sectionId: "",
        appearance: appearanceDefault,
      },
      render: (props) => <HowItWorks {...props} />,
    },

    WhyCardoor: {
      label: "Why CarDoor",
      fields: {
        kicker: { type: "text", label: "Section headline · Kicker", contentEditable: true },
        title: { type: "text", label: "Section headline · Title", contentEditable: true },
        titleSize: {
          ...titleSizeField,
          label: "Section headline · Title size",
        },
        lede: { type: "textarea", label: "Section headline · Supporting copy", contentEditable: true },
        items: {
          type: "array",
          label: "Proof cards · Proof points",
          arrayFields: {
            stat: { type: "text", label: "Proof card · Stat", contentEditable: true },
            suffix: { type: "text", label: "Proof card · Stat suffix", contentEditable: true },
            title: { type: "text", label: "Proof card · Title", contentEditable: true },
            desc: { type: "textarea", label: "Proof card · Description", contentEditable: true },
          },
          defaultItemProps: { stat: "100%", suffix: "", title: "Feature", desc: "Description." },
          getItemSummary: (item) => `${item.stat} · ${item.title}`,
        },
        sectionId: sectionIdField,
        appearance: appearanceField,
      },
      defaultProps: {
        kicker: "— Why CarDoor",
        title: "The route with more certainty.",
        titleSize: 0,
        lede: "More structured than listing yourself, more transparent than a trade-in. Every step is market-backed.",
        items: [
          { stat: "$1,840", suffix: "more", title: "Higher offers on average", desc: "Than private or trade-in quotes for the same vehicle." },
          { stat: "100%", suffix: "quoted", title: "No surprise deductions", desc: "The price quoted is the price paid. No fine print." },
          { stat: "48", suffix: "hrs", title: "Paid in 48 hours or less", desc: "Quote to e-transfer, on average." },
          { stat: "340+", suffix: "cities", title: "Pickup anywhere in Canada", desc: "Coast-to-coast dealer network." },
        ],
        sectionId: "",
        appearance: appearanceDefault,
      },
      render: (props) => <WhyCardoor {...props} />,
    },

    Testimonials: {
      label: "Testimonials",
      fields: {
        kicker: { type: "text", label: "Section headline · Kicker", contentEditable: true },
        title: { type: "text", label: "Section headline · Title", contentEditable: true },
        titleSize: {
          ...titleSizeField,
          label: "Section headline · Title size",
        },
        rating: { type: "text", label: "Rating summary · Score", contentEditable: true },
        ratingDetail: { type: "text", label: "Rating summary · Detail", contentEditable: true },
        items: {
          type: "array",
          label: "Quote cards · Testimonials",
          arrayFields: {
            quote: { type: "textarea", label: "Quote card · Quote", contentEditable: true },
            name: { type: "text", label: "Quote card · Name", contentEditable: true },
            detail: { type: "text", label: "Quote card · Detail", contentEditable: true },
          },
          defaultItemProps: { quote: "A great quote.", name: "Seller Name", detail: "Sold a ..." },
          getItemSummary: (item) => item.name,
        },
        sectionId: sectionIdField,
        appearance: appearanceField,
      },
      defaultProps: {
        kicker: "— Real stories",
        title: "Why thousands have sold to CarDoor.",
        titleSize: 0,
        rating: "4.8 / 5",
        ratingDetail: "Across 2,847 verified sellers",
        items: [
          { quote: "I got three offers within twenty minutes. The highest was almost two thousand dollars above the dealership's trade offer.", name: "Marcus L.", detail: "Sold a 2019 RAV4 · Mississauga, ON" },
          { quote: "I'd been trying to sell privately for six weeks. Did this Thursday night. Paid by Saturday.", name: "Priya S.", detail: "Sold a 2022 Model 3 · Vancouver, BC" },
          { quote: "The quote they gave was the quote they paid. That has literally never happened before.", name: "Jean-François T.", detail: "Sold a 2020 F-150 · Montréal, QC" },
        ],
        sectionId: "",
        appearance: appearanceDefault,
      },
      render: (props) => <Testimonials {...props} />,
    },

    SoldGrid: {
      label: "Sold grid",
      fields: {
        kicker: { type: "text", label: "Section headline · Kicker", contentEditable: true },
        title: { type: "text", label: "Section headline · Title", contentEditable: true },
        titleSize: {
          ...titleSizeField,
          label: "Section headline · Title size",
        },
        items: {
          type: "array",
          label: "Sold cards · Cards",
          arrayFields: {
            who: { type: "text", label: "Sold card · Seller", contentEditable: true },
            model: { type: "text", label: "Sold card · Vehicle", contentEditable: true },
            price: { type: "text", label: "Sold card · Price", contentEditable: true },
          },
          defaultItemProps: { who: "Name", model: "Make Model", price: "$0" },
          getItemSummary: (item) => `${item.who} · ${item.model}`,
        },
        sectionId: sectionIdField,
        appearance: appearanceField,
      },
      defaultProps: {
        kicker: "— Sold to CarDoor",
        title: "Join 20,000+ Canadians who sold the CarDoor way.",
        titleSize: 0,
        items: [
          { who: "Shafi", model: "Hyundai i30", price: "$3,890" },
          { who: "Edward", model: "Mazda 3", price: "$6,480" },
          { who: "Charley", model: "Mercedes SLK", price: "$4,620" },
          { who: "Mike", model: "Porsche Boxster", price: "$18,200" },
          { who: "Jade", model: "BMW X4", price: "$70,760" },
          { who: "Lee", model: "Porsche Cayenne", price: "$128,500" },
        ],
        sectionId: "",
        appearance: appearanceDefault,
      },
      render: (props) => <SoldGrid {...props} />,
    },

    FAQ: {
      label: "FAQ",
      fields: {
        kicker: { type: "text", label: "Section headline · Kicker", contentEditable: true },
        title: { type: "text", label: "Section headline · Title", contentEditable: true },
        titleSize: {
          ...titleSizeField,
          label: "Section headline · Title size",
        },
        items: {
          type: "array",
          label: "FAQ list · Questions",
          arrayFields: {
            question: { type: "text", label: "FAQ item · Question", contentEditable: true },
            answer: { type: "textarea", label: "FAQ item · Answer", contentEditable: true },
          },
          defaultItemProps: { question: "Question?", answer: "Answer." },
          getItemSummary: (item) => item.question,
        },
        sectionId: sectionIdField,
        appearance: appearanceField,
      },
      defaultProps: {
        kicker: "— Questions, answered",
        title: "Sell my car FAQs.",
        titleSize: 0,
        items: [
          { question: "How does CarDoor decide my offer?", answer: "Our MarketCheck™ pricing engine pulls live demand data from 100+ verified Canadian dealers. You get one clear, market-backed cash offer." },
          { question: "Can I sell a car that still has finance on it?", answer: "Yes. We regularly buy cars with outstanding loans and coordinate directly with your lender." },
          { question: "Do I have to drop my car off somewhere?", answer: "No — free home pickup is included anywhere in our service area." },
          { question: "How quickly do I get paid?", answer: "Most sellers are paid within 48 hours. Many are paid the same afternoon as pickup." },
          { question: "Is there any fee if I walk away?", answer: "None. Valuation is free, the offer has no obligation, and there are zero walk-away fees." },
        ],
        sectionId: "",
        appearance: appearanceDefault,
      },
      render: (props) => <FAQ {...props} />,
    },

    Section: {
      label: "Section (container)",
      fields: {
        content: { type: "slot" },
        sectionId: sectionIdField,
        appearance: appearanceField,
      },
      defaultProps: {
        content: [] as never,
        sectionId: "",
        appearance: appearanceDefault,
      },
      render: ({ content: Content, sectionId, appearance }) => (
        <Section content={Content} sectionId={sectionId} appearance={appearance} />
      ),
    },

    Columns: {
      label: "Columns (container)",
      fields: {
        columnCount: {
          type: "select",
          label: "Layout · Columns",
          options: [
            { label: "1 column", value: 1 },
            { label: "2 columns", value: 2 },
            { label: "3 columns", value: 3 },
            { label: "4 columns", value: 4 },
          ],
        },
        gap: {
          type: "custom",
          label: "Layout · Gap between columns",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Column gap"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={0}
              max={80}
              unit="px"
            />
          ),
        },
        col1: { type: "slot" },
        col2: { type: "slot" },
        col3: { type: "slot" },
        col4: { type: "slot" },
        appearance: appearanceField,
      },
      defaultProps: {
        columnCount: 2,
        gap: 24,
        col1: [] as never,
        col2: [] as never,
        col3: [] as never,
        col4: [] as never,
        appearance: appearanceDefault,
      },
      render: ({ columnCount, gap, col1, col2, col3, col4, appearance }) => (
        <Columns
          columnCount={columnCount}
          gap={gap}
          col1={col1}
          col2={col2}
          col3={col3}
          col4={col4}
          appearance={appearance}
        />
      ),
    },

    Grid: {
      label: "Grid (container)",
      fields: {
        items: { type: "slot" },
        minColumnWidth: {
          type: "custom",
          label: "Layout · Minimum column width",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Minimum column width"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={120}
              max={400}
              step={10}
              unit="px"
            />
          ),
        },
        gap: {
          type: "custom",
          label: "Layout · Gap",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Grid gap"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={0}
              max={80}
              unit="px"
            />
          ),
        },
        appearance: appearanceField,
      },
      defaultProps: {
        items: [] as never,
        minColumnWidth: 240,
        gap: 24,
        appearance: appearanceDefault,
      },
      render: ({ items, minColumnWidth, gap, appearance }) => (
        <Grid
          items={items}
          minColumnWidth={minColumnWidth}
          gap={gap}
          appearance={appearance}
        />
      ),
    },

    ElementContainer: {
      label: "Element Container",
      fields: {
        label: { type: "text", label: "Imported element · Label shown in editor", contentEditable: true },
        html: {
          type: "textarea",
          label: "Imported source · HTML fragment",
        },
        css: {
          type: "textarea",
          label: "Advanced source · Scoped CSS",
        },
        notes: {
          type: "textarea",
          label: "Advanced source · Importer notes",
        },
        maxWidth: {
          type: "custom",
          label: "Frame layout · Max width",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Max width"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={0}
              max={1600}
              step={20}
              unit="px"
              zeroLabel="site container"
            />
          ),
        },
        height: {
          type: "custom",
          label: "Frame layout · Frame height",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Frame height"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={160}
              max={1600}
              step={20}
              unit="px"
            />
          ),
        },
        paddingY: {
          type: "custom",
          label: "Wrapper spacing · Top and bottom padding",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Top/bottom padding"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={0}
              max={160}
              step={4}
              unit="px"
            />
          ),
        },
        background: {
          type: "custom",
          label: "Wrapper appearance · Background color",
          render: ({ value, onChange }) => (
            <ColorField
              contextLabel="Background"
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        radius: {
          type: "custom",
          label: "Wrapper appearance · Corner radius",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Corner radius"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={0}
              max={48}
              unit="px"
            />
          ),
        },
      },
      defaultProps: {
        label: "Imported element",
        html: "<div><h2>Imported element</h2><p>Paste HTML from Stitch here.</p></div>",
        css: "",
        notes: "Imported design fragment kept as one draggable element for review.",
        maxWidth: 0,
        height: 520,
        paddingY: 32,
        background: "",
        radius: 16,
      },
      render: (props) => <ElementContainer {...props} />,
    },

    FinalCTA: {
      label: "Final CTA",
      fields: {
        title: { type: "text", label: "CTA text · Main headline", contentEditable: true },
        titleSize: {
          ...titleSizeField,
          label: "CTA text · Headline size",
        },
        titleColor: colorField("CTA text · Main headline color"),
        emphasis: { type: "text", label: "CTA text · Emphasized line", contentEditable: true },
        emphasisColor: colorField("CTA text · Emphasized line color"),
        lede: { type: "textarea", label: "CTA text · Supporting copy", contentEditable: true },
        ledeColor: colorField("CTA text · Supporting copy color"),
        cardBgColor: colorField("CTA card · Card background"),
        primaryLabel: { type: "text", label: "Primary button · Label", contentEditable: true },
        primaryHref: {
          ...linkField,
          label: "Primary button · Link",
        },
        primaryBgColor: colorField("Primary button · Background color"),
        primaryTextColor: colorField("Primary button · Text color"),
        secondaryLabel: { type: "text", label: "Secondary button · Label", contentEditable: true },
        secondaryHref: {
          ...linkField,
          label: "Secondary button · Link",
        },
        secondaryBgColor: colorField("Secondary button · Background color"),
        secondaryTextColor: colorField("Secondary button · Text color"),
        sectionId: sectionIdField,
        appearance: appearanceField,
      },
      defaultProps: {
        title: "No juggling. No hassle.",
        titleSize: 0,
        titleColor: "",
        emphasis: "Just CarDoor.",
        emphasisColor: "",
        lede: "Two minutes to get your offer. Zero obligation. Zero fees if you walk away.",
        ledeColor: "",
        cardBgColor: "",
        primaryLabel: "Get my MarketCheck™ offer",
        primaryHref: "",
        primaryBgColor: "",
        primaryTextColor: "",
        secondaryLabel: "Book a call instead",
        secondaryHref: "",
        secondaryBgColor: "",
        secondaryTextColor: "",
        sectionId: "",
        appearance: appearanceDefault,
      },
      render: (props) => <FinalCTA {...props} />,
    },

    Heading: {
      label: "Heading (text)",
      fields: {
        text: { type: "text", label: "Content · Heading text", contentEditable: true },
        level: {
          type: "radio",
          label: "Content · Semantic level",
          options: [
            { label: "H1", value: 1 },
            { label: "H2", value: 2 },
            { label: "H3", value: 3 },
            { label: "H4", value: 4 },
          ],
        },
        size: {
          type: "custom",
          label: "Layout · Font size",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Font size"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={0}
              max={120}
              unit="px"
              zeroLabel="level default"
            />
          ),
        },
        weight: {
          type: "radio",
          label: "Appearance · Weight",
          options: [
            { label: "Auto", value: "" },
            { label: "400", value: "400" },
            { label: "500", value: "500" },
            { label: "600", value: "600" },
            { label: "700", value: "700" },
            { label: "800", value: "800" },
          ],
        },
        align: {
          type: "radio",
          label: "Layout · Align",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
            { label: "Right", value: "right" },
          ],
        },
        sectionId: sectionIdField,
        appearance: appearanceField,
      },
      defaultProps: {
        text: "A clear heading",
        level: 2,
        size: 0,
        weight: "",
        align: "left",
        sectionId: "",
        appearance: appearanceDefault,
      },
      render: (props) => <Heading {...props} />,
    },

    Paragraph: {
      label: "Paragraph (text)",
      fields: {
        text: { type: "textarea", label: "Content · Paragraph text", contentEditable: true },
        size: {
          type: "radio",
          label: "Layout · Size",
          options: [
            { label: "Small", value: "sm" },
            { label: "Medium", value: "md" },
            { label: "Large", value: "lg" },
          ],
        },
        align: {
          type: "radio",
          label: "Layout · Align",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
            { label: "Right", value: "right" },
          ],
        },
        appearance: appearanceField,
      },
      defaultProps: {
        text: "A short paragraph of body copy. Good for explaining a feature, setting context, or linking to a primary action.",
        size: "md",
        align: "left",
        appearance: appearanceDefault,
      },
      render: (props) => <Paragraph {...props} />,
    },

    Button: {
      label: "Button",
      fields: {
        label: { type: "text", label: "Actions · Button label", contentEditable: true },
        href: linkField,
        variant: {
          type: "select",
          label: "Appearance · Variant",
          options: [
            { label: "Primary (teal)", value: "primary" },
            { label: "Secondary (pink)", value: "secondary" },
            { label: "Ghost (outline)", value: "ghost" },
          ],
        },
        newTab: {
          type: "radio",
          label: "Actions · Open behavior",
          options: [
            { label: "Same tab", value: false },
            { label: "New tab", value: true },
          ],
        },
        align: {
          type: "radio",
          label: "Layout · Align",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
            { label: "Right", value: "right" },
          ],
        },
        appearance: appearanceField,
      },
      defaultProps: {
        label: "Get my offer",
        href: "#",
        variant: "primary",
        newTab: false,
        align: "left",
        appearance: appearanceDefault,
      },
      render: (props) => <ButtonBlock {...props} />,
    },

    Divider: {
      label: "Divider (hr)",
      fields: {
        color: {
          type: "custom",
          label: "Appearance · Line color",
          render: ({ value, onChange }) => (
            <ColorField
              contextLabel="Line color"
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        thickness: {
          type: "custom",
          label: "Layout · Thickness",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Line thickness"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={1}
              max={8}
              unit="px"
            />
          ),
        },
        spacing: {
          type: "custom",
          label: "Layout · Vertical spacing",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Vertical spacing"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={0}
              max={80}
              unit="px"
            />
          ),
        },
        appearance: appearanceField,
      },
      defaultProps: {
        color: "",
        thickness: 1,
        spacing: 16,
        appearance: appearanceDefault,
      },
      render: (props) => <Divider {...props} />,
    },

    Space: {
      label: "Space (vertical gap)",
      fields: {
        height: {
          type: "custom",
          label: "Layout · Height",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Height"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={8}
              max={200}
              unit="px"
            />
          ),
        },
      },
      defaultProps: {
        height: 32,
      },
      render: (props) => <Space {...props} />,
    },

    Icon: {
      label: "Icon",
      fields: {
        icon: {
          type: "custom",
          label: "Content · Icon",
          render: ({ value, onChange }) => (
            <IconField
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        size: {
          type: "custom",
          label: "Layout · Size",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Icon size"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={12}
              max={120}
              unit="px"
            />
          ),
        },
        color: {
          type: "custom",
          label: "Appearance · Color",
          render: ({ value, onChange }) => (
            <ColorField
              contextLabel="Icon color"
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        strokeWidth: {
          type: "custom",
          label: "Appearance · Stroke weight",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Stroke weight"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={1}
              max={3}
              step={0.25}
              unit=""
            />
          ),
        },
        align: {
          type: "radio",
          label: "Layout · Align",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
            { label: "Right", value: "right" },
          ],
        },
        appearance: appearanceField,
      },
      defaultProps: {
        icon: "Sparkles",
        size: 32,
        color: "",
        strokeWidth: 1.75,
        align: "left",
        appearance: appearanceDefault,
      },
      render: (props) => <IconBlock {...props} />,
    },

    StatCard: {
      label: "Stat card",
      fields: {
        icon: {
          type: "custom",
          label: "Icon",
          render: ({ value, onChange }) => (
            <IconField
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        metric: { type: "text", label: "Content · Metric", contentEditable: true },
        metricSuffix: { type: "text", label: "Content · Metric suffix", contentEditable: true },
        label: { type: "text", label: "Content · Label", contentEditable: true },
        description: { type: "textarea", label: "Content · Description", contentEditable: true },
        align: {
          type: "radio",
          label: "Layout · Align",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
          ],
        },
        appearance: appearanceField,
      },
      defaultProps: {
        icon: "Clock",
        metric: "48",
        metricSuffix: "hrs",
        label: "Paid in 48 hours or less",
        description: "Quote to e-transfer, on average.",
        align: "left",
        appearance: appearanceDefault,
      },
      render: (props) => <StatCard {...props} />,
    },

    Header: {
      label: "Header (site nav)",
      // Prevent demo-day accidents: the Header defines the site's
      // primary navigation. A stray click on its trash icon while
      // the designer is exploring would nuke the whole top bar and
      // force a rebuild mid-demo. Editing props stays enabled.
      permissions: { delete: false, duplicate: false },
      fields: {
        logoText: { type: "text", label: "Logo · Text", contentEditable: true },
        logoImage: {
          type: "custom",
          label: "Logo · Image (optional, overrides text)",
          render: ({ value, onChange }) => (
            <ImageField
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        logoTextColor: colorField("Logo · Text color"),
        links: {
          type: "array",
          label: "Navigation · Links",
          arrayFields: {
            label: { type: "text", label: "Content · Label", contentEditable: true },
            href: linkField,
          },
          defaultItemProps: { label: "Link", href: "#" },
          getItemSummary: (item) => item.label,
        },
        navTextColor: colorField("Navigation · Link color"),
        navHoverColor: colorField("Navigation · Hover color"),
        ctaLabel: { type: "text", label: "CTA button · Label", contentEditable: true },
        ctaHref: { ...linkField, label: "CTA button · Link target" },
        ctaBgColor: colorField("CTA button · Background color"),
        ctaTextColor: colorField("CTA button · Label color"),
        sticky: {
          type: "radio",
          label: "Layout · Sticky behavior",
          options: [
            { label: "Scrolls with page", value: false },
            { label: "Stays on top (sticky)", value: true },
          ],
        },
        appearance: appearanceField,
      },
      defaultProps: {
        logoText: "CarDoor",
        logoImage: "",
        logoTextColor: "",
        links: [
          { label: "Sell my car", href: "#valuation" },
          { label: "How it works", href: "#how" },
          { label: "Why CarDoor", href: "#why" },
          { label: "FAQ", href: "#faq" },
        ],
        navTextColor: "",
        navHoverColor: "",
        ctaLabel: "Get my offer",
        ctaHref: "#valuation",
        ctaBgColor: "",
        ctaTextColor: "",
        sticky: true,
        appearance: appearanceDefault,
      },
      render: (props) => <Header {...props} />,
    },

    Footer: {
      label: "Footer",
      // Same rationale as Header — footers are site chrome, not
      // disposable content. Lock delete/duplicate but leave edit.
      permissions: { delete: false, duplicate: false },
      fields: {
        brandText: { type: "text", label: "Content · Brand text", contentEditable: true },
        brandTagline: { type: "textarea", label: "Content · Brand tagline", contentEditable: true },
        columns: {
          type: "array",
          label: "Content · Footer columns",
          arrayFields: {
            heading: { type: "text", label: "Content · Column heading", contentEditable: true },
            links: {
              type: "array",
              label: "Content · Column links",
              arrayFields: {
                label: { type: "text", label: "Content · Label", contentEditable: true },
                href: linkField,
              },
              defaultItemProps: { label: "Link", href: "#" },
              getItemSummary: (item) => item.label,
            },
          },
          defaultItemProps: {
            heading: "Column",
            links: [{ label: "Link", href: "#" }],
          },
          getItemSummary: (col) => col.heading,
        },
        copyright: { type: "text", label: "Content · Copyright", contentEditable: true },
        appearance: appearanceField,
      },
      defaultProps: {
        brandText: "CarDoor",
        brandTagline: "Sell confidently. Buy clearly.",
        columns: [
          {
            heading: "Product",
            links: [
              { label: "How it works", href: "#" },
              { label: "Why CarDoor", href: "#" },
              { label: "FAQ", href: "#" },
            ],
          },
          {
            heading: "Company",
            links: [
              { label: "About", href: "#" },
              { label: "Careers", href: "#" },
              { label: "Contact", href: "#" },
            ],
          },
          {
            heading: "Legal",
            links: [
              { label: "Privacy", href: "#" },
              { label: "Terms", href: "#" },
            ],
          },
        ],
        copyright: "© 2026 CarDoor Canada Inc.",
        appearance: appearanceDefault,
      },
      render: (props) => <Footer {...props} />,
    },

    Video: {
      label: "Video (YouTube / Vimeo)",
      fields: {
        url: { type: "text", label: "Content · Video URL" },
        aspectRatio: {
          type: "select",
          label: "Layout · Aspect ratio",
          options: [
            { label: "16:9 (widescreen)", value: "16/9" },
            { label: "4:3 (standard)", value: "4/3" },
            { label: "1:1 (square)", value: "1/1" },
            { label: "9:16 (vertical / shorts)", value: "9/16" },
            { label: "21:9 (cinematic)", value: "21/9" },
          ],
        },
        maxWidth: {
          type: "custom",
          label: "Layout · Max width (0 = full)",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Max width"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={0}
              max={1400}
              step={20}
              unit="px"
              zeroLabel="full width"
            />
          ),
        },
        align: {
          type: "radio",
          label: "Layout · Align",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
            { label: "Right", value: "right" },
          ],
        },
        appearance: appearanceField,
      },
      defaultProps: {
        url: "",
        aspectRatio: "16/9",
        maxWidth: 0,
        align: "center",
        appearance: appearanceDefault,
      },
      render: (props) => <Video {...props} />,
    },

    Image: {
      label: "Image",
      fields: {
        src: {
          type: "custom",
          label: "Content · Image",
          render: ({ value, onChange }) => (
            <ImageField
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        alt: { type: "text", label: "Content · Alt text" },
        maxWidth: {
          type: "custom",
          label: "Layout · Max width (0 = natural)",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Max width"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={0}
              max={1400}
              step={20}
              unit="px"
              zeroLabel="natural"
            />
          ),
        },
        aspectRatio: {
          type: "select",
          label: "Layout · Aspect ratio",
          options: [
            { label: "Original (no crop)", value: "auto" },
            { label: "21:9 (ultrawide)", value: "21/9" },
            { label: "16:9 (widescreen)", value: "16/9" },
            { label: "4:3 (photo)", value: "4/3" },
            { label: "1:1 (square)", value: "1/1" },
            { label: "4:5 (portrait)", value: "4/5" },
          ],
        },
        rounded: {
          type: "custom",
          label: "Appearance · Corner radius",
          render: ({ value, onChange }) => (
            <SliderField
              contextLabel="Corner radius"
              value={value as number | undefined}
              onChange={(v) => onChange(v)}
              min={0}
              max={48}
              unit="px"
            />
          ),
        },
        align: {
          type: "radio",
          label: "Layout · Align",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
            { label: "Right", value: "right" },
          ],
        },
        caption: { type: "text", label: "Content · Caption", contentEditable: true },
        appearance: appearanceField,
      },
      defaultProps: {
        src: "",
        alt: "",
        maxWidth: 0,
        aspectRatio: "auto",
        rounded: 12,
        align: "center",
        caption: "",
        appearance: appearanceDefault,
      },
      render: (props) => <ImageBlock {...props} />,
    },
  },
};
