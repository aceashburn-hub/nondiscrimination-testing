import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ParityIQ · Nondiscrimination testing for retirement and health plans",
  description: "Run every IRS nondiscrimination test on 401(k) and health plans, see which fail and by how much, and get the cheapest fix.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
