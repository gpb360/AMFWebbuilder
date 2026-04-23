import { notFound } from "next/navigation";
import type { Data } from "@puckeditor/core";
import { prisma } from "@/lib/db";
import { Editor } from "./editor";

export const dynamic = "force-dynamic";

export default async function StudioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page) notFound();

  const data = JSON.parse(page.draftData) as Data;
  return (
    <Editor
      slug={page.slug}
      title={page.title}
      initialData={data}
      publishedAt={page.publishedAt ? page.publishedAt.toISOString() : null}
    />
  );
}
