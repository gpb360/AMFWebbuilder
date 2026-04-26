"use client";

import { useEffect, useState } from "react";

type EditorLinkProps = {
  id?: string | number | null;
  collectionSlug?: string;
  editorPathPattern?: string;
  label?: string;
  iconOnly?: boolean;
};

type VisualEditorFieldProps = {
  field?: {
    custom?: EditorLinkProps;
  };
  doc?: {
    id?: string | number | null;
  };
  documentID?: string | number | null;
  id?: string | number | null;
};

type VisualEditorCellProps = VisualEditorFieldProps & {
  rowData?: {
    id?: string | number | null;
  };
  collectionSlug?: string;
};

const DEFAULT_COLLECTION = "pages";
const DEFAULT_PATTERN = "/admin/editor/pages/{id}";
const DEFAULT_LABEL = "Visual Editor";

export function VisualEditorButton({
  doc,
  documentID,
  field,
  id: propId,
}: VisualEditorFieldProps) {
  const [routeId, setRouteId] = useState<string | null>(null);
  const custom = field?.custom ?? {};
  const id = doc?.id ?? documentID ?? propId ?? routeId;

  useEffect(() => {
    setRouteId(getDocumentIdFromPath(window.location.pathname));
  }, []);

  if (!id) return null;

  return (
    <div style={{ marginBottom: "1rem" }}>
      <VisualEditorLink
        id={id}
        collectionSlug={custom.collectionSlug ?? DEFAULT_COLLECTION}
        editorPathPattern={custom.editorPathPattern}
        label={custom.label}
        iconOnly={custom.iconOnly}
      />
    </div>
  );
}

export function VisualEditorCell({
  rowData,
  field,
  collectionSlug,
}: VisualEditorCellProps) {
  const custom = field?.custom ?? {};
  const id = rowData?.id;

  if (!id) return null;

  return (
    <VisualEditorLink
      id={id}
      collectionSlug={
        custom.collectionSlug ?? collectionSlug ?? DEFAULT_COLLECTION
      }
      editorPathPattern={custom.editorPathPattern}
      label={custom.label}
      iconOnly={custom.iconOnly}
      compact
    />
  );
}

function VisualEditorLink({
  id,
  collectionSlug = DEFAULT_COLLECTION,
  editorPathPattern = DEFAULT_PATTERN,
  label = DEFAULT_LABEL,
  iconOnly = false,
  compact = false,
}: EditorLinkProps & { compact?: boolean }) {
  const href = editorPathPattern
    .replace("{id}", String(id))
    .replace("{collection}", collectionSlug)
    .replace("{collectionSlug}", collectionSlug);

  return (
    <a
      href={href}
      onClick={(event) => event.stopPropagation()}
      style={{
        alignItems: "center",
        backgroundColor: compact
          ? "#006860"
          : "var(--theme-success-500, #006860)",
        borderRadius: compact ? 6 : 8,
        color: "#fff",
        display: "inline-flex",
        fontSize: compact ? 12 : 14,
        fontWeight: 700,
        gap: 6,
        justifyContent: "center",
        lineHeight: 1,
        padding: iconOnly ? "8px" : compact ? "7px 10px" : "10px 14px",
        textDecoration: "none",
        whiteSpace: "nowrap",
      }}
      title={iconOnly ? label : undefined}
    >
      <EditorIcon size={compact ? 14 : 17} />
      {iconOnly ? null : <span>{label}</span>}
    </a>
  );
}

function getDocumentIdFromPath(pathname: string): string | null {
  const parts = pathname.split("/").filter(Boolean);
  const collectionsIndex = parts.indexOf("collections");
  const maybeId =
    collectionsIndex >= 0 ? parts[collectionsIndex + 2] : parts.at(-1);

  if (!maybeId || maybeId === "create" || maybeId === "versions") {
    return null;
  }

  return decodeURIComponent(maybeId);
}

function EditorIcon({ size }: { size: number }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width={size}
    >
      <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.4 2.6a2.1 2.1 0 1 1 3 3L12 15l-4 1 1-4Z" />
    </svg>
  );
}
