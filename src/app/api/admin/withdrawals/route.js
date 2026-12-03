// src/app/api/admin/withdrawals/route.js
import { NextResponse } from "next/server";
import { createAdminClient, getAuthenticatedUser } from "@/lib/supabase";

export async function GET(req) {
  const auth = await getAuthenticatedUser(req);
  if (auth.error) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: 401 });
  }

  const adminEmail = String(process.env.ADMIN_EMAIL || "howkejaa@gmail.com").toLowerCase();
  if (String(auth.user.email || "").toLowerCase() !== adminEmail) {
    return NextResponse.json({ ok: false, error: "Akses admin ditolak." }, { status: 403 });
  }

  const db = createAdminClient();
  const { data, error } = await db
    .from("withdrawals")
    .select("id, user_id, method, account_number, account_name, amount, admin_fee, total_deducted, net_payout, status, admin_note, created_at, processed_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ ok: false, error: "Gagal memuat daftar penarikan." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, withdrawals: data || [] });
}
