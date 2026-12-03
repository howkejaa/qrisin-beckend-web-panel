import { NextResponse } from "next/server";
import { createAdminClient, getAuthenticatedUser } from "@/lib/supabase";
import { requestGateway } from "@/lib/gateway";

export async function GET(req) {
  const auth = await getAuthenticatedUser(req);
  if (auth.error) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const refCode = (searchParams.get("ref") || "").trim();

  if (!refCode) {
    return NextResponse.json({ ok: false, error: "Kode referensi wajib diisi." }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: inv, error } = await db
    .from("qris_invoices")
    .select("*")
    .eq("ref_code", refCode)
    .eq("user_id", auth.user.id)
    .single();

  if (error || !inv) {
    return NextResponse.json({ ok: false, error: "Tagihan tidak ditemukan." }, { status: 404 });
  }

  if (inv.status === "paid") {
    return NextResponse.json({ ok: true, status: "paid", invoice: inv });
  }

  if (inv.gateway_id) {
    const gwRes = await requestGateway("/status", { id: inv.gateway_id });
    if (gwRes.ok && gwRes.data) {
      const gwStatus = String(gwRes.data.status || "").toLowerCase();

      if (gwStatus === "paid") {
        await db.rpc("credit_qris_paid", {
          p_ref_code: inv.ref_code,
          p_gateway_id: String(gwRes.data.id || inv.gateway_id),
          p_gateway_fee: Number(gwRes.data.fee ?? inv.gateway_fee ?? 0),
          p_paid_at: gwRes.data.paid_at || new Date().toISOString(),
        });
      } else if (gwStatus === "expired" && inv.status === "pending") {
        await db
          .from("qris_invoices")
          .update({ status: "expired" })
          .eq("id", inv.id);
      }
    }
  }

  const { data: updatedInv } = await db
    .from("qris_invoices")
    .select("*")
    .eq("id", inv.id)
    .single();

  return NextResponse.json({
    ok: true,
    status: updatedInv?.status || inv.status,
    invoice: updatedInv || inv,
  });
}
