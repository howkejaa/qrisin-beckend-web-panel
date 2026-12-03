// src/app/page.js
import Link from "next/link";

export default function HomePage() {
  return (
    <main style={{ maxWidth: 560, margin: "48px auto", padding: 24, background: "#FFFFFF", borderRadius: 16, border: "1px solid #E6EAE8" }}>
      <h1 style={{ marginTop: 0, color: "#0D7A5F" }}>QrisIn Service</h1>
      <p style={{ color: "#4B5563", lineHeight: 1.6 }}>
        Server API dan panel administrasi resmi untuk aplikasi <strong>QrisIn</strong> oleh <strong>@howkejaa</strong>.
      </p>
      <Link
        href="/admin"
        style={{
          display: "inline-block",
          marginTop: 12,
          padding: "10px 18px",
          background: "#0D7A5F",
          color: "#FFFFFF",
          borderRadius: 10,
          textDecoration: "none",
          fontWeight: 600,
        }}
      >
        Buka Admin Panel (/admin)
      </Link>
    </main>
  );
}
