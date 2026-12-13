import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Nirman Studio — AI Voice Sales Calling Platform",
  description:
    "Compliant outbound voice calling workspace for Nirman Studio (Hindi, Hinglish & Indian English).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} dark`}>
      <body className="min-h-screen bg-[#060913] font-sans text-slate-50 antialiased selection:bg-[#d4af37]/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
