import type { CollectionConfig } from "payload";

export const Variants: CollectionConfig = {
  slug: "variants",
  labels: { singular: "Variant", plural: "Variants" },
  admin: { useAsTitle: "label" },
  hooks: {
    beforeDelete: [
      async ({ req, id }) => {
        await req.payload.delete({
          collection: "events",
          where: { variant: { equals: id } },
        });
      },
    ],
  },
  fields: [
    {
      name: "page",
      type: "relationship",
      relationTo: "pages",
      required: true,
      index: true,
    },
    { name: "label", type: "text", required: true },
    { name: "content", type: "json" },
    { name: "weight", type: "number", defaultValue: 50, min: 0, max: 100 },
    { name: "publishedAt", type: "date" },
  ],
};
