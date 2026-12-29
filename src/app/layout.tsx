import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SearchKeyYou — Săn Key Ngách & Outlier YouTube View Ngoại",
  description:
    "Ứng dụng nghiên cứu từ khóa, săn video nổ view từ kênh nhỏ (Outlier Hunter), bắt trend sớm và phân tích AI Faceless cho kênh YouTube thị trường US, UK, Âu Mỹ, Nhật, Hàn.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="dark">
      <body
        className={`${jakarta.variable} ${jetbrains.variable} min-h-screen bg-[#0b0e13] text-[#f3f5f8] antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
