"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearToken, getToken, getTokenInfo, onSessionChange } from "@/lib/auth-token";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isRecruiter, setIsRecruiter] = useState<boolean>(false);

  useEffect(() => {
    const checkAuth = () => {
      setIsAuthenticated(getToken() !== null);
      setIsRecruiter(getTokenInfo().role?.toLowerCase() === "recruiter");
    };

    checkAuth();

    const unsubscribe = onSessionChange(checkAuth);
    const timer = setInterval(checkAuth, 30000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, []);

  const handleLogout = () => {
    clearToken();
    router.push("/login");
    router.refresh();
  };

  const current = (href: string, exact = false) =>
    pathname === href || (!exact && pathname.startsWith(`${href}/`)) ? ("page" as const) : undefined;

  return (
    <header className="bg-lime-700 text-white flex justify-between items-stretch shadow-md">
      <div className="flex items-center p-4">
        <Link href="/offers" className="text-xl font-bold hover:opacity-90 transition-opacity">
          AI Jobs Portal
        </Link>
      </div>

      <div className="flex items-center">
        <nav aria-label="Menu główne">
        <ul className="flex space-x-6 p-4 text-sm font-medium">
          <li>
            <Link href="/offers" aria-current={current("/offers")} className="hover:underline transition-all">
              Oferty
            </Link>
          </li>
          <li>
            <Link href="/about" aria-current={current("/about")} className="hover:underline transition-all">
              O nas
            </Link>
          </li>
          <li>
            <Link href="/contact" aria-current={current("/contact")} className="hover:underline transition-all">
              Kontakt
            </Link>
          </li>
          {isAuthenticated && !isRecruiter && (
            <li>
              <Link href="/profile/applications" aria-current={current("/profile/applications")} className="hover:underline transition-all">
                Aplikacje
              </Link>
            </li>
          )}
          {isAuthenticated && isRecruiter && (
            <li>
              <Link href="/recruitment" aria-current={current("/recruitment")} className="hover:underline transition-all">
                Rekrutacja
              </Link>
            </li>
          )}
        </ul>
        </nav>

        <div className="flex items-center space-x-3 border-l border-lime-600/60 px-4 h-full text-sm">
          {isAuthenticated ? (
            <>
              <Link
                href="/profile"
                aria-current={current("/profile", true)}
                className="hover:bg-lime-800 text-white py-2 px-3 rounded-md font-medium transition-colors border border-lime-600/50"
              >
                Mój profil
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="bg-white text-lime-900 hover:bg-red-50 hover:text-red-600 py-2 px-3 rounded-md font-semibold transition-colors shadow-sm"
              >
                Wyloguj
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                aria-current={current("/login")}
                className="bg-white text-lime-900 hover:bg-lime-100 py-2 px-4 rounded-md font-semibold transition-colors shadow-sm"
              >
                Zaloguj się
              </Link>
              <Link
                href="/register"
                aria-current={current("/register")}
                className="hover:underline py-2 px-2 font-medium transition-all"
              >
                Rejestracja
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}