import type { Metadata } from "next";

export const metadata: Metadata = { title: "Moje aplikacje" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
