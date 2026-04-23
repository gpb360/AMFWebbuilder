/**
 * Figma → CSS variables sync.
 *
 * Pulls local variables from a Figma file and writes them into
 * src/app/globals.css between the TOKENS:START / TOKENS:END markers.
 *
 * Usage:
 *   FIGMA_FILE_KEY=xxx FIGMA_TOKEN=yyy pnpm tokens:sync
 *
 * Designer workflow:
 *   1. Edit color / typography / radius variables in Figma.
 *   2. Run `pnpm tokens:sync`.
 *   3. Commit the updated globals.css.
 *   4. Every block re-skins automatically — no component changes required.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const FILE_KEY = process.env.FIGMA_FILE_KEY;
const TOKEN = process.env.FIGMA_TOKEN;

if (!FILE_KEY || !TOKEN) {
  console.error("Missing FIGMA_FILE_KEY or FIGMA_TOKEN in env.");
  console.error("Copy .env.example → .env and fill them in.");
  process.exit(1);
}

type FigmaRGBA = { r: number; g: number; b: number; a: number };
type FigmaValue =
  | { type: "COLOR"; value: FigmaRGBA }
  | { type: "FLOAT"; value: number }
  | { type: "STRING"; value: string }
  | { type: "BOOLEAN"; value: boolean };

type FigmaVariable = {
  id: string;
  name: string; // e.g. "color/primary", "radius/md"
  resolvedType: "COLOR" | "FLOAT" | "STRING" | "BOOLEAN";
  valuesByMode: Record<string, FigmaValue["value"]>;
};

type VariablesResponse = {
  meta: {
    variables: Record<string, FigmaVariable>;
    variableCollections: Record<
      string,
      { defaultModeId: string; name: string; modes: { modeId: string; name: string }[] }
    >;
  };
};

function rgbaToHex({ r, g, b, a }: FigmaRGBA) {
  const to = (n: number) => Math.round(n * 255).toString(16).padStart(2, "0");
  const hex = `#${to(r)}${to(g)}${to(b)}`;
  return a < 1 ? `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a.toFixed(3)})` : hex;
}

function toCssVarName(figmaName: string) {
  // "color/primary" → "--primary"
  // "radius/md"     → "--radius-md"
  const parts = figmaName.split("/").map((s) => s.trim().toLowerCase().replace(/\s+/g, "-"));
  const head = parts[0];
  const tail = parts.slice(1).join("-");

  if (head === "color" || head === "colors") return `--${tail}`;
  return `--${parts.join("-")}`;
}

function formatValue(v: FigmaVariable, modeId: string): string | null {
  const raw = v.valuesByMode[modeId];
  if (raw === undefined) return null;

  switch (v.resolvedType) {
    case "COLOR":
      return rgbaToHex(raw as FigmaRGBA);
    case "FLOAT": {
      const name = v.name.toLowerCase();
      if (name.includes("radius") || name.includes("spacing") || name.includes("size")) {
        return `${raw}px`;
      }
      return String(raw);
    }
    case "STRING":
      return String(raw);
    default:
      return null;
  }
}

async function main() {
  console.log(`Fetching variables from Figma file ${FILE_KEY}…`);

  const res = await fetch(
    `https://api.figma.com/v1/files/${FILE_KEY}/variables/local`,
    { headers: { "X-Figma-Token": TOKEN! } }
  );

  if (!res.ok) {
    console.error(`Figma API error: ${res.status} ${res.statusText}`);
    console.error(await res.text());
    process.exit(1);
  }

  const data = (await res.json()) as VariablesResponse;
  const { variables, variableCollections } = data.meta;

  const declarations: string[] = [];
  for (const v of Object.values(variables)) {
    const collection = variableCollections[Object.keys(variableCollections)[0]];
    const modeId = collection?.defaultModeId ?? Object.keys(v.valuesByMode)[0];
    const value = formatValue(v, modeId);
    if (!value) continue;
    declarations.push(`  ${toCssVarName(v.name)}: ${value};`);
  }

  if (declarations.length === 0) {
    console.error("No variables found in Figma file.");
    process.exit(1);
  }

  const cssPath = resolve(__dirname, "..", "src", "app", "globals.css");
  const current = readFileSync(cssPath, "utf8");

  const block = [
    "/* TOKENS:START */",
    ":root {",
    ...declarations,
    "}",
    "/* TOKENS:END */",
  ].join("\n");

  const next = current.replace(
    /\/\* TOKENS:START \*\/[\s\S]*?\/\* TOKENS:END \*\//,
    block
  );

  if (next === current) {
    console.error("Could not find TOKENS:START / TOKENS:END markers in globals.css");
    process.exit(1);
  }

  writeFileSync(cssPath, next);
  console.log(`Wrote ${declarations.length} tokens to globals.css`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
