import { spawn } from "node:child_process";

/**
 * Thin wrapper around the `claude` CLI in "print" mode. Uses whatever
 * Claude Code subscription is logged in on the machine — no API key
 * required, no new npm dependency.
 *
 * Design goals:
 *   1. Pure text-in, text-out. Tool access is disallowed so the subprocess
 *      can't touch the repo or make network calls beyond its own inference.
 *   2. Never hangs forever — hard-kills on timeout.
 *   3. Handles both the JSON envelope shape and plain-text output, so
 *      older/newer Claude Code versions don't break the caller.
 */

type ClaudeCliEnvelope = {
  type?: string;
  subtype?: string;
  result?: string;
  is_error?: boolean;
  session_id?: string;
  model?: string;
};

export type ClaudeCliResult = {
  text: string;
  model: string;
};

const DEFAULT_DISALLOWED_TOOLS =
  "Bash,Edit,Write,NotebookEdit,WebFetch,WebSearch,Read,Grep,Glob";

export function callClaudeCli(
  prompt: string,
  opts: {
    model?: string;
    timeoutMs?: number;
    disallowedTools?: string;
  } = {}
): Promise<ClaudeCliResult> {
  const model = opts.model ?? "claude-sonnet-4-6";
  const timeoutMs = opts.timeoutMs ?? 120_000;
  const disallowedTools = opts.disallowedTools ?? DEFAULT_DISALLOWED_TOOLS;

  return new Promise((resolve, reject) => {
    const proc = spawn(
      "claude",
      [
        "-p",
        "--output-format",
        "json",
        "--model",
        model,
        "--disallowedTools",
        disallowedTools,
      ],
      {
        shell: process.platform === "win32",
        windowsHide: true,
      }
    );

    let stdout = "";
    let stderr = "";
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      proc.kill();
      reject(new Error(`claude CLI timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    proc.stdout.on("data", (d) => {
      stdout += d.toString();
    });
    proc.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    proc.on("error", (e) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(e);
    });
    proc.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (code !== 0) {
        return reject(
          new Error(
            `claude CLI exited with code ${code}${stderr ? `: ${stderr.trim().slice(0, 300)}` : ""}`
          )
        );
      }
      try {
        const env = JSON.parse(stdout) as ClaudeCliEnvelope;
        if (env.is_error || !env.result) {
          return reject(
            new Error(`claude CLI returned error envelope: ${stdout.slice(0, 300)}`)
          );
        }
        resolve({ text: env.result, model: env.model ?? model });
      } catch {
        // Not JSON — plain text fallback (older CLI versions).
        if (stdout.trim()) resolve({ text: stdout, model });
        else reject(new Error("claude CLI returned empty output"));
      }
    });

    proc.stdin.write(prompt);
    proc.stdin.end();
  });
}

/**
 * Strips markdown JSON fences from a Claude response and returns the bare JSON.
 * Claude sometimes wraps its JSON in ```json ... ``` even when asked not to.
 */
export function stripJsonFences(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fenced) return fenced[1].trim();
  return raw.trim();
}
