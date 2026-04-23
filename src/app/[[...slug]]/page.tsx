import { notFound } from "next/navigation";
import type { Data } from "@measured/puck";
import { prisma } from "@/lib/db";
import { PageRenderer } from "@/components/PageRenderer";

export const dynamic = "force-dynamic";

export default async function PublicPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const pageSlug = slug?.join("/") || "home";

  const page = await prisma.page.findUnique({ where: { slug: pageSlug } });
  if (!page || !page.publishedData) notFound();

  const data = JSON.parse(page.publishedData) as Data;
  return <PageRenderer data={data} />;
}
