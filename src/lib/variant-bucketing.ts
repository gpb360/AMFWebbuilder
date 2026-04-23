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
 * Picks a variant for this visitor using Philosophy B:
 *
 *   - The page's own publishedData (the "Control") is always an implicit
 *     participant in the bucketing.
 *   - Variant weights are the percentage of traffic each one gets.
 *   - Control absorbs the leftover weight (100 - sum of variant weights).
 *   - When control is picked, this returns null — caller serves publishedData.
 *
 * Examples:
 *   variants = []                                → returns null (no experiment)
 *   variants = [B:50]                            → 50% B, 50% control
 *   variants = [B:30, C:30]                      → 30/30/40 (B/C/control)
 *   variants = [B:50, C:50]                      → 50% B, 50% C, 0% control
 *   variants = [B:80, C:80]                      → ~50% B, ~50% C (control starved)
 *
 * Deterministic: same `bucketKey + slug` → same pick across requests.
 */
export function pickVariant(
  slug: string,
  bucketKey: string,
  variants: BucketableVariant[]
): BucketableVariant | null {
  const eligible = variants.filter((v) => v.publishedAt && v.weight > 0);
  if (eligible.length === 0) return null;

  // Stable ordering — cuids are lexicographic-time-sortable.
  const sorted = [...eligible].sort((a, b) => (a.id < b.id ? -1 : 1));
  const variantWeight = sorted.reduce((sum, v) => sum + v.weight, 0);
  // Control absorbs leftover up to 100. If variants over-sum (e.g. 80+80),
  // we keep their raw proportions and control gets 0.
  const controlWeight = Math.max(0, 100 - variantWeight);
  const totalWeight = variantWeight + controlWeight;
  if (totalWeight <= 0) return null;

  const hash = fnv1a(`${bucketKey}|${slug}`);
  const pos = hash % totalWeight;

  let cursor = 0;
  for (const v of sorted) {
    cursor += v.weight;
    if (pos < cursor) return v;
  }
  // Fell past all variants → control was picked.
  return null;
}

/**
 * Returns whether a page currently has an active experiment running —
 * i.e., at least one variant is live with weight > 0. Used by the render
 * path to decide whether to log control impressions.
 */
export function hasActiveExperiment(variants: BucketableVariant[]): boolean {
  return variants.some((v) => v.publishedAt && v.weight > 0);
}

/**
 * Computes the implicit Control weight for display purposes (dashboard).
 */
export function controlWeight(variants: BucketableVariant[]): number {
  const sum = variants
    .filter((v) => v.publishedAt && v.weight > 0)
    .reduce((s, v) => s + v.weight, 0);
  return Math.max(0, 100 - sum);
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
