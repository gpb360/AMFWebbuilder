"use client";

export default function ImportDesignNavLink() {
  return (
    <a
      href="/admin/import-design"
      style={{
        alignItems: "center",
        border: "1px solid var(--theme-elevation-150)",
        borderRadius: 8,
        color: "var(--theme-elevation-800)",
        display: "flex",
        fontSize: 13,
        fontWeight: 700,
        gap: 8,
        margin: "8px 12px",
        padding: "9px 10px",
        textDecoration: "none",
      }}
    >
      <span aria-hidden="true">+</span>
      <span>Import Design</span>
    </a>
  );
}
