import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getPrismaClient } from "@/lib/prisma";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const session = await requireAdminApi("EDITOR");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing attachment id" }, { status: 400 });
  }

  const prisma = getPrismaClient();
  const supabase = createSupabaseServiceClient();
  if (!prisma || !supabase) {
    return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });
  }

  const attachment = await prisma.inquiryAttachment.findUnique({ where: { id } });
  if (!attachment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data, error } = await supabase.storage
    .from("inquiry-attachments")
    .createSignedUrl(attachment.storageKey, 60);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: "Could not sign attachment URL" }, { status: 502 });
  }

  return NextResponse.redirect(data.signedUrl, 302);
}
