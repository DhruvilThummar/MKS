import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

const MAX_IN_MEMORY_REVOKED = 1000;
const consumedMemoryTokens = new Map<string, number>();

export type ResetTokenPayload = {
  email: string;
  jti: string;
  exp: number;
};

function pruneExpiredMemoryTokens(nowSec: number) {
  for (const [key, exp] of consumedMemoryTokens.entries()) {
    if (exp <= nowSec) {
      consumedMemoryTokens.delete(key);
    }
  }
  while (consumedMemoryTokens.size > MAX_IN_MEMORY_REVOKED) {
    const oldest = consumedMemoryTokens.keys().next().value;
    if (!oldest) break;
    consumedMemoryTokens.delete(oldest);
  }
}

export function createSingleUseResetToken(
  email: string,
  secret: string,
  ttlSeconds = 900,
  nowMs = Date.now(),
): string {
  const cleanEmail = email.trim().toLowerCase();
  const payload: ResetTokenPayload = {
    email: cleanEmail,
    jti: randomBytes(16).toString("hex"),
    exp: Math.floor(nowMs / 1000) + ttlSeconds,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifyResetTokenSignature(
  token: string,
  secret: string,
  nowMs = Date.now(),
): ResetTokenPayload | null {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;

  const expectedSig = createHmac("sha256", secret).update(payloadB64).digest("base64url");
  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as Partial<ResetTokenPayload>;
    const nowSec = Math.floor(nowMs / 1000);
    if (
      typeof parsed.email !== "string" ||
      !parsed.email ||
      typeof parsed.jti !== "string" ||
      !/^[a-f0-9]{16,64}$/i.test(parsed.jti) ||
      typeof parsed.exp !== "number" ||
      !Number.isInteger(parsed.exp) ||
      parsed.exp < nowSec
    ) {
      return null;
    }
    return {
      email: parsed.email,
      jti: parsed.jti,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

/**
 * Verifies a reset token and atomically marks its JTI as consumed so replay fails.
 * Uses PostgreSQL unique Setting keys when Prisma is configured, plus an in-memory set.
 */
export async function consumeSingleUseResetToken(
  token: string,
  secret: string,
  nowMs = Date.now(),
): Promise<ResetTokenPayload | null> {
  const verified = verifyResetTokenSignature(token, secret, nowMs);
  if (!verified) return null;

  const nowSec = Math.floor(nowMs / 1000);
  pruneExpiredMemoryTokens(nowSec);
  if (consumedMemoryTokens.has(verified.jti)) {
    return null;
  }

  const prisma = getPrismaClient();
  if (prisma) {
    try {
      await prisma.setting.create({
        data: {
          key: `reset_jti:${verified.jti}`,
          value: {
            email: verified.email,
            usedAt: new Date(nowMs).toISOString(),
            expiresAt: verified.exp,
          } as Prisma.InputJsonValue,
        },
      });
    } catch {
      // Unique key violation (P2002) or DB failure -> deny replay/unverified reuse
      return null;
    }
  }

  consumedMemoryTokens.set(verified.jti, verified.exp);
  return verified;
}
