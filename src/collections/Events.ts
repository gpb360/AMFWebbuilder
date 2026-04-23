import type { CollectionConfig } from "payload";

export const Events: CollectionConfig = {
  slug: "events",
  labels: { singular: "Event", plural: "Events" },
  admin: {
    useAsTitle: "bucketKey",
    hideAPIURL: true,
  },
  fields: [
    {
      name: "variant",
      type: "relationship",
      relationTo: "variants",
      index: true,
    },
    { name: "pageSlug", type: "text", index: true },
    { name: "kind", type: "select", options: ["impression", "conversion"] },
    {
      name: "conversionType",
      type: "text",
    },
    { name: "bucketKey", type: "text", required: true, index: true },
  ],
};
