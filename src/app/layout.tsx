import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { siteConfig } from "@/data/portfolio";

/* Self-hosted so the build never depends on reaching Google Fonts. */
const grotesk = localFont({
  src: "./fonts/schibsted-grotesk.woff2",
  weight: "400 900",
  variable: "--font-grotesk",
  display: "swap",
});

const title = `${siteConfig.name}, ${siteConfig.role}`;
const description = `${siteConfig.intro} Projects, experience and contact details.`;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title,
  description,
  alternates: { canonical: siteConfig.url },
  openGraph: { title, description, url: siteConfig.url, type: "website" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={grotesk.variable}>
      <body className="bg-[#9fd6ee] font-sans leading-normal text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
