import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CBT CASN Learning Platform 2026",
  description:
    "Platform pembelajaran terstruktur dan simulasi Computer Based Test (CBT) persiapan seleksi CASN 2026.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="font-sans">
      <body className="min-h-screen antialiased selection:bg-blue-100 selection:text-blue-900">
        {children}
      </body>
    </html>
  );
}
