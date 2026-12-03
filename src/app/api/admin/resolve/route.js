// src/app/api/admin/resolve/route.js
import { NextResponse } from "next/server";
import { createAdminClient, getAuthenticatedUser } from "@/lib/supabase";

export async function POST(req) {
  const auth = await getAuthenticatedUser(req);
  if (auth.error) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: 401 });
  }

  const adminEmail = String(process.env.ADMIN_EMAIL || "howkejaa@gmail.com").toLowerCase();
  if (String(auth.user.email || "").toLowerCase() !== adminEmail) {
    return NextResponse.json({ ok: false, error: "Akses admin ditolak." }, { status: 403 });
  }

  let body = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Format data tidak valid." }, { status: 400 });
  }

  const withdrawId = String(body.withdraw_id || "").trim();
  const action = String(body.action || "").trim(); // 'approve' | 'reject'
  const note = body.note ? String(body.note).trim().slice(0, 120) : null;

  if (!withdrawId || !["approve", "reject"].includes(action)) {
    return NextResponse.json({ ok: false, error: "Parameter tidak valid." }, { status: 400 });
  }

  const db = createAdminClient();
  const { data, error } = await db.rpc("resolve_withdraw", {
    p_withdraw_id: withdrawId,
    p_action: action,
    p_note: note,
  });

  if (error || !data?.ok) {
    return NextResponse.json(
      { ok: false, error: data?.error || "Gagal memproses penarikan." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, result: data });
}
