import Link from "next/link";
import { notFound } from "next/navigation";
import { getPayloadClient } from "@/lib/payload";
import {
  findPageBySlug,
  getEventStatsByVariants,
  getControlEventStats,
} from "@/lib/db-helpers";
import { VariantsDashboard } from "./variants-dashboard";

export const dynamic = "force-dynamic";

export default async function VariantsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await findPageBySlug(slug);
  if (!page) notFound();

  const payload = await getPayloadClient();
  const variantsResult = await payload.find({
    collection: "variants",
    where: { page: { equals: page.id } },
    sort: "createdAt",
    depth: 0,
    limit: 100,
  });
  const pageVariants = variantsResult.docs;

  const variantIds = pageVariants.map((v: any) => v.id);
  const stats = await getEventStatsByVariants(variantIds);
  const controlStats = await getControlEventStats(slug);

  const variants = pageVariants.map((v: any) => ({
    id: v.id,
    label: v.label,
    weight: v.weight,
    publishedAt: v.publishedAt ?? null,
    createdAt: v.createdAt,
    impressions: stats[v.id].impressions,
    conversions: stats[v.id].conversions,
  }));

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "40px 24px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
          marginBottom: 28,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--on-surface-dim)",
              marginBottom: 6,
            }}
          >
            Experiments
          </div>
          <h1 style={{ margin: 0, fontSize: 26 }}>{page.title}</h1>
          <div
            style={{
              fontFamily: "ui-monospace, monospace",
              fontSize: 13,
              color: "var(--on-surface-variant)",
              marginTop: 4,
            }}
          >
            /{slug}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href={`/studio/${slug}`} className="btn btn-ghost">
            ← Back to editor
          </Link>
        </div>
      </div>

      <VariantsDashboard
        slug={slug}
        hasPublishedPage={Boolean(page.publishedData)}
        initialVariants={variants}
        control={{
          impressions: controlStats.impressions,
          conversions: controlStats.conversions,
        }}
      />
    </main>
  );
}
