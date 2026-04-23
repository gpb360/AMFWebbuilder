import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { VariantsDashboard } from "./variants-dashboard";

export const dynamic = "force-dynamic";

export default async function VariantsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await prisma.page.findUnique({
    where: { slug },
    include: { variants: { orderBy: { createdAt: "asc" } } },
  });
  if (!page) notFound();

  const variantIds = page.variants.map((v) => v.id);
  const grouped = variantIds.length
    ? await prisma.event.groupBy({
        by: ["variantId", "kind"],
        where: { variantId: { in: variantIds } },
        _count: { _all: true },
      })
    : [];

  const stats: Record<string, { impressions: number; conversions: number }> = {};
  for (const id of variantIds) stats[id] = { impressions: 0, conversions: 0 };
  for (const row of grouped) {
    if (!row.variantId || !stats[row.variantId]) continue;
    if (row.kind === "impression") stats[row.variantId].impressions = row._count._all;
    else if (row.kind === "conversion") stats[row.variantId].conversions = row._count._all;
  }

  // Control (implicit "A") — events with variantId IS NULL, same pageSlug.
  const controlEvents = await prisma.event.groupBy({
    by: ["kind"],
    where: { pageSlug: slug, variantId: null },
    _count: { _all: true },
  });
  const controlStats = { impressions: 0, conversions: 0 };
  for (const row of controlEvents) {
    if (row.kind === "impression") controlStats.impressions = row._count._all;
    else if (row.kind === "conversion") controlStats.conversions = row._count._all;
  }

  const variants = page.variants.map((v) => ({
    id: v.id,
    label: v.label,
    weight: v.weight,
    publishedAt: v.publishedAt?.toISOString() ?? null,
    createdAt: v.createdAt.toISOString(),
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
