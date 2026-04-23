import { notFound } from "next/navigation";
import type { Data } from "@puckeditor/core";
import { prisma } from "@/lib/db";
import { VariantEditor } from "./variant-editor";

export const dynamic = "force-dynamic";

export default async function VariantEditorPage({
  params,
}: {
  params: Promise<{ slug: string; variantId: string }>;
}) {
  const { slug, variantId } = await params;
  const variant = await prisma.variant.findUnique({
    where: { id: variantId },
  });
  if (!variant || variant.pageSlug !== slug) notFound();

  let content: Data;
  try {
    content = JSON.parse(variant.content) as Data;
  } catch {
    // Corrupt JSON — hand the editor a clean slate rather than crashing.
    content = { root: { props: {} }, content: [] } as Data;
  }

  return (
    <VariantEditor
      slug={slug}
      variantId={variant.id}
      label={variant.label}
      weight={variant.weight}
      published={Boolean(variant.publishedAt)}
      initialData={content}
    />
  );
}
