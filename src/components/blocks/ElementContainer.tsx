import {
  buildElementContainerSrcDoc,
  sanitizeImportedCss,
  sanitizeImportedHtml,
} from "@/lib/imported-html";

export type ElementContainerProps = {
  label: string;
  html: string;
  css?: string;
  notes?: string;
  maxWidth: number;
  height: number;
  paddingY: number;
  background: string;
  radius: number;
};

export function ElementContainer({
  label,
  html,
  css,
  notes: _notes,
  maxWidth,
  height,
  paddingY,
  background,
  radius,
}: ElementContainerProps) {
  const safeLabel =
    typeof label === "string" && label.trim() ? label : "Imported design element";
  const safeHtml = sanitizeImportedHtml(typeof html === "string" ? html : "");
  const safeCss = sanitizeImportedCss(typeof css === "string" ? css : "");
  const safeBackground = typeof background === "string" ? background : "";
  const safeMaxWidth = Number.isFinite(maxWidth) ? maxWidth : 0;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 520;
  const safePaddingY = Number.isFinite(paddingY) ? paddingY : 32;
  const safeRadius = Number.isFinite(radius) ? radius : 0;
  const srcDoc = buildElementContainerSrcDoc({
    html: safeHtml,
    css: safeCss,
    label: safeLabel,
  });

  return (
    <section
      className="block element-container-block"
      style={{
        background: safeBackground || "transparent",
        paddingBottom: `${safePaddingY}px`,
        paddingTop: `${safePaddingY}px`,
      }}
    >
      <div
        className="container"
        style={{
          maxWidth: safeMaxWidth > 0 ? `${safeMaxWidth}px` : undefined,
        }}
      >
        {safeHtml ? (
          <iframe
            title={safeLabel}
            sandbox=""
            srcDoc={srcDoc}
            style={{
              background: "transparent",
              border: 0,
              borderRadius: `${safeRadius}px`,
              display: "block",
              height: `${safeHeight}px`,
              overflow: "hidden",
              width: "100%",
            }}
          />
        ) : (
          <div
            style={{
              border: "1px dashed var(--outline-variant)",
              borderRadius: "var(--radius-lg)",
              color: "var(--on-surface-variant)",
              padding: 32,
              textAlign: "center",
            }}
          >
            Empty imported element. Paste HTML in the side panel.
          </div>
        )}
      </div>
    </section>
  );
}
