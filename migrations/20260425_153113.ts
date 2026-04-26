import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_editor_version" AS ENUM('legacy', 'puck');
  CREATE TYPE "public"."enum_pages_page_layout" AS ENUM('default', 'landing', 'full-width');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_version_editor_version" AS ENUM('legacy', 'puck');
  CREATE TYPE "public"."enum__pages_v_version_page_layout" AS ENUM('default', 'landing', 'full-width');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "_pages_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_draft_data" jsonb,
  	"version_published_data" jsonb,
  	"version_seo" jsonb,
  	"version_published_at" timestamp(3) with time zone,
  	"version_puck_data" jsonb,
  	"version_editor_version" "enum__pages_v_version_editor_version",
  	"version_page_layout" "enum__pages_v_version_page_layout" DEFAULT 'default',
  	"version_is_homepage" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "puck_templates" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar NOT NULL,
  	"description" varchar,
  	"category" varchar,
  	"content" jsonb NOT NULL,
  	"thumbnail" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "pages" ALTER COLUMN "title" DROP NOT NULL;
  ALTER TABLE "pages" ALTER COLUMN "slug" DROP NOT NULL;
  ALTER TABLE "pages" ADD COLUMN "puck_data" jsonb;
  ALTER TABLE "pages" ADD COLUMN "editor_version" "enum_pages_editor_version";
  ALTER TABLE "pages" ADD COLUMN "page_layout" "enum_pages_page_layout" DEFAULT 'default';
  ALTER TABLE "pages" ADD COLUMN "is_homepage" boolean DEFAULT false;
  ALTER TABLE "pages" ADD COLUMN "_status" "enum_pages_status" DEFAULT 'draft';
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "puck_templates_id" uuid;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE INDEX "puck_templates_updated_at_idx" ON "puck_templates" USING btree ("updated_at");
  CREATE INDEX "puck_templates_created_at_idx" ON "puck_templates" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_puck_templates_fk" FOREIGN KEY ("puck_templates_id") REFERENCES "public"."puck_templates"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE INDEX "payload_locked_documents_rels_puck_templates_id_idx" ON "payload_locked_documents_rels" USING btree ("puck_templates_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_pages_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "puck_templates" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "puck_templates" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_puck_templates_fk";
  
  DROP INDEX "pages__status_idx";
  DROP INDEX "payload_locked_documents_rels_puck_templates_id_idx";
  ALTER TABLE "pages" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "pages" ALTER COLUMN "slug" SET NOT NULL;
  ALTER TABLE "pages" DROP COLUMN "puck_data";
  ALTER TABLE "pages" DROP COLUMN "editor_version";
  ALTER TABLE "pages" DROP COLUMN "page_layout";
  ALTER TABLE "pages" DROP COLUMN "is_homepage";
  ALTER TABLE "pages" DROP COLUMN "_status";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "puck_templates_id";
  DROP TYPE "public"."enum_pages_editor_version";
  DROP TYPE "public"."enum_pages_page_layout";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_version_editor_version";
  DROP TYPE "public"."enum__pages_v_version_page_layout";
  DROP TYPE "public"."enum__pages_v_version_status";`)
}
