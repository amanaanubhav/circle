import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Circle",
  description: "Buy and sell pre-owned things in Bengaluru.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
