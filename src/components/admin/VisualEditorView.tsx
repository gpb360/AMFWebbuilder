import type { Data } from "@puckeditor/core";
import { DefaultTemplate } from "@payloadcms/next/templates";
import type {
  AdminViewProps,
  PayloadRequest,
  VisibleEntities,
} from "payload";
import type { ReactNode } from "react";
import { mapPayloadFieldsToRootProps } from "@delmaredigital/payload-puck/api";
import { VisualEditorClient } from "@/components/admin/VisualEditorClient";
import { getDefaultPropsForComponent } from "@/lib/editor-default-props";

type CustomPuckConfig = {
  puck?: {
    editorStylesheets?: string[];
  };
};

type JsonObject = Record<string, unknown>;
type PuckItem = JsonObject & {
  props: JsonObject;
  type: string;
};

function neutralizeEditorStylesheets(stylesheets: string[] | undefined) {
  return stylesheets?.map((stylesheet) =>
    stylesheet === "/api/puck/styles" ? "/api/editor/styles" : stylesheet
  );
}

function isObject(value: unknown): value is JsonObject {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isPuckItem(value: unknown): value is PuckItem {
  return isObject(value) && typeof value.type === "string";
}

function mergeDefaults(defaults: unknown, value: unknown): unknown {
  if (Array.isArray(defaults) || Array.isArray(value)) {
    return value === undefined ? defaults : value;
  }

  if (isObject(defaults) && isObject(value)) {
    return Object.entries(defaults).reduce<JsonObject>(
      (merged, [key, defaultValue]) => {
        const nextValue = value[key];
        merged[key] =
          nextValue === undefined
            ? defaultValue
            : mergeDefaults(defaultValue, nextValue);
        return merged;
      },
      { ...value }
    );
  }

  return value === undefined ? defaults : value;
}

function hydrateValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => (isPuckItem(item) ? hydratePuckItem(item) : item));
  }

  if (isObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, hydrateValue(nested)])
    );
  }

  return value;
}

function hydratePuckItem(item: PuckItem): PuckItem {
  const defaultProps = getDefaultPropsForComponent(item.type);
  const props = mergeDefaults(defaultProps, item.props ?? {}) as JsonObject;

  return {
    ...item,
    props: Object.fromEntries(
      Object.entries(props).map(([key, value]) => [key, hydrateValue(value)])
    ),
  };
}

function hydrateDataDefaults(data: Data): Data {
  return {
    ...data,
    content: Array.isArray(data.content)
      ? data.content.map((item) =>
          isPuckItem(item) ? hydratePuckItem(item) : item
        )
      : data.content,
  };
}

function EmptyState({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "error";
}) {
  return (
    <div
      style={{
        alignItems: "center",
        color:
          tone === "error"
            ? "var(--theme-error-500)"
            : "var(--theme-elevation-500)",
        display: "flex",
        height: "50vh",
        justifyContent: "center",
      }}
    >
      <p>{children}</p>
    </div>
  );
}

function resolveRouteParts(params: unknown) {
  const value = params as
    | {
        collection?: string;
        id?: string;
        segments?: string[];
      }
    | undefined;
  const segments = Array.isArray(value?.segments) ? value.segments : [];
  return {
    collection: value?.collection ?? segments[1] ?? "pages",
    id: value?.id ?? segments[2],
  };
}

function isHidden(
  hidden: unknown,
  user: unknown
) {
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

export async function VisualEditorView({
  initPageResult,
  params,
  searchParams,
}: AdminViewProps) {
  const { req } = initPageResult;
  const { payload } = req;
  const resolvedParams = await params;
  const { collection, id } = resolveRouteParts(resolvedParams);
  const visibleEntities = getVisibleEntities({ req });

  const templateProps = {
    i18n: req.i18n,
    params,
    payload,
    permissions: initPageResult.permissions,
    searchParams,
    user: req.user ?? undefined,
    visibleEntities,
  };

  if (collection !== "pages") {
    return (
      <DefaultTemplate {...templateProps}>
        <EmptyState tone="error">
          This visual editor is only enabled for Pages.
        </EmptyState>
      </DefaultTemplate>
    );
  }

  if (!id) {
    return (
      <DefaultTemplate {...templateProps}>
        <EmptyState>
          No page ID provided. Please open the editor from a page.
        </EmptyState>
      </DefaultTemplate>
    );
  }

  const adminRoute = payload.config.routes?.admin || "/admin";
  const custom = payload.config.custom as CustomPuckConfig | undefined;
  const editorStylesheets = neutralizeEditorStylesheets(
    custom?.puck?.editorStylesheets
  );
  let page = null;
  let error: string | null = null;

  try {
    page = await payload.findByID({
      collection: "pages",
      id,
      draft: true,
      depth: 0,
      req,
      overrideAccess: false,
    });
  } catch (err) {
    console.error("[VisualEditorView] Error fetching page:", err);
    error = err instanceof Error ? err.message : "Failed to load page";
  }

  if (error || !page) {
    return (
      <DefaultTemplate {...templateProps}>
        <EmptyState tone="error">{error || "Page not found."}</EmptyState>
      </DefaultTemplate>
    );
  }

  const baseData =
    ((page.puckData ?? page.draftData) as Data | null | undefined) ?? {
      content: [],
      root: { props: {} },
    };
  const hydratedBaseData = hydrateDataDefaults(baseData);
  const syncedRootProps = mapPayloadFieldsToRootProps(
    page as unknown as Record<string, unknown>
  );
  const initialData: Data = {
    ...hydratedBaseData,
    root: {
      ...hydratedBaseData.root,
      props: {
        ...hydratedBaseData.root?.props,
        ...syncedRootProps,
      },
    },
  };

  return (
    <DefaultTemplate {...templateProps}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "calc(100vh - 60px)",
        }}
      >
        <VisualEditorClient
          pageId={id}
          pageTitle={page.title || "Untitled"}
          pageSlug={page.slug || ""}
          initialData={initialData}
          initialStatus={page._status ?? undefined}
          backUrl={`${adminRoute}/collections/pages/${id}`}
          editorStylesheets={editorStylesheets}
        />
      </div>
    </DefaultTemplate>
  );
}

export default VisualEditorView;
