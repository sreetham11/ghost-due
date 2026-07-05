import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ghost Due — AI-Powered Anti-Procrastination for Students",
  description:
    "Ghost Due hides exact deadlines and shows tasks through a risk-based Ghost State system, nudging earlier action without anxiety.",
  keywords: ["student productivity", "task manager", "anti-procrastination", "AI", "deadline tracker"],
  authors: [{ name: "Ghost Due" }],
  openGraph: {
    title: "Ghost Due",
    description: "AI-powered anti-procrastination task manager for students",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className={`${inter.className} antialiased`}>{children}</body>
    </html>
  );
}
