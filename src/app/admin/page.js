"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
);

export default function AdminWithdrawPage() {
  const [email, setEmail] = useState("howkejaa@gmail.com");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session || null);
    });
  }, []);

  async function loadWithdrawals(accessToken) {
    setLoading(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin/withdrawals", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setStatusMsg(json.error || "Gagal memuat data.");
      } else {
        setWithdrawals(json.withdrawals || []);
      }
    } catch {
      setStatusMsg("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (session?.access_token) {
      loadWithdrawals(session.access_token);
    }
  }, [session]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setStatusMsg("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setStatusMsg(error.message);
      return;
    }
    setSession(data.session);
  }

  async function handleResolve(withdrawId, action) {
    if (!session?.access_token) return;
    setLoading(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin/resolve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          withdraw_id: withdrawId,
          action,
          note: action === "approve" ? "Transfer manual selesai" : "Ditolak & saldo dikembalikan",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setStatusMsg(json.error || "Gagal memproses.");
      } else {
        setStatusMsg(action === "approve" ? "Status penarikan diubah menjadi Sukses." : "Penarikan ditolak & saldo dikembalikan.");
        await loadWithdrawals(session.access_token);
      }
    } catch {
      setStatusMsg("Gagal menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setWithdrawals([]);
  }

  if (!session) {
    return (
      <main style={{ maxWidth: 420, margin: "60px auto", padding: 24, background: "#FFFFFF", borderRadius: 16, border: "1px solid #E6EAE8" }}>
        <h2 style={{ marginTop: 0, color: "#0D7A5F" }}>QrisIn Admin Panel</h2>
        <p style={{ fontSize: 13, color: "#4B5563" }}>Masuk menggunakan akun Gmail admin (@howkejaa).</p>
        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="Gmail admin"
            style={{ padding: 10, borderRadius: 8, border: "1px solid #D1D5DB" }}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="Kata sandi"
            style={{ padding: 10, borderRadius: 8, border: "1px solid #D1D5DB" }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{ padding: 12, borderRadius: 10, border: "none", background: "#0D7A5F", color: "#FFFFFF", fontWeight: 600, cursor: "pointer" }}
          >
            {loading ? "Memproses..." : "Masuk Admin"}
          </button>
        </form>
        {statusMsg && <p style={{ color: "#B91C1C", fontSize: 13, marginTop: 12 }}>{statusMsg}</p>}
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 820, margin: "32px auto", padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, color: "#0D7A5F" }}>QrisIn Admin — Penarikan Dana</h2>
          <small style={{ color: "#4B5563" }}>Login: {session.user?.email} · @howkejaa</small>
        </div>
        <button
          onClick={handleLogout}
          style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid #D1D5DB", background: "#FFFFFF", cursor: "pointer" }}
        >
          Keluar
        </button>
      </div>

      {statusMsg && (
        <div style={{ padding: 12, marginBottom: 14, borderRadius: 10, background: "#E6F4EF", color: "#0D7A5F", fontSize: 14 }}>
          {statusMsg}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {withdrawals.map((item) => (
          <div
            key={item.id}
            style={{
              background: "#FFFFFF",
              border: "1px solid #E6EAE8",
              borderRadius: 14,
              padding: 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: "#111827" }}>
                {item.method} · {item.account_number} ({item.account_name})
              </div>
              <div style={{ fontSize: 14, color: "#0D7A5F", fontWeight: 600, marginTop: 4 }}>
                Nominal: Rp {Number(item.amount).toLocaleString("id-ID")} · Transfer Bersih: Rp {Number(item.net_payout).toLocaleString("id-ID")} (Fee Rp {item.admin_fee})
              </div>
              <div style={{ fontSize: 12, color: "#6B7280", marginTop: 4 }}>
                Status: <strong>{item.status}</strong> · {item.admin_note || "-"}
              </div>
            </div>

            {item.status === "pending" && (
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  disabled={loading}
                  onClick={() => handleResolve(item.id, "approve")}
                  style={{ padding: "9px 14px", borderRadius: 8, border: "none", background: "#0D7A5F", color: "#FFFFFF", fontWeight: 600, cursor: "pointer" }}
                >
                  Konfirmasi Sukses
                </button>
                <button
                  disabled={loading}
                  onClick={() => handleResolve(item.id, "reject")}
                  style={{ padding: "9px 14px", borderRadius: 8, border: "1px solid #DC2626", background: "#FFFFFF", color: "#DC2626", fontWeight: 600, cursor: "pointer" }}
                >
                  Tolak
                </button>
              </div>
            )}
          </div>
        ))}
        {!loading && withdrawals.length === 0 && (
          <p style={{ color: "#6B7280", background: "#FFFFFF", padding: 16, borderRadius: 12 }}>Belum ada pengajuan penarikan.</p>
        )}
      </div>
    </main>
  );
}
