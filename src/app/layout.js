// src/app/layout.js
export const metadata = {
  title: "QrisIn — @howkejaa",
  description: "Layanan Backend & Admin Panel QrisIn",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#F8FAFB", color: "#111827" }}>
        {children}
      </body>
    </html>
  );
}
