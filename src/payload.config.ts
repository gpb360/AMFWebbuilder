import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import {
  createPuckPlugin,
  TemplatesCollection,
} from "@delmaredigital/payload-puck/plugin";
import path from "path";
import { buildConfig, type CollectionConfig } from "payload";
import { fileURLToPath } from "url";
import { Pages } from "@/collections/Pages";
import { Variants } from "@/collections/Variants";
import { Events } from "@/collections/Events";
import { Users } from "@/collections/Users";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const visualEditorView = "@/components/admin/VisualEditorView#VisualEditorView";
const importDesignView = "@/components/admin/ImportDesignView#ImportDesignView";

const PageTemplates: CollectionConfig = {
  ...TemplatesCollection,
  labels: { singular: "Page Template", plural: "Page Templates" },
  admin: {
    ...TemplatesCollection.admin,
    hidden: true,
    group: "Editor",
    description: "Reusable component templates for the visual editor",
  },
};

export default buildConfig({
  admin: {
    user: Users.slug,
    components: {
      afterNavLinks: ["@/components/admin/ImportDesignNavLink"],
      providers: ["@/components/admin/VisualEditorProvider"],
    },
  },
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL,
  collections: [Pages, Variants, Events, Users, PageTemplates],
  globals: [],
  editor: lexicalEditor(),
  plugins: [
    createPuckPlugin({
      pagesCollection: Pages.slug,
      autoGenerateCollection: false,
      enableAdminView: false,
      editorStylesheet: "src/app/(app)/globals.css",
      admin: {
        buttonLabel: "Visual Editor",
        editorPathPattern: "/admin/editor/pages/{id}",
      },
    }),
    (incomingConfig) => ({
      ...incomingConfig,
      admin: {
        ...incomingConfig.admin,
        components: {
          ...incomingConfig.admin?.components,
          views: {
            ...incomingConfig.admin?.components?.views,
            visualEditor: {
              Component: visualEditorView,
              path: "/editor/:segments*",
            },
            importDesign: {
              Component: importDesignView,
              path: "/import-design",
            },
          },
        },
      },
    }),
  ],
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || "",
    },
    idType: "uuid",
    migrationDir: path.resolve(dirname, "../migrations"),
  }),
});
