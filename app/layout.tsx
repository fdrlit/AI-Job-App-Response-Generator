import type { Metadata } from "next";
import { IBM_Plex_Sans, PT_Mono } from "next/font/google";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-body",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

const ptMono = PT_Mono({
  variable: "--font-mono",
  subsets: ["latin", "cyrillic"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "JobLetter AI — сопроводительные письма под рынок труда",
  description:
    "ИИ-генератор персонализированных откликов на вакансии с учётом культурных норм страны найма",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${plexSans.variable} ${ptMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-paper text-ink font-body">
        <div className="airmail-stripe" />
        {children}
      </body>
    </html>
  );
}
