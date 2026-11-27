"use client";

import { Anek_Latin } from "next/font/google";
import ErrorPage from "./error";
import "./globals.css";

const anekLatin = Anek_Latin({ subsets: ["latin", "latin-ext"], variable: "--font-anek-latin" });

export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en-IN" className={anekLatin.variable}>
      <body>
        <title>Something went wrong</title>
        <ErrorPage {...props} />
      </body>
    </html>
  );
}
