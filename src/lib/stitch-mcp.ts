import { execFile } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export type StitchScreenCode = {
  projectId: string;
  screenId: string;
  html: string;
};

type StitchMcpCliResponse = {
  success?: boolean;
  error?: string;
  projectId?: string;
  screenId?: string;
  html?: string | null;
  htmlContent?: string | null;
  code?: string | null;
  htmlCode?: StitchHtmlCode;
  screen?: {
    htmlCode?: StitchHtmlCode;
  };
};

type StitchHtmlCode = {
  downloadUrl?: string | null;
};

export function parseStitchReference(input: string): {
  projectId?: string;
  screenId?: string;
} {
  const value = input.trim();
  if (!value) return {};

  try {
    const url = new URL(value);
    const projectId =
      url.searchParams.get("projectId") ??
      url.searchParams.get("project") ??
      findSegmentAfter(url.pathname, ["projects", "project"]);
    const screenId =
      url.searchParams.get("screenId") ??
      url.searchParams.get("screen") ??
      findSegmentAfter(url.pathname, ["screens", "screen"]);

    return {
      projectId: projectId
        ? normalizeStitchResourceId(projectId, "projects")
        : undefined,
      screenId: screenId
        ? normalizeStitchResourceId(screenId, "screens")
        : undefined,
    };
  } catch {
    return {
      projectId: normalizeStitchResourceId(value, "projects") || undefined,
      screenId: normalizeStitchResourceId(value, "screens") || undefined,
    };
  }
}

export async function fetchStitchScreenCode(params: {
  projectId: string;
  screenId: string;
}): Promise<StitchScreenCode> {
  const projectId = normalizeStitchResourceId(params.projectId, "projects");
  const screenId = normalizeStitchResourceId(params.screenId, "screens");

  if (!projectId || !screenId) {
    throw new Error("Stitch project ID and screen ID are required.");
  }

  const command = process.platform === "win32" ? "npm" : "npm";
  const payload = JSON.stringify({ projectId, screenId });
  const args = [
    "exec",
    "--yes",
    "--package",
    "@_davideast/stitch-mcp",
    "--",
    "stitch-mcp",
    "tool",
    "get_screen_code",
    "-d",
    payload,
    "-o",
    "json",
  ];
  const env = {
    ...process.env,
    GOOGLE_CLOUD_PROJECT:
      process.env.GOOGLE_CLOUD_PROJECT ?? projectId,
  };
  const cacheRoot = join(process.cwd(), ".cache", "stitch-mcp");
  const npmCacheDir = join(cacheRoot, "npm-cache");
  const npmTempDir = join(cacheRoot, "npm-tmp");
  const tempDir = join(
    cacheRoot,
    "runs",
    `cardoor-stitch-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
  const stitchEnv = {
    ...env,
    npm_config_cache: npmCacheDir,
    NPM_CONFIG_CACHE: npmCacheDir,
    npm_config_tmp: npmTempDir,
    TMP: npmTempDir,
    TEMP: npmTempDir,
  };

  try {
    await mkdir(tempDir, { recursive: true });
    await mkdir(npmCacheDir, { recursive: true });
    await mkdir(npmTempDir, { recursive: true });
    const scriptFile = join(tempDir, "stitch-fetch.ps1");
    const psCommand = `$json = ${quotePowerShellString(payload)}
${command} exec --yes --package '@_davideast/stitch-mcp' -- stitch-mcp tool get_screen_code -d $json -o json`;
    await writeFile(scriptFile, psCommand, "utf8");
    const { stdout, stderr } =
      process.platform === "win32"
        ? await execFileAsync(
            "pwsh.exe",
            [
              "-NoProfile",
              "-NonInteractive",
              "-ExecutionPolicy",
              "Bypass",
              "-File",
              scriptFile,
            ],
            {
              env: stitchEnv,
              cwd: process.cwd(),
              maxBuffer: 12 * 1024 * 1024,
              timeout: 120_000,
              windowsHide: true,
            }
          )
        : await execFileAsync(command, args, {
            env: stitchEnv,
            cwd: process.cwd(),
            maxBuffer: 12 * 1024 * 1024,
            timeout: 120_000,
            windowsHide: true,
          });
    const result = parseCliJson(
      [stdout, stderr].filter(Boolean).join("\n")
    ) as StitchMcpCliResponse;
    if (result.success === false) {
      throw new Error(result.error || "Stitch MCP could not fetch that screen.");
    }

    const html =
      firstNonEmpty(result.htmlContent, result.html, result.code) ??
      (await fetchStitchHtmlDownload(
        result.htmlCode?.downloadUrl ?? result.screen?.htmlCode?.downloadUrl
      ));

    if (!html) {
      throw new Error("Stitch MCP did not return HTML for that screen.");
    }

    return {
      projectId: result.projectId ?? projectId,
      screenId: result.screenId ?? screenId,
      html,
    };
  } catch (error) {
    throw new Error(toFriendlyStitchError(error));
  } finally {
    await rm(tempDir, { force: true, recursive: true }).catch(() => undefined);
  }
}

function quotePowerShellString(value: string) {
  return `'${value.replace(/'/g, "''")}'`;
}

function findSegmentAfter(pathname: string, names: string[]) {
  const segments = pathname.split("/").filter(Boolean);
  for (let i = 0; i < segments.length - 1; i += 1) {
    if (names.includes(segments[i].toLowerCase())) {
      return decodeURIComponent(segments[i + 1]);
    }
  }
  return null;
}

function normalizeStitchResourceId(
  value: string,
  resource: "projects" | "screens"
) {
  const trimmed = value.trim();
  if (!trimmed) return "";

  try {
    const url = new URL(trimmed);
    const fromQuery =
      resource === "projects"
        ? url.searchParams.get("projectId") ?? url.searchParams.get("project")
        : url.searchParams.get("screenId") ?? url.searchParams.get("screen");
    const fromPath = findSegmentAfter(url.pathname, [
      resource,
      resource.slice(0, -1),
    ]);

    return fromQuery ?? fromPath ?? trimmed;
  } catch {
    const match = trimmed.match(
      new RegExp(`${resource}/([^/?#\\s]+)`, "i")
    );
    return match?.[1] ? decodeURIComponent(match[1]) : trimmed;
  }
}

function firstNonEmpty(...values: Array<string | null | undefined>) {
  for (const value of values) {
    const text = value?.trim();
    if (text) return text;
  }
  return null;
}

async function fetchStitchHtmlDownload(url: string | null | undefined) {
  const downloadUrl = url?.trim();
  if (!downloadUrl) return null;

  const response = await fetch(downloadUrl);
  if (!response.ok) {
    throw new Error(`Stitch HTML download failed (${response.status}).`);
  }

  const html = (await response.text()).trim();
  if (!html) {
    throw new Error("Stitch HTML download returned empty HTML.");
  }

  return html;
}

function parseCliJson(stdout: string) {
  const text = stdout.trim();
  if (!text) throw new Error("Stitch MCP returned no output.");

  try {
    return JSON.parse(text);
  } catch {
    const jsonLine = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .reverse()
      .find((line) => line.startsWith("{") && line.endsWith("}"));
    if (jsonLine) return JSON.parse(jsonLine);

    const firstBrace = text.indexOf("{");
    const lastBrace = text.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(text.slice(firstBrace, lastBrace + 1));
    }
    throw new Error(
      `Stitch MCP output was not JSON. Output preview: ${text.slice(0, 180)}`
    );
  }
}

function toFriendlyStitchError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const maybeWithStderr = error as { stderr?: string; stdout?: string };
  const detail = [maybeWithStderr.stderr, maybeWithStderr.stdout, message]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  if (/auth|credential|login|permission|denied|gcloud/i.test(detail)) {
    return "Stitch MCP is installed, but authentication is not ready. Run `npx @_davideast/stitch-mcp init` or set `STITCH_API_KEY`, then retry.";
  }

  if (/ENOSPC|no space left|insufficient space/i.test(detail)) {
    return "Stitch MCP could not run because the local npm cache/temp drive is full. Free disk space or use the project-local Stitch cache, then retry.";
  }

  if (/timed out|timeout/i.test(detail)) {
    return "Stitch MCP timed out while fetching the screen. Check the project ID, screen ID, and network/auth setup.";
  }

  if (/invalid argument/i.test(detail)) {
    return "Stitch MCP rejected that screen reference. Paste the project ID and the short screen ID, or paste a Stitch URL that contains `/screens/<screen-id>`.";
  }

  return detail || "Could not fetch the Stitch screen through MCP.";
}
