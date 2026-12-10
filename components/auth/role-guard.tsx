"use client";

import { useEffect } from "react";
import Link from "next/link";
import { redirectToLogin } from "@/lib/auth-token";
import { useSession } from "@/lib/use-session";

type Role = "candidate" | "recruiter";

interface RoleGuardProps {
  allow: Role[];
  children: React.ReactNode;
}

export default function RoleGuard({ allow, children }: RoleGuardProps) {
  const session = useSession();

  useEffect(() => {
    if (session === "anonymous") redirectToLogin(false);
  }, [session]);

  if (session === "checking" || session === "anonymous") {
    return (
      <div role="status" className="flex min-h-[50vh] items-center justify-center bg-gray-50 text-sm text-gray-600">
        Sprawdzanie dostępu...
      </div>
    );
  }

  if (!allow.includes(session)) {
    return <NoAccess forRecruiters={allow.includes("recruiter") && !allow.includes("candidate")} />;
  }

  return children;
}

function NoAccess({ forRecruiters }: { forRecruiters: boolean }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-gray-50 px-4 py-16 font-[family-name:var(--font-roboto)]">
      <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl border border-gray-300 bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-gray-900">Brak dostępu</h1>
        <p className="text-sm text-gray-600">
          {forRecruiters
            ? "Ta strona jest dostępna tylko dla kont rekruterów."
            : "Ta strona jest dostępna tylko dla kont kandydatów."}
        </p>
        <Link
          href={forRecruiters ? "/profile" : "/recruitment"}
          className="mt-2 inline-flex h-10 items-center rounded-[10px] bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
        >
          {forRecruiters ? "Przejdź do swojego konta" : "Przejdź do panelu rekrutacji"}
        </Link>
      </div>
    </div>
  );
}
