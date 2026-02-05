import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CodeRank - Online Code Execution",
  description: "Execute code in multiple languages online",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
