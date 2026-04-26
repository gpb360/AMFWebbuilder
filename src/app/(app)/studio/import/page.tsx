import { ImportDesignForm } from "./import-form";

export default function ImportDesignPage() {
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
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Import Design</h1>
      <p style={{ color: "var(--on-surface-variant)", marginBottom: 28 }}>
        Start with Stitch HTML/CSS paste or bring in a Figma frame URL. We
        translate the design source into editable CarDoor blocks where the
        structure is obvious, then wrap complex regions in safe draggable
        element containers instead of flattening them into screenshots.
      </p>
      <ImportDesignForm />
    </main>
  );
}
