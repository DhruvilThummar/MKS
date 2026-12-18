import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import {
  isSupabaseConfigured,
  LOCAL_ADMIN_COOKIE,
  verifyLocalAdminToken,
} from "@/lib/local-admin-auth";
import { getPrismaClient } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminRole = "OWNER" | "EDITOR";

export type AdminSession = {
  userId: string;
  email: string;
  role: AdminRole;
};

const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;

export async function getAdminSession(): Promise<AdminSession | null> {
  await connection();
  const cookieStore = await cookies();

  if (!isSupabaseConfigured()) {
    const token = cookieStore.get(LOCAL_ADMIN_COOKIE)?.value;
    if (!token) return null;
    const localSession = await verifyLocalAdminToken(token);
    if (!localSession) return null;
    return {
      userId: "local-admin",
      email: localSession.email,
      role: localSession.role,
    };
  }

  const supabase = await createSupabaseServerClient();
  const prisma = getPrismaClient();
  if (!supabase || !prisma) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const startedAtRaw = cookieStore.get("mks_admin_session_at")?.value;
  if (startedAtRaw) {
    const startedAt = Number(startedAtRaw);
    if (Number.isFinite(startedAt) && Date.now() - startedAt > SESSION_MAX_AGE_MS) {
      return null;
    }
  }

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!aal || aal.currentLevel !== "aal2") {
    return null;
  }

  const adminUser = await prisma.adminUser.findUnique({
    where: { id: user.id },
  });
  if (!adminUser) return null;

  return {
    userId: user.id,
    email: user.email ?? "",
    role: adminUser.role,
  };
}

export async function requireAdmin(minRole: AdminRole = "EDITOR"): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  if (minRole === "OWNER" && session.role !== "OWNER") {
    redirect("/admin?error=forbidden");
  }
  return session;
}

export async function requireAdminApi(
  minRole: AdminRole = "EDITOR",
): Promise<AdminSession | null> {
  const session = await getAdminSession();
  if (!session) return null;
  if (minRole === "OWNER" && session.role !== "OWNER") return null;
  return session;
}

export async function recordAuditLog(entry: {
  userId: string;
  action: string;
  entity: string;
  entityId?: string | null;
  diff?: unknown;
}): Promise<void> {
  const prisma = getPrismaClient();
  if (!prisma) return;

  try {
    await prisma.auditLog.create({
      data: {
        userId: entry.userId,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        diff:
          entry.diff !== undefined
            ? (entry.diff as Prisma.InputJsonValue)
            : Prisma.JsonNull,
      },
    });
  } catch (error) {
    console.error(
      "[audit-log] Failed writing audit log",
      error instanceof Error ? error.message : "Unknown error",
    );
  }
}
