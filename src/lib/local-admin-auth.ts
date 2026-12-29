export const LOCAL_ADMIN_COOKIE = "mks_local_admin";
export const LOCAL_DEV_ADMIN_EMAIL = "admin@mksfinejewelry.com";
export const LOCAL_DEV_ADMIN_PASSWORD = "mks-admin";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

export type LocalAdminPayload = {
  email: string;
  role: "OWNER" | "EDITOR";
  exp: number;
};

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function getLocalAdminSecret(): string | null {
  const configured =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.DRAFT_PREVIEW_SECRET ||
    process.env.RATE_LIMIT_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV !== "production") {
    return "mks-local-dev-admin-session-secret";
  }
  return null;
}

export function isUsingDefaultDevPassword(): boolean {
  return (
    !process.env.ADMIN_PASSWORD && process.env.NODE_ENV !== "production"
  );
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length, 32);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i += 1) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

export function verifyLocalAdminCredentials(
  email: string,
  password: string,
): { ok: true; email: string; role: "OWNER" } | { ok: false; error: string } {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPassword = password;

  const configuredPassword = process.env.ADMIN_PASSWORD;
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (configuredPassword) {
    if (configuredEmail && !constantTimeStringEqual(cleanEmail, configuredEmail)) {
      return { ok: false, error: "Invalid email or password." };
    }
    if (!constantTimeStringEqual(cleanPassword, configuredPassword)) {
      return { ok: false, error: "Invalid email or password." };
    }
    return {
      ok: true,
      email: cleanEmail || configuredEmail || LOCAL_DEV_ADMIN_EMAIL,
      role: "OWNER",
    };
  }

  if (process.env.NODE_ENV !== "production") {
    if (
      constantTimeStringEqual(cleanEmail, LOCAL_DEV_ADMIN_EMAIL) &&
      constantTimeStringEqual(cleanPassword, LOCAL_DEV_ADMIN_PASSWORD)
    ) {
      return { ok: true, email: LOCAL_DEV_ADMIN_EMAIL, role: "OWNER" };
    }
    return {
      ok: false,
      error: `Invalid credentials. Use ${LOCAL_DEV_ADMIN_EMAIL} / ${LOCAL_DEV_ADMIN_PASSWORD} for local dev.`,
    };
  }

  return {
    ok: false,
    error: "Admin credentials are not configured.",
  };
}

function toBase64Url(input: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < input.length; i += 1) {
    binary += String.fromCharCode(input[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/");
    const padLength = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + "=".repeat(padLength));
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const encoded = new TextEncoder().encode(secret);
  return crypto.subtle.importKey(
    "raw",
    encoded,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function createLocalAdminToken(
  email: string,
  role: "OWNER" | "EDITOR" = "OWNER",
  nowMs = Date.now(),
): Promise<string | null> {
  const secret = getLocalAdminSecret();
  if (!secret) return null;

  const payload: LocalAdminPayload = {
    email,
    role,
    exp: Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = toBase64Url(
    new TextEncoder().encode(JSON.stringify(payload)),
  );
  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payloadB64),
  );
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

export async function verifyLocalAdminToken(
  token: string | undefined | null,
  nowMs?: number,
): Promise<LocalAdminPayload | null> {
  if (!token) return null;
  const secret = getLocalAdminSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const sigBytes = fromBase64Url(sigB64);
  const payloadBytes = fromBase64Url(payloadB64);
  if (!sigBytes || !payloadBytes) return null;

  try {
    const key = await importHmacKey(secret);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      new TextEncoder().encode(payloadB64),
    );
    if (!valid) return null;

    const parsed = JSON.parse(
      new TextDecoder().decode(payloadBytes),
    ) as Partial<LocalAdminPayload>;

    const currentMs = nowMs ?? Date.now();
    if (
      typeof parsed.email !== "string" ||
      (parsed.role !== "OWNER" && parsed.role !== "EDITOR") ||
      typeof parsed.exp !== "number" ||
      !Number.isInteger(parsed.exp) ||
      parsed.exp < Math.floor(currentMs / 1000)
    ) {
      return null;
    }

    return {
      email: parsed.email,
      role: parsed.role,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}
