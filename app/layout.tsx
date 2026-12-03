import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

// خط الواجهة IBM Plex Sans Arabic: Next.js بيحمّله وبيضمّنه أثناء البناء (مش من الشبكة وقت التشغيل)
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-plex",
});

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
    <html lang="ar" dir="rtl" className={plexArabic.variable}>
      <body>{children}</body>
    </html>
  );
}
