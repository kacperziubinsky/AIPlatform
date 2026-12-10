"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Icon from "@/components/ui/icon";
import { fetchUserProfile } from "@/services/profile-service";
import { fetchApplications } from "@/services/application-service";
import { clearToken } from "@/lib/auth-token";
import { useSession } from "@/lib/use-session";
import { dictionaryLabel, EXPERIENCE_OPTIONS } from "@/types/offer";
import type { UserProfile } from "@/types/profile";
import type { MyApplication } from "@/types/applications";

interface AccountContextValue {
  isRecruiter: boolean;
  profile: UserProfile | null | undefined;
  profileError: string | null;
  setProfile: (p: UserProfile) => void;
  applications: MyApplication[] | undefined;
  applicationsError: string | null;
  setApplications: (update: (prev: MyApplication[]) => MyApplication[]) => void;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used inside <AccountShell>");
  return ctx;
}

export function initials(profile: UserProfile | null | undefined) {
  if (!profile) return "";
  return `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase() || "?";
}

type NavItem = { href: string; label: string; icon: string; activeIcon?: string; w: number; h: number; count?: number };

export default function AccountShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isRecruiter = useSession() === "recruiter";

  const [profile, setProfileState] = useState<UserProfile | null | undefined>(undefined);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [applications, setApplicationsState] = useState<MyApplication[] | undefined>(undefined);
  const [applicationsError, setApplicationsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchUserProfile()
      .then((p) => !cancelled && setProfileState(p))
      .catch((err) => {
        if (cancelled) return;
        setProfileState(null);
        setProfileError(err instanceof Error ? err.message : "Nie udało się pobrać profilu.");
      });

    const loadApplications = isRecruiter ? Promise.resolve<MyApplication[]>([]) : fetchApplications();
    loadApplications
      .then((apps) => !cancelled && setApplicationsState(apps))
      .catch((err) => {
        if (cancelled) return;
        setApplicationsState([]);
        setApplicationsError(err instanceof Error ? err.message : "Nie udało się pobrać aplikacji.");
      });

    return () => {
      cancelled = true;
    };
  }, [isRecruiter]);

  const setProfile = useCallback((p: UserProfile) => setProfileState(p), []);
  const setApplications = useCallback(
    (update: (prev: MyApplication[]) => MyApplication[]) => setApplicationsState((prev) => update(prev ?? [])),
    [],
  );

  const handleLogout = () => {
    clearToken();
    router.push("/login");
  };

  const nav: NavItem[] = isRecruiter
    ? [
        { href: "/recruitment", label: "Panel rekrutacji", icon: "/icons/nav-grid.svg", w: 15.3, h: 15.3 },
        { href: "/profile/cv", label: "Mój profil", icon: "/icons/nav-file.svg", w: 13.8, h: 15.3 },
      ]
    : [
        { href: "/profile", label: "Pulpit", icon: "/icons/nav-grid.svg", activeIcon: "/icons/nav-grid-active.svg", w: 15.3, h: 15.3 },
        {
          href: "/profile/applications",
          label: "Moje aplikacje",
          icon: "/icons/nav-send.svg",
          activeIcon: "/icons/nav-send-active.svg",
          w: 16.8,
          h: 16.8,
          count: applications?.length,
        },
        { href: "/profile/cv", label: "Moje CV i profil", icon: "/icons/nav-file.svg", w: 13.8, h: 15.3 },
      ];

  const subline = profile
    ? [dictionaryLabel(EXPERIENCE_OPTIONS, profile.experience), profile.city].filter(Boolean).join(" · ")
    : "";

  return (
    <AccountContext.Provider
      value={{ isRecruiter, profile, profileError, setProfile, applications, applicationsError, setApplications }}
    >
      <div className="font-[family-name:var(--font-roboto)] bg-gray-50">
        <div className="flex flex-col gap-6 px-4 pt-6 pb-12 sm:px-8 lg:flex-row lg:items-start lg:gap-8 xl:px-[120px] xl:pt-8 xl:pb-[72px]">
          <aside
            aria-label="Moje konto"
            className="flex shrink-0 flex-col gap-1 rounded-2xl border border-gray-300 bg-white p-4 lg:sticky lg:top-6 lg:w-[260px]"
          >
            <div className="flex items-center gap-3 border-b border-gray-300 pt-2 pb-5 lg:flex-col">
              <span
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-blue-500 text-lg font-semibold text-white lg:size-16 lg:text-[22px]"
              >
                {initials(profile)}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5 lg:items-center lg:text-center">
                {profile === undefined ? (
                  <span className="h-5 w-32 animate-pulse rounded bg-gray-200" />
                ) : (
                  <p className="text-[17px] font-bold text-gray-900">
                    {profile ? `${profile.firstName} ${profile.lastName}` : "Moje konto"}
                  </p>
                )}
                {subline && <p className="text-[13px] text-gray-600">{subline}</p>}
              </div>
              <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700 lg:mx-auto">
                <span aria-hidden="true" className="size-2 rounded-full bg-green-600" />
                {isRecruiter ? "Konto rekrutera" : "Konto kandydata"}
              </span>
            </div>

            <nav aria-label="Nawigacja konta" className="pt-2">
              <ul className="flex gap-1 overflow-x-auto lg:flex-col">
                {nav.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <li key={item.href} className="shrink-0">
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm whitespace-nowrap transition-colors ${
                          active ? "bg-blue-50 font-semibold text-blue-700" : "font-medium text-gray-900 hover:bg-gray-50"
                        }`}
                      >
                        <Icon
                          src={active && item.activeIcon ? item.activeIcon : item.icon}
                          width={item.w}
                          height={item.h}
                          box={18}
                        />
                        <span className="flex-1">{item.label}</span>
                        {item.count !== undefined && (
                          <span
                            className={`rounded-full px-2 py-px text-xs font-semibold ${
                              active ? "bg-blue-700 text-white" : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
                <li className="shrink-0 lg:mt-2 lg:border-t lg:border-gray-300 lg:pt-2">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium whitespace-nowrap text-gray-600 transition-colors hover:bg-gray-50 hover:text-red-700"
                  >
                    <Icon src="/icons/nav-logout.svg" width={15.3} height={15.3} box={18} />
                    Wyloguj się
                  </button>
                </li>
              </ul>
            </nav>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col gap-6">{children}</div>
        </div>
      </div>
    </AccountContext.Provider>
  );
}
