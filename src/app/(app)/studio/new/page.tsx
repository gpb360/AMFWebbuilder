import { NewPageForm } from "./new-page-form";

export default function NewPagePage() {
  return (
    <main style={{ maxWidth: 480, margin: "80px auto", padding: "0 24px" }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Create a new page</h1>
      <p style={{ color: "var(--on-surface-variant)", marginBottom: 28 }}>
        Pick a URL slug and a title. You&apos;ll land in the editor with a
        blank page ready to build.
      </p>
      <NewPageForm />
    </main>
  );
}
