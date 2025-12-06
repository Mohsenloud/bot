import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "تلگرام پست ساز - ارسال پست به کانال تلگرام",
  description: "برنامه وب برای ارسال آسان پست‌های تصویری به کانال تلگرام با تیتر و توضیحات دلخواه",
  keywords: ["تلگرام", "پست ساز", "ربات تلگرام", "کانال تلگرام", "Next.js", "TypeScript"],
  authors: [{ name: "Telegram Post Creator" }],
  openGraph: {
    title: "تلگرام پست ساز",
    description: "ارسال آسان پست‌های تصویری به کانال تلگرام",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
