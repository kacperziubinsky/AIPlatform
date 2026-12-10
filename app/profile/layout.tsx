import type { Metadata } from "next";
import RoleGuard from "@/components/auth/role-guard";
import AccountShell from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "Moje konto" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allow={["candidate", "recruiter"]}>
      <AccountShell>{children}</AccountShell>
    </RoleGuard>
  );
}
