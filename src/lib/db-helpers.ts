import { getPayloadClient } from "./payload";

export async function findPageBySlug(
  slug: string,
  options: { draft?: boolean } = {}
) {
  const payload = await getPayloadClient();
  const result = await payload.find({
    collection: "pages",
    draft: options.draft ?? true,
    where: { slug: { equals: slug } },
    limit: 1,
  });
  return result.docs[0] ?? null;
}

export async function getEventStatsByVariants(
  variantIds: string[]
): Promise<Record<string, { impressions: number; conversions: number }>> {
  const stats: Record<string, { impressions: number; conversions: number }> =
    {};
  for (const id of variantIds) stats[id] = { impressions: 0, conversions: 0 };
  if (variantIds.length === 0) return stats;

  const payload = await getPayloadClient();
  const pool = payload.db.pool;
  const placeholders = variantIds.map((_, i) => `$${i + 1}`).join(",");
  const { rows } = await pool.query(
    `SELECT variant_id, kind, COUNT(*)::int as count
     FROM events
     WHERE variant_id IN (${placeholders})
     GROUP BY variant_id, kind`,
    variantIds
  );
  for (const row of rows) {
    if (row.variant_id && stats[row.variant_id]) {
      if (row.kind === "impression") stats[row.variant_id].impressions = row.count;
      else if (row.kind === "conversion")
        stats[row.variant_id].conversions = row.count;
    }
  }
  return stats;
}

export async function getControlEventStats(
  pageSlug: string
): Promise<{ impressions: number; conversions: number }> {
  const payload = await getPayloadClient();
  const pool = payload.db.pool;
  const { rows } = await pool.query(
    `SELECT kind, COUNT(*)::int as count
     FROM events
     WHERE page_slug = $1 AND variant_id IS NULL
     GROUP BY kind`,
    [pageSlug]
  );
  const stats = { impressions: 0, conversions: 0 };
  for (const row of rows) {
    if (row.kind === "impression") stats.impressions = row.count;
    else if (row.kind === "conversion") stats.conversions = row.count;
  }
  return stats;
}

export async function promoteVariantToPage(
  slug: string,
  variantId: string
): Promise<void> {
  const payload = await getPayloadClient();
  const page = await findPageBySlug(slug);
  if (!page) throw new Error("Page not found");

  const variant = await payload.findByID({
    collection: "variants",
    id: variantId,
    depth: 0,
  });
  const variantPageId =
    typeof variant.page === "string" ? variant.page : variant.page.id;
  if (variantPageId !== page.id) throw new Error("Variant not found");

  await payload.update({
    collection: "pages",
    id: page.id,
    data: {
      publishedData: variant.content,
      draftData: variant.content,
      puckData: variant.content,
      publishedAt: new Date().toISOString(),
      _status: "published",
    },
    draft: false,
  });

  await payload.delete({
    collection: "variants",
    where: { page: { equals: page.id } },
  });

  const pool = payload.db.pool;
  await pool.query(`DELETE FROM events WHERE page_slug = $1`, [slug]);
}
