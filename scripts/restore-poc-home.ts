import { readFileSync } from "node:fs";

function loadLocalEnv() {
  const env = readFileSync(".env", "utf8");
  for (const line of env.split(/\r?\n/)) {
    const match = line.match(/^\s*([^#][^=]+)=(.*)$/);
    if (!match) continue;
    process.env[match[1].trim()] ??= match[2];
  }
}

const pocHomeData = {
  root: { props: {} },
  content: [
    {
      type: "Hero",
      props: {
        id: "Hero-seed",
        eyebrow: "Powered by MarketCheck(TM)",
        title: "The smarter way to sell your car.",
        lede: "One clear, market-backed cash offer. Free home pickup. Paid in 48 hours.",
        ctaLabel: "Value my car",
      },
    },
    {
      type: "HowItWorks",
      props: {
        id: "HowItWorks-seed",
        kicker: "-- How it works",
        title: "Three steps. Sold, collected, paid.",
        steps: [
          {
            num: "01",
            title: "Share a few details",
            desc: "Plate or VIN, photos, condition. MarketCheck does the rest.",
          },
          {
            num: "02",
            title: "Get a market-backed price",
            desc: "One clear cash offer from 100+ verified dealers.",
          },
          {
            num: "03",
            title: "We collect. You get paid.",
            desc: "Free home pickup, paperwork handled, paid on the spot.",
          },
        ],
      },
    },
    {
      type: "WhyCardoor",
      props: {
        id: "WhyCardoor-seed",
        kicker: "-- Why CarDoor",
        title: "The route with more certainty.",
        lede: "More structured than listing yourself, more transparent than a trade-in.",
        items: [
          {
            stat: "$1,840",
            suffix: "more",
            title: "Higher offers on average",
            desc: "Than private or trade-in quotes for the same vehicle.",
          },
          {
            stat: "100%",
            suffix: "quoted",
            title: "No surprise deductions",
            desc: "The price quoted is the price paid. No fine print.",
          },
          {
            stat: "48",
            suffix: "hrs",
            title: "Paid in 48 hours or less",
            desc: "Quote to e-transfer, on average.",
          },
          {
            stat: "340+",
            suffix: "cities",
            title: "Pickup anywhere in Canada",
            desc: "Coast-to-coast dealer network.",
          },
        ],
      },
    },
    {
      type: "Testimonials",
      props: {
        id: "Testimonials-seed",
        kicker: "-- Real stories",
        title: "Why thousands have sold to CarDoor.",
        rating: "4.8 / 5",
        ratingDetail: "Across 2,847 verified sellers",
        items: [
          {
            quote:
              "I got three offers within twenty minutes. The highest was almost two thousand above the dealership's trade offer.",
            name: "Marcus L.",
            detail: "Sold a 2019 RAV4 - Mississauga, ON",
          },
          {
            quote:
              "I'd been trying to sell privately for six weeks. Did this Thursday night. Paid by Saturday.",
            name: "Priya S.",
            detail: "Sold a 2022 Model 3 - Vancouver, BC",
          },
          {
            quote:
              "The quote they gave was the quote they paid. That has literally never happened before.",
            name: "Jean-Francois T.",
            detail: "Sold a 2020 F-150 - Montreal, QC",
          },
        ],
      },
    },
    {
      type: "SoldGrid",
      props: {
        id: "SoldGrid-seed",
        kicker: "-- Sold to CarDoor",
        title: "Join 20,000+ Canadians who sold the CarDoor way.",
        items: [
          { who: "Shafi", model: "Hyundai i30", price: "$3,890" },
          { who: "Edward", model: "Mazda 3", price: "$6,480" },
          { who: "Charley", model: "Mercedes SLK", price: "$4,620" },
          { who: "Mike", model: "Porsche Boxster", price: "$18,200" },
          { who: "Jade", model: "BMW X4", price: "$70,760" },
          { who: "Lee", model: "Porsche Cayenne", price: "$128,500" },
        ],
      },
    },
    {
      type: "FAQ",
      props: {
        id: "FAQ-seed",
        kicker: "-- Questions, answered",
        title: "Sell my car FAQs.",
        items: [
          {
            question: "How does CarDoor decide my offer?",
            answer:
              "Our MarketCheck pricing engine pulls live demand data from 100+ verified Canadian dealers. You get one clear, market-backed cash offer.",
          },
          {
            question: "Can I sell a car that still has finance on it?",
            answer:
              "Yes. We regularly buy cars with outstanding loans and coordinate directly with your lender.",
          },
          {
            question: "Do I have to drop my car off somewhere?",
            answer:
              "No - free home pickup is included anywhere in our service area.",
          },
          {
            question: "How quickly do I get paid?",
            answer:
              "Most sellers are paid within 48 hours. Many are paid the same afternoon as pickup.",
          },
          {
            question: "Is there any fee if I walk away?",
            answer:
              "None. Valuation is free, the offer has no obligation, and there are zero walk-away fees.",
          },
        ],
      },
    },
    {
      type: "FinalCTA",
      props: {
        id: "FinalCTA-seed",
        title: "No juggling. No hassle.",
        emphasis: "Just CarDoor.",
        lede: "Two minutes to get your offer. Zero obligation. Zero fees if you walk away.",
        primaryLabel: "Get my MarketCheck offer",
        secondaryLabel: "Book a call instead",
      },
    },
  ],
};

async function main() {
  loadLocalEnv();

  const { getPayload } = await import("payload");
  const config = (await import("../src/payload.config")).default;
  const payload = await getPayload({ config });
  const publishedAt = new Date().toISOString();

  const existing = await payload.find({
    collection: "pages",
    overrideAccess: true,
    where: { slug: { equals: "home" } },
    limit: 1,
    depth: 0,
  });

  const data = {
    title: "CarDoor Home",
    slug: "home",
    draftData: pocHomeData,
    publishedData: pocHomeData,
    puckData: pocHomeData,
    editorVersion: "puck" as const,
    pageLayout: "default" as const,
    isHomepage: true,
    publishedAt,
    _status: "published" as const,
  };

  const page = existing.docs[0]
    ? await payload.update({
        collection: "pages",
        id: existing.docs[0].id,
        overrideAccess: true,
        draft: false,
        data,
      })
    : await payload.create({
        collection: "pages",
        overrideAccess: true,
        draft: false,
        data,
      });

  console.log(`Restored POC home page: ${page.id}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
