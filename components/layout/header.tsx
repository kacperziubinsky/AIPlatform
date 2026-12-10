"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/ui/icon";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearToken, getToken, getTokenInfo, onSessionChange } from "@/lib/auth-token";

type NavItem = { href: string; label: string };

const MAIN_NAV: NavItem[] = [
  { href: "/offers", label: "Oferty pracy" },
  { href: "/employers", label: "Pracodawcy" },
  { href: "/salaries", label: "Zarobki" },
];

const EMPLOYER_NAV: NavItem = { href: "/recruitment", label: "Dla pracodawców" };

const btnBase =
  "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-semibold whitespace-nowrap transition-colors";
const btnOutline = `${btnBase} border border-gray-300 bg-white text-gray-900 hover:bg-gray-50`;
const btnPrimary = `${btnBase} bg-blue-700 text-white hover:bg-blue-800`;

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isRecruiter, setIsRecruiter] = useState<boolean>(false);
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null);
  const menuOpen = menuOpenOn === pathname;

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

  const navItems: NavItem[] = [
    ...MAIN_NAV,
    ...(!isAuthenticated || isRecruiter ? [EMPLOYER_NAV] : []),
    ...(isAuthenticated && !isRecruiter ? [{ href: "/profile/applications", label: "Aplikacje" }] : []),
  ];

  const navLinkClass =
    "text-[15px] font-medium text-gray-900 whitespace-nowrap transition-colors hover:text-blue-700 aria-[current=page]:text-blue-700";

  const primaryAction = isRecruiter
    ? { href: "/create-offer", label: "Dodaj ofertę" }
    : { href: isAuthenticated ? "/profile/cv" : "/login", label: "Dodaj CV" };

  const actions = (
    <>
      {isAuthenticated ? (
        <>
          <Link
            href={isRecruiter ? "/profile/cv" : "/profile"}
            aria-current={pathname === "/profile" || pathname === "/profile/cv" ? "page" : undefined}
            className={btnOutline}
          >
            Mój profil
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="text-sm font-semibold text-gray-600 whitespace-nowrap transition-colors hover:text-red-600"
          >
            Wyloguj
          </button>
        </>
      ) : (
        <Link href="/login" aria-current={current("/login")} className={btnOutline}>
          Zaloguj się
        </Link>
      )}
      <Link href={primaryAction.href} className={btnPrimary}>
        {primaryAction.label}
        {!isRecruiter && (
          <Icon src="/icons/upload.svg" width={12.6667} height={12.6667} className="m-[1.67px]" />
        )}
      </Link>
    </>
  );

  return (
    <header className="font-[family-name:var(--font-roboto)] border-b border-gray-300 bg-white">
      <div className="flex items-center justify-between gap-6 px-4 py-4 sm:px-8 xl:px-[120px]">
        <div className="flex items-center gap-12">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Rekrutacje Online – strona główna">
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-[10px] bg-blue-700 text-xl font-bold text-white"
            >
              R
            </span>
            <span className="text-[20px] font-bold whitespace-nowrap text-gray-900 sm:text-[22px]">Rekrutacje Online</span>
          </Link>

          <nav aria-label="Menu główne" className="hidden lg:block">
            <ul className="flex items-center gap-7">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} aria-current={current(item.href)} className={navLinkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="hidden items-center gap-4 lg:flex">{actions}</div>

        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-[10px] border border-gray-300 text-gray-900 lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Zamknij menu" : "Otwórz menu"}
          onClick={() => setMenuOpenOn(menuOpen ? null : pathname)}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            {menuOpen ? (
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="border-t border-gray-200 px-4 pb-4 sm:px-8 lg:hidden">
          <nav aria-label="Menu główne (mobilne)">
            <ul className="flex flex-col py-2">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} aria-current={current(item.href)} className={`block py-2.5 ${navLinkClass}`}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex flex-wrap items-center gap-3 pt-2">{actions}</div>
        </div>
      )}
    </header>
  );
}
