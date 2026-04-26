import {
  createEditorVersionField,
  createIsHomepageUniqueHook,
  createPageLayoutField,
  isHomepageField,
  puckDataField,
} from "@delmaredigital/payload-puck/plugin";
import type { Access, CollectionConfig, Field } from "payload";
import type { PageSeo } from "@/lib/seo-types";

const PAGES_SLUG = "pages";
const EDITOR_PATH_PATTERN = "/admin/editor/pages/{id}";

const signedIn: Access = ({ req }) => Boolean(req.user);
const editorVersionField = createEditorVersionField("puck", true);
const visualEditorVersionField = {
  ...editorVersionField,
  options: [
    { label: "Legacy Blocks", value: "legacy" },
    { label: "Visual Editor", value: "puck" },
  ],
  admin: {
    ...editorVersionField.admin,
    description: "Which editing experience was used to create this page",
  },
} as Field;

const visualEditorField: Field = {
  name: "visualEditor",
  type: "ui",
  admin: {
    position: "sidebar",
    components: {
      Field: "@/components/admin/VisualEditorLink#VisualEditorButton",
      Cell: "@/components/admin/VisualEditorLink#VisualEditorCell",
    },
    custom: {
      collectionSlug: PAGES_SLUG,
      editorPathPattern: EDITOR_PATH_PATTERN,
      label: "Visual Editor",
    },
  },
};

type PuckDataEnvelope = {
  root?: {
    props?: {
      seoTitle?: unknown;
      seoDescription?: unknown;
      seoOgImage?: unknown;
      seoCanonical?: unknown;
      seoNoindex?: unknown;
    };
  };
};

function extractSeoFromPuckData(data: unknown): PageSeo | null {
  if (!data || typeof data !== "object") return null;

  const envelope = data as PuckDataEnvelope;
  const props = envelope.root?.props;
  if (!props) return null;

  const str = (value: unknown) =>
    typeof value === "string" && value.trim() ? value : undefined;
  const bool = (value: unknown) =>
    typeof value === "boolean" ? value : undefined;

  const seo: PageSeo = {
    title: str(props.seoTitle),
    description: str(props.seoDescription),
    ogImage: str(props.seoOgImage),
    canonicalUrl: str(props.seoCanonical),
    noindex: bool(props.seoNoindex),
  };

  const hasData = Object.values(seo).some(
    (value) => value !== undefined && value !== "" && value !== false
  );
  return hasData ? seo : null;
}

export const Pages: CollectionConfig = {
  slug: PAGES_SLUG,
  labels: { singular: "Page", plural: "Pages" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "slug", "visualEditor", "updatedAt"],
  },
  access: {
    read: signedIn,
    create: signedIn,
    update: signedIn,
    delete: signedIn,
  },
  versions: {
    drafts: true,
  },
  hooks: {
    beforeChange: [
      createIsHomepageUniqueHook(),
      ({ data }) => {
        const next = data as Record<string, unknown>;
        const nextPuckData = next.puckData ?? next.draftData;
        const nextDraftData = next.draftData ?? next.puckData;

        if (nextPuckData !== undefined) {
          next.puckData = nextPuckData;
          next.draftData = nextDraftData;
          next.seo = extractSeoFromPuckData(nextPuckData);
        }

        if (next._status === "published" && nextPuckData !== undefined) {
          next.publishedData = nextPuckData;
          next.publishedAt = new Date().toISOString();
        }

        return data;
      },
    ],
    beforeDelete: [
      async ({ req, id }) => {
        await req.payload.delete({
          collection: "variants",
          where: { page: { equals: id } },
        });
        const page = await req.payload.findByID({
          collection: "pages",
          id,
          depth: 0,
        });
        if (page?.slug) {
          await req.payload.db.pool.query(
            `DELETE FROM events WHERE page_slug = $1`,
            [page.slug]
          );
        }
      },
    ],
  },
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
    puckDataField,
    visualEditorVersionField,
    createPageLayoutField(),
    isHomepageField,
    visualEditorField,
  ],
};
