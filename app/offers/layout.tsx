import type { Metadata } from "next";

// Unikalny tytuł strony: route announcer Next.js odczytuje go czytnikowi ekranu po nawigacji.
export const metadata: Metadata = { title: "Oferty pracy" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
