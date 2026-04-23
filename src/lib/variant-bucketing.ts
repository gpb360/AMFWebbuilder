/**
 * Deterministic A/B variant bucketing.
 *
 * Given a visitor's bucketKey (a random cookie) and a page's slug + the set
 * of published variants with weights, pick exactly one variant. Same inputs
 * always produce the same output — visitors see a consistent variant on
 * repeat visits without any server-side state.
 */

export const AB_COOKIE_NAME = "cardoor_ab_bucket";
export const AB_COOKIE_TTL_SECONDS = 60 * 60 * 24 * 365; // 1 year

export type BucketableVariant = {
  id: string;
  weight: number;
  publishedAt: Date | null;
};

/**
 * Fast 32-bit FNV-1a hash. Good enough for bucketing (not cryptographic).
 * Deterministic and identical across Node/Edge/Browser.
 */
function fnv1a(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    // Multiply by FNV prime (0x01000193) using imul-like math.
    hash = (hash + ((hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24))) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Picks a variant for this visitor. Returns null if there are no eligible
 * variants (caller should then fall back to Page.publishedData).
 *
 * - Only published variants with weight > 0 are eligible.
 * - Weights don't need to sum to 100; if they sum to less, the remaining
 *   traffic goes to the first variant (acts as implicit control).
 * - Deterministic: same `bucketKey + slug` → same variant, across requests,
 *   across server restarts.
 */
export function pickVariant(
  slug: string,
  bucketKey: string,
  variants: BucketableVariant[]
): BucketableVariant | null {
  const eligible = variants.filter((v) => v.publishedAt && v.weight > 0);
  if (eligible.length === 0) return null;

  // Sort by id for stable ordering — lexicographic since they're cuids.
  const sorted = [...eligible].sort((a, b) => (a.id < b.id ? -1 : 1));
  const totalWeight = sorted.reduce((sum, v) => sum + v.weight, 0);
  if (totalWeight <= 0) return null;

  // Hash "bucket|slug" so a visitor sees different variants on different
  // pages (independent experiments).
  const hash = fnv1a(`${bucketKey}|${slug}`);
  const pos = hash % totalWeight;

  let cursor = 0;
  for (const v of sorted) {
    cursor += v.weight;
    if (pos < cursor) return v;
  }
  // Shouldn't reach here if weights > 0, but be defensive.
  return sorted[0];
}

/**
 * Generates a new random bucket key. 128 bits of entropy encoded as base36
 * for a short-ish URL-safe cookie value (~25 chars).
 */
export function newBucketKey(): string {
  // 16 random bytes → 128 bits → base36
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const b of bytes) hex += b.toString(16).padStart(2, "0");
  return BigInt("0x" + hex).toString(36);
}
