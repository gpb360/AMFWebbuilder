import type { CollectionConfig } from "payload";

export const Pages: CollectionConfig = {
  slug: "pages",
  labels: { singular: "Page", plural: "Pages" },
  admin: { useAsTitle: "title" },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { position: "sidebar" },
    },
    {
      name: "draftData",
      type: "json",
      admin: { readOnly: true },
    },
    {
      name: "publishedData",
      type: "json",
      admin: { readOnly: true },
    },
    {
      name: "seo",
      type: "json",
      admin: { readOnly: true },
    },
    {
      name: "publishedAt",
      type: "date",
      admin: { position: "sidebar" },
    },
  ],
};
