import Link from "next/link";
import { getPayloadClient } from "@/lib/payload";
import { DeletePageButton } from "./page-actions";

export const dynamic = "force-dynamic";

export default async function StudioIndex() {
  const payload = await getPayloadClient();
  const result = await payload.find({
    collection: "pages",
    sort: "-updatedAt",
  });
  const pages = result.docs;

  return (
    <main style={{ maxWidth: 820, margin: "0 auto", padding: "40px 24px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          marginBottom: 8,
          flexWrap: "wrap",
        }}
      >
        <h1 style={{ fontSize: 28 }}>Studio</h1>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/studio/blocks" className="btn btn-ghost">
            Block gallery
          </Link>
          <Link
            href="/studio/import"
            className="btn btn-ghost"
            style={{
              color: "var(--primary)",
              boxShadow: "inset 0 0 0 1.5px var(--primary)",
            }}
          >
            Import from Figma
          </Link>
          <Link href="/studio/new" className="btn btn-primary">
            + New page
          </Link>
        </div>
      </div>
      <p style={{ color: "var(--on-surface-variant)", marginBottom: 28 }}>
        {pages.length === 0
          ? "No pages yet. Create your first one to start editing."
          : `${pages.length} page${pages.length === 1 ? "" : "s"}.`}
      </p>

      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {pages.map((p: any) => {
          const publicPath = p.slug === "home" ? "/" : `/${p.slug}`;
          return (
            <li
              key={p.slug}
              style={{
                padding: "18px 0",
                borderBottom: "1px solid var(--outline-variant)",
                display: "flex",
                alignItems: "center",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <div style={{ flex: 1, minWidth: 240 }}>
                <Link
                  href={`/studio/${p.slug}`}
                  style={{
                    textDecoration: "none",
                    color: "inherit",
                    display: "block",
                  }}
                >
                  <strong style={{ fontSize: 16 }}>{p.title}</strong>
                </Link>
                <div
                  style={{
                    fontSize: 13,
                    color: "var(--on-surface-variant)",
                    marginTop: 2,
                    fontFamily: "ui-monospace, monospace",
                  }}
                >
                  {publicPath}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: "var(--on-surface-dim)",
                    marginTop: 4,
                  }}
                >
                  {p.publishedAt ? (
                    <>
                      Published{" "}
                      {new Date(p.publishedAt).toLocaleString()}
                    </>
                  ) : (
                    <span style={{ color: "#a0620a" }}>Draft only · not yet live</span>
                  )}
                  {" · Last edit "}
                  {new Date(p.updatedAt).toLocaleString()}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {p.publishedAt && (
                  <a
                    href={publicPath}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-ghost"
                    style={{ fontSize: 12, padding: "6px 10px" }}
                  >
                    View ↗
                  </a>
                )}
                <Link
                  href={`/admin/editor/pages/${p.id}`}
                  className="btn btn-primary"
                  style={{ fontSize: 12, padding: "6px 14px" }}
                >
                  Edit in CMS
                </Link>
                <Link
                  href={`/studio/${p.slug}`}
                  className="btn btn-ghost"
                  style={{ fontSize: 12, padding: "6px 10px" }}
                  title="Temporary fallback while the CMS editor is stabilized"
                >
                  Legacy Studio
                </Link>
                <DeletePageButton slug={p.slug} title={p.title} />
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
