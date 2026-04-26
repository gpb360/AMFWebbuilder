import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import type { Data } from "@puckeditor/core";
import { getPayloadClient } from "@/lib/payload";
import { findPageBySlug } from "@/lib/db-helpers";
import { PageRenderer } from "@/components/PageRenderer";
import { AbClickTracker } from "@/components/AbClickTracker";
import type { PageSeo } from "@/lib/seo-types";
import {
  AB_COOKIE_NAME,
  pickVariant,
  hasActiveExperiment,
  type BucketableVariant,
} from "@/lib/variant-bucketing";

export const dynamic = "force-dynamic";

function slugFromParams(slug?: string[]): string {
  return slug?.join("/") || "home";
}

async function resolveServed(pageSlug: string): Promise<{
  pageTitle: string;
  data: Data | null;
  seo: PageSeo | null;
  variantId: string | null;
  bucketKey: string;
  experimentActive: boolean;
} | null> {
  const page = await findPageBySlug(pageSlug, { draft: false });
  if (!page) return null;

  const payload = await getPayloadClient();
  const variantsResult = await payload.find({
    collection: "variants",
    where: { page: { equals: page.id } },
    sort: "createdAt",
    depth: 0,
    limit: 100,
  });
  const pageVariants = variantsResult.docs;

  const cookieStore = await cookies();
  const bucketKey = cookieStore.get(AB_COOKIE_NAME)?.value ?? "anonymous";

  const eligible: BucketableVariant[] = pageVariants.map((v: any) => ({
    id: v.id,
    weight: v.weight,
    publishedAt: v.publishedAt,
  }));
  const experimentActive = hasActiveExperiment(eligible);
  const picked = pickVariant(pageSlug, bucketKey, eligible);

  let served: Data | null = null;
  let variantId: string | null = null;
  let seo: PageSeo | null = coercePageSeo(page.seo);

  if (picked) {
    const variantRow = pageVariants.find((v: any) => v.id === picked.id);
    if (variantRow) {
      try {
        served = variantRow.content as Data;
        variantId = picked.id;
        const vSeo = extractSeoFromData(served);
        if (vSeo) seo = vSeo;
      } catch {
        served = null;
      }
    }
  }

  if (!served && page.puckData) {
    try {
      served = page.puckData as Data;
    } catch {
      served = null;
    }
  }

  if (!served && page.publishedData) {
    try {
      served = page.publishedData as Data;
    } catch {
      served = null;
    }
  }

  return {
    pageTitle: page.title,
    data: served,
    seo,
    variantId,
    bucketKey,
    experimentActive,
  };
}

function extractSeoFromData(data: Data): PageSeo | null {
  const root = (data as { root?: { props?: Record<string, unknown> } }).root;
  const p = root?.props ?? {};
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
  const bool = (v: unknown) => (typeof v === "boolean" ? v : undefined);
  const seo: PageSeo = {
    title: str(p.seoTitle),
    description: str(p.seoDescription),
    ogImage: str(p.seoOgImage),
    canonicalUrl: str(p.seoCanonical),
    noindex: bool(p.seoNoindex),
  };
  const hasData = Object.values(seo).some(
    (v) => v !== undefined && v !== "" && v !== false
  );
  return hasData ? seo : null;
}

function coercePageSeo(value: unknown): PageSeo | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const record = value as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
  const bool = (v: unknown) => (typeof v === "boolean" ? v : undefined);
  const keywords = Array.isArray(record.keywords)
    ? record.keywords.filter((keyword): keyword is string => typeof keyword === "string")
    : undefined;

  const seo: PageSeo = {
    title: str(record.title),
    description: str(record.description),
    ogImage: str(record.ogImage),
    canonicalUrl: str(record.canonicalUrl),
    noindex: bool(record.noindex),
    keywords,
  };
  const hasData = Object.values(seo).some(
    (v) =>
      v !== undefined &&
      v !== "" &&
      v !== false &&
      (!Array.isArray(v) || v.length > 0)
  );
  return hasData ? seo : null;
}

async function logImpression(
  pageSlug: string,
  variantId: string | null,
  bucketKey: string
): Promise<void> {
  try {
    const payload = await getPayloadClient();
    await payload.create({
      collection: "events",
      data: {
        variant: variantId,
        pageSlug,
        kind: "impression",
        bucketKey,
      },
    });
  } catch {
    /* never block render */
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pageSlug = slugFromParams(slug);

  const served = await resolveServed(pageSlug);
  if (!served) return {};

  const seo = served.seo;
  const title = seo?.title?.trim() || served.pageTitle;
  const description = seo?.description?.trim() || undefined;
  const ogImage = seo?.ogImage?.trim() || undefined;
  const canonical = seo?.canonicalUrl?.trim() || undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    alternates: canonical ? { canonical } : undefined,
    robots: seo?.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function PublicPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const pageSlug = slugFromParams(slug);

  const served = await resolveServed(pageSlug);
  if (!served || !served.data) notFound();

  if (served.experimentActive) {
    logImpression(pageSlug, served.variantId, served.bucketKey);
  }

  return (
    <div
      data-ab-variant={served.variantId ?? ""}
      data-ab-slug={pageSlug}
      data-ab-active={served.experimentActive ? "true" : "false"}
    >
      {served.experimentActive && (
        <AbClickTracker
          variantId={served.variantId}
          pageSlug={pageSlug}
        />
      )}
      <PageRenderer data={served.data} />
    </div>
  );
}
