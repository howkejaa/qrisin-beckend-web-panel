import { NextResponse } from "next/server";
import { createAdminClient, getAuthenticatedUser } from "@/lib/supabase";

export async function GET(req) {
  const auth = await getAuthenticatedUser(req);
  if (auth.error) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: 401 });
  }

  const db = createAdminClient();
  const userId = auth.user.id;

  const { data: profile, error: profileErr } = await db
    .from("profiles")
    .select("id, email, full_name, balance, created_at")
    .eq("id", userId)
    .single();

  if (profileErr || !profile) {
    return NextResponse.json(
      { ok: false, error: "Profil pengguna belum ditemukan." },
      { status: 404 }
    );
  }

  const { data: invoices } = await db
    .from("qris_invoices")
    .select("id, ref_code, gross_amount, admin_fee, user_credit, status, qris_image_url, pay_url, paid_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);

  const { data: withdrawals } = await db
    .from("withdrawals")
    .select("id, method, account_number, account_name, amount, admin_fee, net_payout, status, admin_note, created_at, processed_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);

  return NextResponse.json({
    ok: true,
    profile,
    invoices: invoices || [],
    withdrawals: withdrawals || [],
  });
}
