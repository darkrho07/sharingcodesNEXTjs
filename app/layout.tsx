import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Computer Practical Codes | Student Code Hub",
  description: "A beautiful, premium digital workspace where students can upload, search, filter, and easily copy programming codes shared by classmates.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="bg-[#0b1326] text-[#dae2fd] antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
