import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "زاد، الصلاة والقرآن والأذكار",
  description: "مواقيت الصلاة والقبلة والأذكار. بدون حسابات.",
  manifest: "./manifest.json",
  icons: {
    icon: [
      { url: "./icons/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "./icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "./icons/icon-180.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#F7F3EC",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        {/* خط الواجهة IBM Plex Sans Arabic من Google Fonts. next/font مش بيشتغل مع assetPrefix نسبي "./" */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
