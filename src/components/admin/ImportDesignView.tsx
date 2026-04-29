import { DefaultTemplate } from "@payloadcms/next/templates";
import type {
  AdminViewProps,
  PayloadRequest,
  VisibleEntities,
} from "payload";
import { ImportDesignForm } from "@/app/(app)/studio/import/import-form";

function isHidden(hidden: unknown, user: unknown) {
  if (typeof hidden === "function") {
    try {
      return Boolean((hidden as (args: { user: unknown }) => boolean)({ user }));
    } catch {
      return true;
    }
  }

  return Boolean(hidden);
}

function getVisibleEntities({ req }: { req: PayloadRequest }): VisibleEntities {
  return {
    collections: req.payload.config.collections
      .map(({ slug, admin }) =>
        isHidden(admin?.hidden, req.user ?? null) ? null : slug
      )
      .filter(Boolean),
    globals: req.payload.config.globals
      .map(({ slug, admin }) =>
        isHidden(admin?.hidden, req.user ?? null) ? null : slug
      )
      .filter(Boolean),
  } as VisibleEntities;
}

export async function ImportDesignView({
  initPageResult,
  params,
  searchParams,
}: AdminViewProps) {
  const { req } = initPageResult;
  const visibleEntities = getVisibleEntities({ req });

  return (
    <DefaultTemplate
      i18n={req.i18n}
      params={params}
      payload={req.payload}
      permissions={initPageResult.permissions}
      searchParams={searchParams}
      user={req.user ?? undefined}
      visibleEntities={visibleEntities}
    >
      <main
        style={{
          margin: "0 auto",
          maxWidth: 760,
          padding: "32px 24px 56px",
        }}
      >
        <div
          style={{
            color: "var(--theme-elevation-500)",
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: "0.08em",
            marginBottom: 10,
            textTransform: "uppercase",
          }}
        >
          Design intake
        </div>
        <h1
          style={{
            color: "var(--theme-elevation-900)",
            fontSize: 32,
            lineHeight: 1.1,
            margin: "0 0 10px",
          }}
        >
          Import Design
        </h1>
        <p
          style={{
            color: "var(--theme-elevation-600)",
            fontSize: 15,
            lineHeight: 1.55,
            margin: "0 0 28px",
            maxWidth: 680,
          }}
        >
          Bring in Stitch HTML/CSS, fetch a Stitch screen through MCP, use Figma
          layer data, or upload a screenshot. The importer tries to compose
          editable CarDoor blocks first and only uses element containers for
          complex regions that need manual refinement.
        </p>
        <ImportDesignForm
          apiEndpoint="/api/import-design"
          cancelHref="/admin/collections/pages"
        />
      </main>
    </DefaultTemplate>
  );
}

export default ImportDesignView;
