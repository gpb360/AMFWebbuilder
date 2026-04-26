/**
 * Legacy Prisma migration entrypoint.
 *
 * Prisma has been removed from this branch and no local prisma/dev.db was found
 * during the Payload CMS migration. Keep this script as a safe signpost so
 * accidental runs do not fail TypeScript or imply Prisma is still active.
 */
async function main() {
  console.log(
    [
      "Prisma is not configured on this Payload branch.",
      "Use scripts/restore-poc-home.ts to restore the POC home content.",
      "If a Prisma dev.db appears later, migrate it from the preserved non-Payload branch first.",
    ].join("\n")
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
