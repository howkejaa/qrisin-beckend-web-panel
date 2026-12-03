import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase";
import { verifyWebhookSignature } from "@/lib/gateway";

export async function POST(req) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-dipay-signature") || "";

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 401 });
  }

  let payload = null;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const eventName = String(payload?.event || "");
  const gatewayId = String(payload?.id || "");
  const refCode = String(payload?.ref || "");
  const status = String(payload?.status || "").toLowerCase();

  if (eventName === "test") {
    return NextResponse.json({ ok: true, message: "Test callback diterima" }, { status: 200 });
  }

  const db = createAdminClient();

  if (gatewayId && eventName) {
    const { error: logErr } = await db
      .from("webhook_logs")
      .insert({
        gateway_id: gatewayId,
        event_name: eventName,
        payload,
      });

    // Jika sudah pernah tercatat, kembalikan 200 agar tidak di-retry berulang
    if (logErr && logErr.code === "23505") {
      return NextResponse.json({ ok: true, duplicate: true }, { status: 200 });
    }
  }

  if (eventName === "invoice.paid" || status === "paid") {
    if (refCode) {
      await db.rpc("credit_qris_paid", {
        p_ref_code: refCode,
        p_gateway_id: gatewayId || null,
        p_gateway_fee: Number(payload?.fee ?? 0),
        p_paid_at: payload?.paid_at || new Date().toISOString(),
      });
    }
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
