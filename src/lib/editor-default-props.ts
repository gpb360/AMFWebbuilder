import { DEFAULT_APPEARANCE } from "@/lib/appearance";

type DefaultProps = Record<string, unknown>;

const heroAppearanceDefault = {
  ...DEFAULT_APPEARANCE,
  bgImageOpacity: 100,
  bgOverlay: "",
  bgOverlayOpacity: 0,
};

const componentDefaultProps: Record<string, DefaultProps> = {
  Hero: {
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
  HowItWorks: {
    kicker: "— How it works",
    title: "Three steps. Sold, collected, paid.",
    titleSize: 0,
    steps: [
      { num: "01", title: "Share a few details", desc: "Plate or VIN, photos, condition." },
      { num: "02", title: "Get a market-backed price", desc: "One clear cash offer." },
      { num: "03", title: "We collect. You get paid.", desc: "Pickup, paperwork, payment." },
    ],
    sectionId: "",
    appearance: DEFAULT_APPEARANCE,
  },
  WhyCardoor: {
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
    appearance: DEFAULT_APPEARANCE,
  },
  Testimonials: {
    kicker: "— Real stories",
    title: "Why thousands have sold to CarDoor.",
    titleSize: 0,
    rating: "4.8 / 5",
    ratingDetail: "Across 2,847 verified sellers",
    items: [
      {
        quote: "I got three offers within twenty minutes. The highest was almost two thousand dollars above the dealership's trade offer.",
        name: "Marcus L.",
        detail: "Sold a 2019 RAV4 · Mississauga, ON",
      },
      {
        quote: "I'd been trying to sell privately for six weeks. Did this Thursday night. Paid by Saturday.",
        name: "Priya S.",
        detail: "Sold a 2022 Model 3 · Vancouver, BC",
      },
      {
        quote: "The quote they gave was the quote they paid. That has literally never happened before.",
        name: "Jean-François T.",
        detail: "Sold a 2020 F-150 · Montréal, QC",
      },
    ],
    sectionId: "",
    appearance: DEFAULT_APPEARANCE,
  },
  SoldGrid: {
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
    appearance: DEFAULT_APPEARANCE,
  },
  FAQ: {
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
    appearance: DEFAULT_APPEARANCE,
  },
  FinalCTA: {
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
    appearance: DEFAULT_APPEARANCE,
  },
  Section: {
    content: [],
    sectionId: "",
    appearance: DEFAULT_APPEARANCE,
  },
  Columns: {
    columnCount: 2,
    gap: 24,
    col1: [],
    col2: [],
    col3: [],
    col4: [],
    appearance: DEFAULT_APPEARANCE,
  },
  Grid: {
    items: [],
    minColumnWidth: 240,
    gap: 24,
    appearance: DEFAULT_APPEARANCE,
  },
  ElementContainer: {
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
  Heading: {
    text: "A clear heading",
    level: 2,
    size: 0,
    weight: "",
    align: "left",
    sectionId: "",
    appearance: DEFAULT_APPEARANCE,
  },
  Paragraph: {
    text: "A short paragraph of body copy. Good for explaining a feature, setting context, or linking to a primary action.",
    size: "md",
    align: "left",
    appearance: DEFAULT_APPEARANCE,
  },
  Button: {
    label: "Get my offer",
    href: "#",
    variant: "primary",
    newTab: false,
    align: "left",
    appearance: DEFAULT_APPEARANCE,
  },
  Divider: {
    color: "",
    thickness: 1,
    spacing: 16,
    appearance: DEFAULT_APPEARANCE,
  },
  Space: {
    height: 32,
  },
  Image: {
    src: "",
    alt: "",
    maxWidth: 0,
    aspectRatio: "auto",
    rounded: 12,
    align: "center",
    caption: "",
    appearance: DEFAULT_APPEARANCE,
  },
  Icon: {
    icon: "Sparkles",
    size: 32,
    color: "",
    strokeWidth: 1.75,
    align: "left",
    appearance: DEFAULT_APPEARANCE,
  },
  StatCard: {
    icon: "Clock",
    metric: "48",
    metricSuffix: "hrs",
    label: "Paid in 48 hours or less",
    description: "Quote to e-transfer, on average.",
    align: "left",
    appearance: DEFAULT_APPEARANCE,
  },
  Header: {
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
    appearance: DEFAULT_APPEARANCE,
  },
  Footer: {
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
    appearance: DEFAULT_APPEARANCE,
  },
  Video: {
    url: "",
    aspectRatio: "16/9",
    maxWidth: 0,
    align: "center",
    appearance: DEFAULT_APPEARANCE,
  },
};

export function getDefaultPropsForComponent(type: string | undefined) {
  if (!type) return {};
  const defaults = componentDefaultProps[type];
  return defaults ? cloneJson(defaults) : {};
}

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
