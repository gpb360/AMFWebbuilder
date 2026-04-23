/**
 * Minimal HMAC-signed cookie session. Edge-runtime safe (uses Web Crypto).
 *
 * Token format: `<expires-ms>.<hex-sig>` where sig = HMAC-SHA256(secret, expires-ms).
 *
 * This is deliberately small: enough to gate a marketer-internal studio behind a
 * shared password. Before exposing to real users, replace with NextAuth/Clerk.
 */

const encoder = new TextEncoder();
const SESSION_COOKIE = "cardoor_studio_session";
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

async function importKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array {
  const pairs = hex.match(/.{1,2}/g) ?? [];
  return new Uint8Array(pairs.map((h) => parseInt(h, 16)));
}

export async function signSession(
  secret: string,
  ttlMs: number = DEFAULT_TTL_MS
): Promise<string> {
  const expires = Date.now() + ttlMs;
  const payload = String(expires);
  const key = await importKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return `${payload}.${toHex(sig)}`;
}

export async function verifySession(
  secret: string,
  token: string | undefined | null
): Promise<boolean> {
  if (!token) return false;
  const [payload, sigHex] = token.split(".");
  if (!payload || !sigHex) return false;

  const expires = Number(payload);
  if (!Number.isFinite(expires) || expires < Date.now()) return false;

  try {
    const key = await importKey(secret);
    const sigBytes = fromHex(sigHex);
    return await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes as BufferSource,
      encoder.encode(payload)
    );
  } catch {
    return false;
  }
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const SESSION_TTL_MS = DEFAULT_TTL_MS;
