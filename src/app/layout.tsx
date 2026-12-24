import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Twiggy Genie — AI Food Ordering over MCP",
  description: "Order food safely from any AI assistant, powered by MCP",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${nunito.className} bg-[#fffbeb] text-[#1e1b4b] antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
