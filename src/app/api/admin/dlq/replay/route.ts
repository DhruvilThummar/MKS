import { NextRequest, NextResponse } from "next/server";
import { recordAuditLog, requireAdminApi } from "@/lib/admin-auth";
import { getDeadLetterSummary, replayDeadLetterJobs } from "@/lib/dlq";
import { assertSameOrigin } from "@/lib/security";

export async function GET() {
  const session = await requireAdminApi("OWNER");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await getDeadLetterSummary();
  const res = NextResponse.json(summary);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const session = await requireAdminApi("OWNER");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await replayDeadLetterJobs({ limit: 50 });
  await recordAuditLog({
    userId: session.userId,
    action: "REPLAY_DLQ",
    entity: "DeadLetterJob",
    diff: result,
  });

  const res = NextResponse.json({ ok: true, ...result });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
