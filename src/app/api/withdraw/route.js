import { NextResponse } from "next/server";
import { createAdminClient, getAuthenticatedUser } from "@/lib/supabase";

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

  const method = String(body.method || "").toUpperCase().trim();
  const accountNumber = String(body.account_number || "").replace(/\D/g, "");
  const accountName = String(body.account_name || "").trim().slice(0, 80);
  const amount = Number(body.amount);

  if (!["DANA", "GOPAY"].includes(method)) {
    return NextResponse.json(
      { ok: false, error: "Penarikan hanya mendukung DANA dan GoPay." },
      { status: 400 }
    );
  }

  if (accountNumber.length < 9 || accountNumber.length > 15) {
    return NextResponse.json(
      { ok: false, error: "Nomor tujuan DANA / GoPay tidak valid." },
      { status: 400 }
    );
  }

  if (!accountName) {
    return NextResponse.json(
      { ok: false, error: "Nama pemilik akun tujuan wajib diisi." },
      { status: 400 }
    );
  }

  if (!Number.isInteger(amount) || amount < 10000) {
    return NextResponse.json(
      { ok: false, error: "Minimal penarikan adalah Rp 10.000." },
      { status: 400 }
    );
  }

  const db = createAdminClient();
  const { data, error } = await db.rpc("request_withdraw", {
    p_user_id: auth.user.id,
    p_method: method,
    p_account_number: accountNumber,
    p_account_name: accountName,
    p_amount: amount,
  });

  if (error || !data?.ok) {
    return NextResponse.json(
      { ok: false, error: data?.error || "Gagal mengajukan penarikan." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, withdrawal: data });
}
