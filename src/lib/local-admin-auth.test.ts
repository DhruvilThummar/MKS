import { describe, expect, it } from "vitest";
import {
  createLocalAdminToken,
  LOCAL_DEV_ADMIN_EMAIL,
  LOCAL_DEV_ADMIN_PASSWORD,
  revokeLocalAdminTokenId,
  shouldRotateLocalAdminToken,
  verifyLocalAdminCredentials,
  verifyLocalAdminToken,
} from "./local-admin-auth";

describe("local admin auth helpers", () => {
  it("creates and verifies signed local admin tokens", async () => {
    const now = Date.UTC(2026, 11, 16, 12, 0, 0);
    const token = await createLocalAdminToken("admin@mksfinejewelry.com", "OWNER", now);
    expect(token).toBeTruthy();

    const verified = await verifyLocalAdminToken(token, now + 60_000);
    expect(verified?.email).toBe("admin@mksfinejewelry.com");
    expect(verified?.role).toBe("OWNER");
  });

  it("rejects tampered or expired local admin tokens", async () => {
    const now = Date.UTC(2026, 11, 16, 12, 0, 0);
    const token = await createLocalAdminToken("admin@mksfinejewelry.com", "OWNER", now);
    expect(token).toBeTruthy();

    const tampered = `${token!.slice(0, -4)}aaaa`;
    expect(await verifyLocalAdminToken(tampered, now + 1000)).toBeNull();
    expect(await verifyLocalAdminToken(token, now + 9 * 60 * 60 * 1000)).toBeNull();
  });

  it("validates local dev admin credentials", () => {
    const valid = verifyLocalAdminCredentials(
      LOCAL_DEV_ADMIN_EMAIL,
      LOCAL_DEV_ADMIN_PASSWORD,
    );
    expect(valid).toEqual({
      ok: true,
      email: LOCAL_DEV_ADMIN_EMAIL,
      role: "OWNER",
    });

    const invalid = verifyLocalAdminCredentials(LOCAL_DEV_ADMIN_EMAIL, "wrong");
    expect(invalid.ok).toBe(false);
  });

  it("rotates aged tokens and immediately rejects revoked JTIs", async () => {
    const start = Date.UTC(2026, 11, 16, 12, 0, 0);
    const token = await createLocalAdminToken("admin@mksfinejewelry.com", "OWNER", start);
    expect(token).toBeTruthy();

    const verified = await verifyLocalAdminToken(token, start + 1000);
    expect(verified?.jti).toBeTruthy();
    expect(shouldRotateLocalAdminToken(verified!, start + 60_000)).toBe(false);
    expect(shouldRotateLocalAdminToken(verified!, start + 20 * 60_000)).toBe(true);

    revokeLocalAdminTokenId(verified!.jti, verified!.exp, start + 20 * 60_000);
    expect(await verifyLocalAdminToken(token, start + 20 * 60_000)).toBeNull();
  });
});
