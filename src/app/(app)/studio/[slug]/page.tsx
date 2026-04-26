import { notFound } from "next/navigation";
import type { Data } from "@puckeditor/core";
import { findPageBySlug } from "@/lib/db-helpers";
import { Editor } from "./editor";

export const dynamic = "force-dynamic";

export default async function StudioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await findPageBySlug(slug);
  if (!page) notFound();

  const data = (page.draftData ?? { root: { props: {} }, content: [] }) as Data;
  return (
    <Editor
      pageId={page.id}
      slug={page.slug}
      title={page.title}
      initialData={data}
      publishedAt={page.publishedAt ?? null}
    />
  );
}
