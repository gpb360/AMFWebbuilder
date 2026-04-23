import { ImportFigmaForm } from "./import-form";

export default function ImportFromFigmaPage() {
  return (
    <main style={{ maxWidth: 560, margin: "80px auto", padding: "0 24px" }}>
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 10px",
          borderRadius: 999,
          background: "rgba(0, 104, 96, 0.1)",
          color: "var(--primary)",
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          marginBottom: 14,
        }}
      >
        New
      </div>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Import from Figma</h1>
      <p style={{ color: "var(--on-surface-variant)", marginBottom: 28 }}>
        Paste a Figma frame URL. We pull the design, hand the tree + a
        reference screenshot to Claude, and land you in the editor with
        real, editable CarDoor blocks — not dead screenshots. The original
        Figma image is pinned at the bottom so you can compare and refine.
      </p>
      <ImportFigmaForm />
    </main>
  );
}
