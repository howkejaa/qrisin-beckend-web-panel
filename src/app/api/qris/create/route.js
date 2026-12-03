import { NextResponse } from "next/server";
import { createAdminClient, getAuthenticatedUser } from "@/lib/supabase";
import { requestGateway } from "@/lib/gateway";

export async function POST(req) {
  const auth = await getAuthenticatedUser(req);
  if (auth.error) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: 401 });
  }

  let body = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Format data tidak valid." }, { status: 400 });
  }

  const amount = Number(body.amount);
  const note = String(body.note || "Pembayaran QRISin").trim().slice(0, 80);
  const adminFee = 100;

  if (!Number.isInteger(amount) || amount < 500) {
    return NextResponse.json(
      { ok: false, error: "Nominal minimal Rp 500." },
      { status: 400 }
    );
  }

  const refCode = `QRS-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const gwRes = await requestGateway("/create", {
    amount,
    ref: refCode,
    note,
    fee_by: "customer",
    qris_type: "qris",
  });

  if (!gwRes.ok) {
    return NextResponse.json(
      { ok: false, error: gwRes.error || "Gagal membuat kode QRIS." },
      { status: 502 }
    );
  }

  const d = gwRes.data;
  const userCredit = Math.max(amount - adminFee, 0);
  const db = createAdminClient();

  const { data: inserted, error: dbErr } = await db
    .from("qris_invoices")
    .insert({
      user_id: auth.user.id,
      gateway_id: d.id ? String(d.id) : null,
      ref_code: refCode,
      gross_amount: amount,
      gateway_fee: Number(d.fee || 0),
      admin_fee: adminFee,
      user_credit: userCredit,
      status: d.status || "pending",
      qris_raw: d.qris || null,
      qris_image_url: d.qris_image || null,
      pay_url: d.pay_url || null,
    })
    .select()
    .single();

  if (dbErr) {
    return NextResponse.json(
      { ok: false, error: "Gagal menyimpan data tagihan." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    invoice: inserted,
    gateway: {
      total_pay: d.total ?? amount,
      unique_code: d.unique_code ?? 0,
      expires_at: d.expires_at ?? null,
      qris_image: d.qris_image ?? null,
      pay_url: d.pay_url ?? null,
    },
  });
}
