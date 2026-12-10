"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/ui/icon";
import CompanyLogo from "@/components/home/CompanyLogo";
import { useAccount } from "@/components/account/AccountShell";
import { ACTIVE_STATUSES, longDate, shortDate, StatusPill } from "@/components/account/status";
import { withdrawApplication } from "@/services/application-service";
import { FINAL_STATUSES, type ApplicationStatus, type MyApplication } from "@/types/applications";

type TabKey = "all" | "active" | "interview" | "closed";

const TABS: { key: TabKey; label: string; match: (s: ApplicationStatus) => boolean }[] = [
  { key: "all", label: "Wszystkie", match: () => true },
  { key: "active", label: "Aktywne", match: (s) => ACTIVE_STATUSES.includes(s) },
  { key: "interview", label: "Rozmowy", match: (s) => s === "Interview" },
  { key: "closed", label: "Zakończone", match: (s) => FINAL_STATUSES.includes(s) },
];

function cardHint(app: MyApplication): { text: string; className?: string } {
  switch (app.status) {
    case "Submitted":
      return { text: "Czeka na ocenę" };
    case "InReview":
      return { text: "CV w trakcie oceny" };
    case "Interview":
      return { text: "Zaproszenie na rozmowę" };
    case "Offered":
      return { text: "Oferta czeka na decyzję", className: "text-green-700" };
    case "Hired":
      return { text: "Gratulacje – zatrudniony!", className: "text-green-700" };
    case "Rejected":
      return { text: "Rekrutacja zakończona", className: "text-red-700" };
    case "Withdrawn":
      return { text: `Wycofano ${shortDate(app.updatedAt)}`, className: "text-gray-600" };
  }
}

export default function ApplicationsPage() {
  return (
    <Suspense>
      <Applications />
    </Suspense>
  );
}

function Applications() {
  const linkedId = useSearchParams().get("id");
  const { applications, applicationsError, setApplications } = useAccount();
  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const detailRef = useRef<HTMLElement>(null);

  const apps = applications ?? [];
  const activeTab = TABS.find((t) => t.key === tab)!;
  const needle = query.trim().toLowerCase();
  const visible = apps
    .filter((a) => activeTab.match(a.status))
    .filter((a) => !needle || `${a.offerTitle ?? ""} ${a.company ?? ""}`.toLowerCase().includes(needle))
    .sort((a, b) => (Date.parse(b.appliedAt) - Date.parse(a.appliedAt)) * (sort === "newest" ? 1 : -1));
  const selected = visible.find((a) => a.id === (pickedId ?? linkedId)) ?? visible[0];

  const pick = (id: string) => {
    setPickedId(id);
    if (window.matchMedia("(max-width: 1279px)").matches) {
      requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  };

  const handleWithdraw = async (app: MyApplication) => {
    if (!confirm(`Czy na pewno chcesz wycofać aplikację na ofertę „${app.offerTitle ?? ""}”?`)) return;
    setWithdrawingId(app.id);
    setActionError(null);
    try {
      await withdrawApplication(app.id);
      const now = new Date().toISOString();
      setApplications((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: "Withdrawn", updatedAt: now } : a)));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Nie udało się wycofać aplikacji.");
    } finally {
      setWithdrawingId(null);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] font-bold tracking-[-0.28px] text-gray-900">Moje aplikacje</h1>
          <p className="text-[15px] text-gray-600">Śledź status swoich rekrutacji w jednym miejscu.</p>
        </div>
        <div role="group" aria-label="Filtruj aplikacje" className="flex max-w-full gap-0.5 overflow-x-auto rounded-[10px] bg-gray-100 p-1">
          {TABS.map((t) => {
            const count = apps.filter((a) => t.match(a.status)).length;
            const active = t.key === tab;
            return (
              <button
                key={t.key}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(t.key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm whitespace-nowrap transition-colors ${
                  active ? "bg-white font-semibold text-gray-900 shadow-sm" : "font-medium text-gray-600 hover:text-gray-900"
                }`}
              >
                {t.label}
                <span
                  className={`rounded-full px-1.5 text-[11px] font-semibold ${
                    active ? "bg-blue-50 text-blue-700" : "bg-gray-300 text-gray-600"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {(applicationsError || actionError) && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {actionError ?? applicationsError}
        </p>
      )}

      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex h-11 items-center gap-2.5 rounded-[10px] border border-gray-300 bg-white px-3.5 focus-within:border-blue-700">
            <Icon src="/icons/search-gray.svg" width={13.8} height={13.8} box={18} />
            <label htmlFor="app-search" className="sr-only">
              Szukaj w aplikacjach
            </label>
            <input
              id="app-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Szukaj w aplikacjach"
              className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-600"
            />
            <label htmlFor="app-sort" className="sr-only">
              Sortowanie
            </label>
            <select
              id="app-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as "newest" | "oldest")}
              className="cursor-pointer bg-transparent text-[13px] font-medium text-gray-900 outline-none"
            >
              <option value="newest">Najnowsze</option>
              <option value="oldest">Najstarsze</option>
            </select>
          </div>

          <p role="status" className="sr-only">
            {applications === undefined ? "Ładowanie aplikacji" : `Znaleziono ${visible.length} aplikacji`}
          </p>

          {applications === undefined ? (
            [0, 1, 2].map((i) => <div key={i} aria-hidden="true" className="h-[98px] animate-pulse rounded-[14px] border border-gray-200 bg-white" />)
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-[14px] border border-gray-300 bg-white px-6 py-12 text-center text-sm text-gray-600">
              <p>{apps.length === 0 ? "Nie masz jeszcze żadnych aplikacji." : "Brak aplikacji pasujących do filtrów."}</p>
              <Link href="/offers" className="font-semibold text-blue-700 hover:underline">
                Przeglądaj oferty
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {visible.map((app) => {
                const isSelected = app.id === selected?.id;
                const hint = cardHint(app);
                const company = app.company ?? "Firma";
                return (
                  <li key={app.id}>
                    <button
                      type="button"
                      onClick={() => pick(app.id)}
                      aria-current={isSelected ? "true" : undefined}
                      className={`flex w-full flex-col gap-2.5 rounded-[14px] border bg-white p-4 text-left transition-colors ${
                        isSelected ? "border-blue-700 ring-1 ring-blue-700" : "border-gray-300 hover:border-gray-400"
                      }`}
                    >
                      <span className="flex w-full items-center gap-3">
                        <CompanyLogo name={company} size="sm" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="truncate text-[15px] font-semibold text-gray-900">{app.offerTitle ?? "Oferta niedostępna"}</span>
                          <span className="truncate text-[13px] text-gray-600">{company}</span>
                        </span>
                        <StatusPill status={app.status} />
                      </span>
                      <span className="flex w-full items-center justify-between gap-3 text-xs">
                        <span className="text-gray-600">Wysłano {shortDate(app.appliedAt)}</span>
                        <span className={`font-semibold ${hint.className ?? "text-gray-900"}`}>{hint.text}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {selected && (
          <ApplicationDetail
            ref={detailRef}
            app={selected}
            withdrawing={withdrawingId === selected.id}
            onWithdraw={() => handleWithdraw(selected)}
          />
        )}
      </div>
    </>
  );
}

type StepState = "done" | "current" | "todo" | "failed" | "stopped";
type Step = { title: string; note: string; state: StepState };

function timeline(app: MyApplication): Step[] {
  const updated = shortDate(app.updatedAt);
  const sent: Step = { title: "Aplikacja wysłana", note: longDate(app.appliedAt), state: "done" };
  const reviewed: Step = { title: "CV przejrzane przez rekrutera", note: "Twoje CV przeszło ocenę", state: "done" };
  const interviewTodo: Step = { title: "Rozmowa z rekruterem", note: "Zaproszenie, jeśli Twój profil pasuje", state: "todo" };
  const decisionTodo: Step = { title: "Decyzja", note: "Zwykle do 7 dni po rozmowie", state: "todo" };

  switch (app.status) {
    case "Submitted":
      return [sent, { title: "Ocena CV", note: "Czeka na przegląd przez rekrutera", state: "current" }, interviewTodo, decisionTodo];
    case "InReview":
      return [sent, { title: "CV w trakcie oceny", note: `Rekruter przegląda Twoje CV · od ${updated}`, state: "current" }, interviewTodo, decisionTodo];
    case "Interview":
      return [
        sent,
        reviewed,
        { title: "Zaproszenie na rozmowę", note: `Od ${updated} · szczegóły spotkania prześle rekruter`, state: "current" },
        decisionTodo,
      ];
    case "Offered":
      return [sent, reviewed, { title: "Rozmowa", note: "Zakończona", state: "done" }, { title: "Otrzymałeś ofertę pracy", note: `${updated} · czeka na Twoją decyzję`, state: "current" }];
    case "Hired":
      return [sent, reviewed, { title: "Rozmowa", note: "Zakończona", state: "done" }, { title: "Zatrudniony", note: updated, state: "done" }];
    case "Rejected":
      return [sent, { title: "Aplikacja odrzucona", note: `${updated} · tym razem się nie udało`, state: "failed" }];
    case "Withdrawn":
      return [sent, { title: "Aplikacja wycofana", note: updated, state: "stopped" }];
  }
}

function StepMarker({ state }: { state: StepState }) {
  switch (state) {
    case "done":
      return (
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-green-600">
          <Icon src="/icons/check-white-lg.svg" width={11.125} height={8.41667} box={13} />
        </span>
      );
    case "current":
      return <span className="size-6 shrink-0 rounded-full border-[6px] border-blue-700 bg-white" />;
    case "failed":
      return <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm leading-none font-bold text-white">×</span>;
    case "stopped":
      return <span className="size-6 shrink-0 rounded-full bg-gray-400" />;
    default:
      return <span className="size-6 shrink-0 rounded-full border-2 border-gray-400 bg-white" />;
  }
}

const STATE_LABEL: Record<StepState, string> = {
  done: "zakończony",
  current: "bieżący etap",
  todo: "oczekuje",
  failed: "zakończony negatywnie",
  stopped: "przerwany",
};

function ApplicationDetail({
  ref,
  app,
  withdrawing,
  onWithdraw,
}: {
  ref: React.Ref<HTMLElement>;
  app: MyApplication;
  withdrawing: boolean;
  onWithdraw: () => void;
}) {
  const company = app.company ?? "Firma";
  const steps = timeline(app);

  return (
    <section
      ref={ref}
      aria-labelledby="detail-title"
      className="flex scroll-mt-6 flex-col gap-5 rounded-2xl border border-gray-300 bg-white p-6 xl:sticky xl:top-6 xl:w-[418px] xl:shrink-0"
    >
      <div className="flex items-center gap-3.5">
        <CompanyLogo name={company} size="row" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id="detail-title" className="text-lg font-semibold text-gray-900">
            {app.offerTitle ?? "Oferta niedostępna"}
          </h2>
          <p className="text-[13px] text-gray-600">{company}</p>
        </div>
        <Link
          href={`/offers/${app.offerId}`}
          aria-label={`Otwórz ofertę: ${app.offerTitle ?? ""}`}
          className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-gray-300 transition-colors hover:bg-gray-50"
        >
          <Icon src="/icons/external.svg" width={12.4667} height={12.4667} box={16} />
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-gray-300 pb-5">
        <StatusPill status={app.status} />
        <span className="text-xs text-gray-600">Ostatnia zmiana: {shortDate(app.updatedAt)}</span>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-gray-900">Przebieg rekrutacji</h3>
        <ol>
          {steps.map((step, i) => {
            const last = i === steps.length - 1;
            return (
              <li key={step.title} className="flex gap-3.5">
                <div className="flex flex-col items-center gap-1 self-stretch">
                  <StepMarker state={step.state} />
                  {!last && <span aria-hidden="true" className={`w-0.5 flex-1 ${step.state === "done" ? "bg-green-600" : "bg-gray-300"}`} />}
                </div>
                <div className={`flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5 ${last ? "" : "pb-[18px]"}`}>
                  <p className={`text-sm font-semibold ${step.state === "todo" ? "text-gray-600" : step.state === "failed" ? "text-red-700" : "text-gray-900"}`}>
                    {step.title}
                    <span className="sr-only"> – {STATE_LABEL[step.state]}</span>
                  </p>
                  <p className="text-xs text-gray-600">{step.note}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex flex-col items-center gap-3 border-t border-gray-300 pt-5">
        <Link
          href={`/offers/${app.offerId}`}
          className="flex h-10 w-full items-center justify-center rounded-[10px] border border-gray-300 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-50"
        >
          Zobacz ofertę
        </Link>
        {!FINAL_STATUSES.includes(app.status) && (
          <button
            type="button"
            onClick={onWithdraw}
            disabled={withdrawing}
            className="text-[13px] font-semibold text-red-700 hover:underline disabled:opacity-50"
          >
            {withdrawing ? "Wycofywanie..." : "Wycofaj aplikację"}
          </button>
        )}
      </div>
    </section>
  );
}
