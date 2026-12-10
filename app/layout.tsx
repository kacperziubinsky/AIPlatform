import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Roboto } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Rekrutacje Online – Oferty pracy w branży AI i IT",
    template: "%s – Rekrutacje Online",
  },
  description: "Portal rekrutacyjny z ofertami pracy w AI, IT i nowych technologiach.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pl">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${roboto.variable} min-h-screen flex flex-col bg-gray-50 text-gray-900 antialiased`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-yellow-400 focus:px-4 focus:py-2 focus:font-semibold focus:text-gray-950 focus:shadow-lg"
        >
          Przejdź do głównej treści
        </a>

        <Suspense fallback={<header className="h-[73px] border-b border-gray-300 bg-white" />}>
          <Header />
        </Suspense>

        <main id="main-content" tabIndex={-1} className="flex-grow focus:outline-none">
          {children}
        </main>

        <Footer />
      </body>
    </html>
  );
}