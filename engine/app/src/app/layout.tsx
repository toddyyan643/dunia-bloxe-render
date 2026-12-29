import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Studio Produksi 3D – Karakter, Latar, Profesi & Ide Cerita",
  description: "1000 model rambut, 1000 latar, 100 profesi berseragam, 10.000 ide cerita dan katalog properti untuk produksi film animasi 3D.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="bg-slate-100 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
