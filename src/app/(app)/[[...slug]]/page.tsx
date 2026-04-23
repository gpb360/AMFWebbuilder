import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import type { Data } from "@puckeditor/core";
import { prisma } from "@/lib/db";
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

/**
 * Resolves what to actually render: the bucketed variant if any are
 * published, otherwise the page's publishedData. Returns null if the page
 * has nothing live at all. Centralized here so generateMetadata and the
 * default export agree on what the visitor sees.
 */
async function resolveServed(pageSlug: string): Promise<{
  pageTitle: string;
  data: Data | null;
  seo: PageSeo | null;
  variantId: string | null;
  bucketKey: string;
  experimentActive: boolean;
} | null> {
  const page = await prisma.page.findUnique({
    where: { slug: pageSlug },
    include: {
      variants: {
        select: { id: true, weight: true, publishedAt: true, content: true },
      },
    },
  });
  if (!page) return null;

  const cookieStore = await cookies();
  const bucketKey = cookieStore.get(AB_COOKIE_NAME)?.value ?? "anonymous";

  const eligible: BucketableVariant[] = page.variants.map((v) => ({
    id: v.id,
    weight: v.weight,
    publishedAt: v.publishedAt,
  }));
  const experimentActive = hasActiveExperiment(eligible);
  const picked = pickVariant(pageSlug, bucketKey, eligible);

  let served: Data | null = null;
  let variantId: string | null = null;
  let seo: PageSeo | null = page.seo ? (JSON.parse(page.seo) as PageSeo) : null;

  if (picked) {
    const variantRow = page.variants.find((v) => v.id === picked.id);
    if (variantRow) {
      try {
        served = JSON.parse(variantRow.content) as Data;
        variantId = picked.id;
        // Variant may carry its own SEO root props — use them if present.
        const vSeo = extractSeoFromData(served);
        if (vSeo) seo = vSeo;
      } catch {
        served = null;
      }
    }
  }

  // Fall through to publishedData when:
  //   - bucketing chose Control (picked === null while experimentActive), OR
  //   - there's no active experiment at all, OR
  //   - the picked variant's content was corrupt
  if (!served && page.publishedData) {
    try {
      served = JSON.parse(page.publishedData) as Data;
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

/**
 * Fire-and-forget impression logger. Swallows errors — the visitor should
 * never see a 500 because our analytics table went down.
 *
 * variantId=null means the bucket landed on Control (page.publishedData).
 */
function logImpression(
  pageSlug: string,
  variantId: string | null,
  bucketKey: string
): void {
  prisma.event
    .create({
      data: {
        pageSlug,
        variantId,
        bucketKey,
        kind: "impression",
      },
    })
    .catch(() => {
      /* never block render */
    });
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

  // Log an impression for every visitor touching a page with an active
  // experiment — including those bucketed into Control (variantId=null).
  if (served.experimentActive) {
    logImpression(pageSlug, served.variantId, served.bucketKey);
  }

  return (
    <div
      // Data attributes let the client-side click tracker attribute a
      // conversion to the right variant (or Control) without needing
      // cookie access. When experimentActive is true and variantId is
      // empty, the tracker still fires — control needs its conversions
      // counted too.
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
