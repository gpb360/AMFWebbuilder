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
  const safeHtml = sanitizeImportedHtml(html);
  const safeCss = sanitizeImportedCss(css ?? "");
  const srcDoc = buildElementContainerSrcDoc({
    html: safeHtml,
    css: safeCss,
    label,
  });

  return (
    <section
      className="block element-container-block"
      style={{
        background: background || "transparent",
        paddingBottom: `${paddingY ?? 32}px`,
        paddingTop: `${paddingY ?? 32}px`,
      }}
    >
      <div
        className="container"
        style={{
          maxWidth: maxWidth > 0 ? `${maxWidth}px` : undefined,
        }}
      >
        {safeHtml ? (
          <iframe
            title={label || "Imported design element"}
            sandbox=""
            srcDoc={srcDoc}
            style={{
              background: "transparent",
              border: 0,
              borderRadius: `${radius ?? 0}px`,
              display: "block",
              height: `${height || 520}px`,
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
