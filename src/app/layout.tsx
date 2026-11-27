import type { Metadata } from "next";
import { Anek_Latin } from "next/font/google";
import { connection } from "next/server";
import { SiteFooter } from "@/ui/SiteFooter";
import { SiteHeader } from "@/ui/SiteHeader";
import "./globals.css";

const anekLatin = Anek_Latin({ subsets: ["latin", "latin-ext"], variable: "--font-anek-latin" });

export const metadata: Metadata = {
  title: "Circle",
  description: "Buy and sell pre-owned things in Bengaluru.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The nonce-based CSP in proxy.ts only works on pages rendered per request.
  await connection();
  return (
    <html lang="en-IN" className={anekLatin.variable}>
      <body className="flex min-h-dvh flex-col">
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
