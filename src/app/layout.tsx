import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kurmabot — Analitik Kreator & Decision AI Assistant",
  description:
    "Platform analitik kreator dan asisten AI untuk memantau performa video, penjualan affiliate, status komisi, dan proyeksi pencairan secara terpadu.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
