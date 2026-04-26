import { notFound } from "next/navigation";
import type { Data } from "@puckeditor/core";
import { getPayloadClient } from "@/lib/payload";
import { findPageBySlug } from "@/lib/db-helpers";
import { VariantEditor } from "./variant-editor";

export const dynamic = "force-dynamic";

export default async function VariantEditorPage({
  params,
}: {
  params: Promise<{ slug: string; variantId: string }>;
}) {
  const { slug, variantId } = await params;

  const payload = await getPayloadClient();
  const variant = await payload.findByID({
    collection: "variants",
    id: variantId,
    depth: 0,
  }).catch(() => null);
  if (!variant) notFound();

  const variantPageId = typeof variant.page === "string" ? variant.page : (variant.page as any).id;
  const page = await findPageBySlug(slug);
  if (!page || variantPageId !== page.id) notFound();

  let content: Data;
  try {
    content = (variant.content ?? { root: { props: {} }, content: [] }) as Data;
  } catch {
    content = { root: { props: {} }, content: [] } as Data;
  }

  return (
    <VariantEditor
      slug={slug}
      variantId={variant.id}
      label={variant.label}
      weight={typeof variant.weight === "number" ? variant.weight : 50}
      published={Boolean(variant.publishedAt)}
      initialData={content}
    />
  );
}
