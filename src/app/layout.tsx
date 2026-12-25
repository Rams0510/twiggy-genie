import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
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
        className={`${inter.className} bg-[#FFF8EC] text-base text-[#1F1A17] antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
