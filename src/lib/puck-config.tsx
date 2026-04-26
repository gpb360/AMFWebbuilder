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
import { appearanceField, appearanceDefault } from "@/lib/appearance-field";

// Shared custom field for any href — swaps the plain text input for a
// picker that offers the page's own section ids + an external-URL mode.
const linkField = {
  type: "custom" as const,
  label: "Link",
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
  label: "Section ID (for #anchor links)",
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
  label: "Title size",
  render: ({ value, onChange }: { value: unknown; onChange: (v: number) => void }) => (
    <SliderField
      value={value as number | undefined}
      onChange={(v) => onChange(v)}
      min={0}
      max={120}
      unit="px"
      zeroLabel="default"
    />
  ),
};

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
        eyebrow: { type: "text", contentEditable: true },
        title: { type: "text", contentEditable: true },
        titleSize: titleSizeField,
        lede: { type: "textarea", contentEditable: true },
        ctaLabel: { type: "text", contentEditable: true },
        ctaHref: linkField,
        sectionId: sectionIdField,
        appearance: appearanceField,
      },
      defaultProps: {
        eyebrow: "Powered by MarketCheck™",
        title: "The smarter way to sell your car.",
        titleSize: 0,
        lede: "One clear, market-backed cash offer. Free home pickup. Paid in 48 hours.",
        ctaLabel: "Value my car",
        ctaHref: "",
        sectionId: "",
        appearance: appearanceDefault,
      },
      render: (props) => <Hero {...props} />,
    },

    HowItWorks: {
      label: "How it works",
      fields: {
        kicker: { type: "text", contentEditable: true },
        title: { type: "text", contentEditable: true },
        titleSize: titleSizeField,
        steps: {
          type: "array",
          arrayFields: {
            num: { type: "text", contentEditable: true },
            title: { type: "text", contentEditable: true },
            desc: { type: "textarea", contentEditable: true },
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
        kicker: { type: "text", contentEditable: true },
        title: { type: "text", contentEditable: true },
        titleSize: titleSizeField,
        lede: { type: "textarea", contentEditable: true },
        items: {
          type: "array",
          arrayFields: {
            stat: { type: "text", contentEditable: true },
            suffix: { type: "text", contentEditable: true },
            title: { type: "text", contentEditable: true },
            desc: { type: "textarea", contentEditable: true },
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
        kicker: { type: "text", contentEditable: true },
        title: { type: "text", contentEditable: true },
        titleSize: titleSizeField,
        rating: { type: "text", contentEditable: true },
        ratingDetail: { type: "text", contentEditable: true },
        items: {
          type: "array",
          arrayFields: {
            quote: { type: "textarea", contentEditable: true },
            name: { type: "text", contentEditable: true },
            detail: { type: "text", contentEditable: true },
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
        kicker: { type: "text", contentEditable: true },
        title: { type: "text", contentEditable: true },
        titleSize: titleSizeField,
        items: {
          type: "array",
          arrayFields: {
            who: { type: "text", contentEditable: true },
            model: { type: "text", contentEditable: true },
            price: { type: "text", contentEditable: true },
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
        kicker: { type: "text", contentEditable: true },
        title: { type: "text", contentEditable: true },
        titleSize: titleSizeField,
        items: {
          type: "array",
          arrayFields: {
            question: { type: "text", contentEditable: true },
            answer: { type: "textarea", contentEditable: true },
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
          options: [
            { label: "2 columns", value: 2 },
            { label: "3 columns", value: 3 },
            { label: "4 columns", value: 4 },
          ],
        },
        gap: {
          type: "custom",
          label: "Gap between columns",
          render: ({ value, onChange }) => (
            <SliderField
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
          label: "Minimum column width",
          render: ({ value, onChange }) => (
            <SliderField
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
          label: "Gap",
          render: ({ value, onChange }) => (
            <SliderField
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
        label: { type: "text", contentEditable: true },
        html: {
          type: "textarea",
          label: "Raw HTML",
        },
        css: {
          type: "textarea",
          label: "Scoped CSS",
        },
        notes: {
          type: "textarea",
          label: "Importer notes",
        },
        maxWidth: {
          type: "custom",
          label: "Max width (0 = site container)",
          render: ({ value, onChange }) => (
            <SliderField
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
          label: "Frame height",
          render: ({ value, onChange }) => (
            <SliderField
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
          label: "Vertical padding",
          render: ({ value, onChange }) => (
            <SliderField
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
          label: "Section background",
          render: ({ value, onChange }) => (
            <ColorField
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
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
      defaultProps: {
        label: "Imported element",
        html: "<div><h2>Imported element</h2><p>Paste HTML from Stitch here.</p></div>",
        css: "",
        notes: "Fallback wrapper for imported design regions that are not yet mapped to native blocks.",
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
        title: { type: "text", contentEditable: true },
        titleSize: titleSizeField,
        emphasis: { type: "text", contentEditable: true },
        lede: { type: "textarea", contentEditable: true },
        primaryLabel: { type: "text", contentEditable: true },
        primaryHref: linkField,
        secondaryLabel: { type: "text", contentEditable: true },
        secondaryHref: linkField,
        sectionId: sectionIdField,
        appearance: appearanceField,
      },
      defaultProps: {
        title: "No juggling. No hassle.",
        titleSize: 0,
        emphasis: "Just CarDoor.",
        lede: "Two minutes to get your offer. Zero obligation. Zero fees if you walk away.",
        primaryLabel: "Get my MarketCheck™ offer",
        primaryHref: "",
        secondaryLabel: "Book a call instead",
        secondaryHref: "",
        sectionId: "",
        appearance: appearanceDefault,
      },
      render: (props) => <FinalCTA {...props} />,
    },

    Heading: {
      label: "Heading (text)",
      fields: {
        text: { type: "text", contentEditable: true },
        level: {
          type: "select",
          options: [
            { label: "H1 (semantic)", value: 1 },
            { label: "H2 (semantic)", value: 2 },
            { label: "H3 (semantic)", value: 3 },
            { label: "H4 (semantic)", value: 4 },
          ],
        },
        size: {
          type: "custom",
          label: "Font size",
          render: ({ value, onChange }) => (
            <SliderField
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
          type: "select",
          options: [
            { label: "Level default", value: "" },
            { label: "400 · Regular", value: "400" },
            { label: "500 · Medium", value: "500" },
            { label: "600 · Semibold", value: "600" },
            { label: "700 · Bold", value: "700" },
            { label: "800 · Extrabold", value: "800" },
          ],
        },
        align: {
          type: "radio",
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
        text: { type: "textarea", contentEditable: true },
        size: {
          type: "radio",
          options: [
            { label: "Small", value: "sm" },
            { label: "Medium", value: "md" },
            { label: "Large", value: "lg" },
          ],
        },
        align: {
          type: "radio",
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
        label: { type: "text", contentEditable: true },
        href: linkField,
        variant: {
          type: "select",
          options: [
            { label: "Primary (teal)", value: "primary" },
            { label: "Secondary (pink)", value: "secondary" },
            { label: "Ghost (outline)", value: "ghost" },
          ],
        },
        newTab: {
          type: "radio",
          options: [
            { label: "Same tab", value: false },
            { label: "New tab", value: true },
          ],
        },
        align: {
          type: "radio",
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
          label: "Line color",
          render: ({ value, onChange }) => (
            <ColorField
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        thickness: {
          type: "custom",
          label: "Thickness",
          render: ({ value, onChange }) => (
            <SliderField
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
          label: "Vertical spacing",
          render: ({ value, onChange }) => (
            <SliderField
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
          label: "Height",
          render: ({ value, onChange }) => (
            <SliderField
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
          label: "Icon",
          render: ({ value, onChange }) => (
            <IconField
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        size: {
          type: "custom",
          label: "Size",
          render: ({ value, onChange }) => (
            <SliderField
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
          label: "Color",
          render: ({ value, onChange }) => (
            <ColorField
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        strokeWidth: {
          type: "custom",
          label: "Stroke weight",
          render: ({ value, onChange }) => (
            <SliderField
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
        metric: { type: "text", contentEditable: true },
        metricSuffix: { type: "text", contentEditable: true },
        label: { type: "text", contentEditable: true },
        description: { type: "textarea", contentEditable: true },
        align: {
          type: "radio",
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
        logoText: { type: "text", contentEditable: true },
        logoImage: {
          type: "custom",
          label: "Logo image (optional, overrides text)",
          render: ({ value, onChange }) => (
            <ImageField
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        links: {
          type: "array",
          arrayFields: {
            label: { type: "text", contentEditable: true },
            href: linkField,
          },
          defaultItemProps: { label: "Link", href: "#" },
          getItemSummary: (item) => item.label,
        },
        ctaLabel: { type: "text", contentEditable: true },
        ctaHref: linkField,
        sticky: {
          type: "radio",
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
        links: [
          { label: "Sell my car", href: "#valuation" },
          { label: "How it works", href: "#how" },
          { label: "Why CarDoor", href: "#why" },
          { label: "FAQ", href: "#faq" },
        ],
        ctaLabel: "Get my offer",
        ctaHref: "#valuation",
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
        brandText: { type: "text", contentEditable: true },
        brandTagline: { type: "textarea", contentEditable: true },
        columns: {
          type: "array",
          arrayFields: {
            heading: { type: "text", contentEditable: true },
            links: {
              type: "array",
              arrayFields: {
                label: { type: "text", contentEditable: true },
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
        copyright: { type: "text", contentEditable: true },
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
        url: { type: "text" },
        aspectRatio: {
          type: "select",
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
          label: "Max width (0 = full)",
          render: ({ value, onChange }) => (
            <SliderField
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
          label: "Image",
          render: ({ value, onChange }) => (
            <ImageField
              value={value as string | undefined}
              onChange={(v) => onChange(v)}
            />
          ),
        },
        alt: { type: "text" },
        maxWidth: {
          type: "custom",
          label: "Max width (0 = natural)",
          render: ({ value, onChange }) => (
            <SliderField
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
        align: {
          type: "radio",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
            { label: "Right", value: "right" },
          ],
        },
        caption: { type: "text", contentEditable: true },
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
