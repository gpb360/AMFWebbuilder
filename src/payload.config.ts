import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import path from "path";
import { buildConfig } from "payload";
import { fileURLToPath } from "url";
import { Pages } from "@/collections/Pages";
import { Variants } from "@/collections/Variants";
import { Events } from "@/collections/Events";
import { Users } from "@/collections/Users";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
  admin: { user: Users.slug },
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL,
  collections: [Pages, Variants, Events, Users],
  globals: [],
  editor: lexicalEditor(),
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
