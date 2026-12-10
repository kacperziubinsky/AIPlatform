import type { Metadata } from "next";
import RoleGuard from "@/components/auth/role-guard";

export const metadata: Metadata = { title: "Rekrutacja – moje oferty" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RoleGuard allow={["recruiter"]}>{children}</RoleGuard>;
}
