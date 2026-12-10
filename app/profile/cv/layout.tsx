import type { Metadata } from "next";

export const metadata: Metadata = { title: "Moje CV i profil" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
