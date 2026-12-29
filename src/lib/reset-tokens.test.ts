import { describe, expect, it } from "vitest";
import {
  consumeSingleUseResetToken,
  createSingleUseResetToken,
  verifyResetTokenSignature,
} from "./reset-tokens";

describe("single-use password reset tokens", () => {
  it("verifies signature cleanly and allows consumption only once", async () => {
    const secret = "s".repeat(32);
    const now = Date.UTC(2026, 11, 20, 12, 0, 0);
    const token = createSingleUseResetToken("owner@mksfinejewelry.com", secret, 900, now);

    const sigOnly = verifyResetTokenSignature(token, secret, now + 1000);
    expect(sigOnly?.email).toBe("owner@mksfinejewelry.com");

    const firstConsume = await consumeSingleUseResetToken(token, secret, now + 2000);
    expect(firstConsume?.email).toBe("owner@mksfinejewelry.com");

    // Replay must fail immediately
    const secondConsume = await consumeSingleUseResetToken(token, secret, now + 3000);
    expect(secondConsume).toBeNull();
  });

  it("rejects expired or tampered reset tokens", async () => {
    const secret = "s".repeat(32);
    const now = Date.UTC(2026, 11, 20, 12, 0, 0);
    const token = createSingleUseResetToken("owner@mksfinejewelry.com", secret, 60, now);

    expect(verifyResetTokenSignature(`${token}x`, secret, now + 1000)).toBeNull();
    expect(await consumeSingleUseResetToken(token, secret, now + 120_000)).toBeNull();
  });
});
