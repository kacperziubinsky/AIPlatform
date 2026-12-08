import type { Metadata } from "next";

export const metadata: Metadata = { title: "Nowa oferta pracy" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
