import { puckConfig } from "@/lib/puck-config";

export const dynamic = "force-static";

// Block labels that are layout containers (slot-based). We can't render them
// standalone because their slot fields are empty arrays at default — Puck
// normally converts those into render functions at edit time. Show a
// placeholder card so designers still see them in the gallery.
const CONTAINER_BLOCKS = new Set(["Section", "Columns", "Grid"]);

export default function BlockGallery() {
  const entries = Object.entries(puckConfig.components ?? {});

  return (
    <main>
      <div className="gallery-head">
        <h1>Block gallery</h1>
        <p>
          Every registered design block rendered with its default props. Use this
          to visually diff against the Figma source of truth before shipping a
          block change. Container blocks are shown as placeholders — they only
          render meaningfully with nested children.
        </p>
      </div>

      {entries.map(([name, def]) => {
        const fieldNames = Object.keys(def.fields ?? {}).join(", ");

        if (CONTAINER_BLOCKS.has(name)) {
          return (
            <section key={name} className="gallery-block">
              <div className="gallery-label">
                {name} · {fieldNames} · layout container
              </div>
              <div
                style={{
                  margin: "24px auto 48px",
                  maxWidth: 1180,
                  padding: "48px 24px",
                  border: "2px dashed var(--outline-variant)",
                  borderRadius: "var(--radius-lg)",
                  textAlign: "center",
                  color: "var(--on-surface-variant)",
                  fontSize: 14,
                }}
              >
                <strong style={{ display: "block", marginBottom: 8 }}>
                  {name} container
                </strong>
                Drop blocks inside this container in the studio editor.
              </div>
            </section>
          );
        }

        const Render = def.render as (props: unknown) => React.JSX.Element;
        const props = def.defaultProps ?? {};
        return (
          <section key={name} className="gallery-block">
            <div className="gallery-label">
              {name} · {fieldNames}
            </div>
            <Render {...(props as any)} />
          </section>
        );
      })}
    </main>
  );
}
