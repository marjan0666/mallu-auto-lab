import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { PageViewTracker } from "@/components/PageViewTracker";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const storeName = process.env.NEXT_PUBLIC_STORE_NAME ?? "Mallu Auto Lab";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.malluautolab.com"),
  title: `${storeName} — Footwear, Hot Wheels Stands & Unique Gifts`,
  description:
    "Shop stylish footwear, Hot Wheels display stands, jersey frames and unique gifts. Free shipping, secure checkout and COD on eligible products.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col font-sans">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <WhatsAppButton />
        <PageViewTracker />
      </body>
    </html>
  );
}
