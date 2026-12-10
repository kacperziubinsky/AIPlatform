"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/icon";
import CompanyLogo from "@/components/home/CompanyLogo";
import JobCard, { type JobCardData } from "@/components/home/JobCard";
import { toCardData } from "@/components/home/NewOffer";
import { useAccount } from "@/components/account/AccountShell";
import { PIPELINE_STEPS, reachedSteps, StatusPill, shortDate } from "@/components/account/status";
import { fetchUserCV } from "@/services/cv-service";
import { fetchJobOffers } from "@/services/offer-service";
import { timeAgo } from "@/lib/offer-format";
import type { MyApplication } from "@/types/applications";
import type { UserCV } from "@/types/cv";

const card = "rounded-2xl border border-gray-300 bg-white";

function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  const d = n % 10;
  const t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
}

export default function DashboardPage() {
  const router = useRouter();
  const { isRecruiter, profile, applications, applicationsError } = useAccount();

  useEffect(() => {
    if (isRecruiter) router.replace("/recruitment");
  }, [isRecruiter, router]);

  const apps = applications ?? [];
  const sorted = [...apps].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const interviews = sorted.filter((a) => a.status === "Interview");
  const offers = sorted.filter((a) => a.status === "Offered");
  const inReview = sorted.filter((a) => a.status === "InReview");

  const summary =
    applications === undefined
      ? " "
      : apps.length === 0
        ? "Nie masz jeszcze aplikacji – zacznij od przeglądania ofert."
        : interviews.length + offers.length === 0
          ? `Śledzisz ${apps.length} ${plural(apps.length, "aplikację", "aplikacje", "aplikacji")}. Damy znać, gdy coś się zmieni.`
          : [
              interviews.length > 0 &&
                `${interviews.length} ${plural(interviews.length, "zaproszenie", "zaproszenia", "zaproszeń")} na rozmowę`,
              offers.length > 0 &&
                `${offers.length} ${plural(offers.length, "ofertę", "oferty", "ofert")} pracy do decyzji`,
            ]
              .filter(Boolean)
              .join(" i ")
              .replace(/^/, "Masz ") + ".";

  const kpis = [
    { label: "Wysłane aplikacje", value: apps.length, icon: "/icons/nav-send-active.svg", w: 17, h: 17 },
    { label: "W trakcie oceny", value: inReview.length, icon: "/icons/eye-blue.svg", w: 17, h: 12.5 },
    { label: "Zaproszenia na rozmowy", value: interviews.length, icon: "/icons/cal-blue.svg", w: 15.5, h: 15.5 },
    { label: "Otrzymane oferty", value: offers.length, icon: "/icons/heart-blue.svg", w: 14, h: 13.0139 },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] font-bold tracking-[-0.28px] text-gray-900">
            {profile ? `Cześć, ${profile.firstName}!` : "Moje konto"}
          </h1>
          <p className="text-[15px] text-gray-600">{summary}</p>
        </div>
        <Link
          href="/offers"
          className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
        >
          <Icon src="/icons/search-white.svg" width={12.6667} height={12.6667} box={16} />
          Szukaj ofert
        </Link>
      </div>

      {applicationsError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {applicationsError}
        </p>
      )}

      <ul className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <li key={kpi.label} className={`${card} flex flex-col gap-2.5 p-5`}>
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-blue-50">
              <Icon src={kpi.icon} width={kpi.w} height={kpi.h} box={18} />
            </span>
            <p className="text-[26px] font-bold tracking-[-0.26px] text-gray-900">
              {applications === undefined ? <span className="inline-block h-8 w-8 animate-pulse rounded bg-gray-200" /> : kpi.value}
            </p>
            <p className="text-[13px] text-gray-600">{kpi.label}</p>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        <ApplicationsTracker applications={applications === undefined ? undefined : sorted.slice(0, 4)} total={apps.length} />
        <div className="flex flex-col gap-5 xl:w-[348px] xl:shrink-0">
          {interviews[0] && <InterviewCard application={interviews[0]} />}
          <CvCard />
        </div>
      </div>

      <RecommendedOffers appliedOfferIds={apps.map((a) => a.offerId)} />
    </>
  );
}

function ApplicationsTracker({ applications, total }: { applications: MyApplication[] | undefined; total: number }) {
  return (
    <section aria-labelledby="tracker-title" className={`${card} flex min-w-0 flex-1 flex-col p-5`}>
      <div className="flex items-center justify-between">
        <h2 id="tracker-title" className="text-[17px] font-bold text-gray-900">
          Moje aplikacje
        </h2>
        {total > 0 && (
          <Link href="/profile/applications" className="flex items-center gap-1 text-[13px] font-semibold text-blue-700 hover:underline">
            Wszystkie ({total})
            <Icon src="/icons/arrow-right-blue.svg" width={10.1667} height={9} box={14} />
          </Link>
        )}
      </div>

      {applications === undefined ? (
        <div role="status" className="flex flex-col gap-4 py-4">
          <span className="sr-only">Ładowanie aplikacji...</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-gray-600">
          <p>Nie masz jeszcze żadnych aplikacji.</p>
          <Link href="/offers" className="font-semibold text-blue-700 hover:underline">
            Przeglądaj oferty
          </Link>
        </div>
      ) : (
        <ul>
          {applications.map((app) => {
            const reached = reachedSteps(app.status);
            const ended = app.status === "Rejected" || app.status === "Withdrawn";
            const fill = app.status === "Offered" || app.status === "Hired" ? "bg-green-600" : ended ? "bg-gray-400" : "bg-blue-700";
            const company = app.company ?? "Firma";
            return (
              <li key={app.id} className="flex flex-col gap-3 border-gray-200 py-4 [&:not(:first-child)]:border-t">
                <div className="flex items-center gap-3">
                  <CompanyLogo name={company} size="sm" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <Link href={`/profile/applications?id=${app.id}`} className="truncate text-[15px] font-semibold text-gray-900 hover:text-blue-700">
                      {app.offerTitle ?? "Oferta niedostępna"}
                    </Link>
                    <p className="truncate text-[13px] text-gray-600">
                      {company} · Wysłano {shortDate(app.appliedAt)}
                    </p>
                  </div>
                  <StatusPill status={app.status} />
                </div>
                <ol aria-label={`Etap rekrutacji: ${reached} z ${PIPELINE_STEPS.length}`} className="grid grid-cols-4 gap-1">
                  {PIPELINE_STEPS.map((step, i) => (
                    <li key={step} className="flex flex-col gap-2">
                      <span aria-hidden="true" className={`h-1 rounded-full ${i < reached ? fill : "bg-gray-300"}`} />
                      <span
                        className={`text-[11px] ${i === 0 ? "" : i === 3 ? "text-right" : "text-center"} ${
                          i < reached ? "font-semibold text-gray-900" : "text-gray-500"
                        }`}
                      >
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function InterviewCard({ application }: { application: MyApplication }) {
  const company = application.company ?? "Firma";
  return (
    <section aria-labelledby="interview-title" className="flex flex-col gap-4 rounded-2xl bg-blue-700 p-5 text-white">
      <h2 id="interview-title" className="flex items-center gap-2 text-[13px] font-semibold">
        <Icon src="/icons/cal-white.svg" width={14} height={14} box={16} />
        Zaproszenie na rozmowę
      </h2>
      <div className="flex items-center gap-3.5">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-white text-[22px] font-bold text-blue-700">
          {company.charAt(0)}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate text-base font-semibold">{application.offerTitle ?? "Oferta"}</p>
          <p className="text-[13px] text-blue-100">
            {company} · zaproszenie z {shortDate(application.updatedAt)}
          </p>
        </div>
      </div>
      <Link
        href={`/profile/applications?id=${application.id}`}
        className="flex h-10 items-center justify-center gap-2 rounded-[10px] bg-white text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50"
      >
        <Icon src="/icons/video-blue.svg" width={15.3333} height={10} box={16} />
        Zobacz szczegóły
      </Link>
    </section>
  );
}

function CvCard() {
  const { profile } = useAccount();
  const [cvs, setCvs] = useState<UserCV[] | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    fetchUserCV()
      .then((list) => !cancelled && setCvs(list))
      .catch(() => !cancelled && setCvs([]));
    return () => {
      cancelled = true;
    };
  }, []);

  const latest = cvs?.slice().sort((a, b) => Date.parse(b.uploadDate) - Date.parse(a.uploadDate))[0];
  const checks = [
    { label: "Imię i nazwisko", done: Boolean(profile?.firstName && profile?.lastName) },
    { label: "Doświadczenie i stack technologiczny", done: Boolean(profile?.stack.length) },
    { label: "Miasto", done: Boolean(profile?.city) },
    { label: "Numer telefonu", done: Boolean(profile?.phoneNumber) },
    { label: "Wgrane CV", done: Boolean(latest) },
  ];
  const percent = Math.round((checks.filter((c) => c.done).length / checks.length) * 100);
  const ready = profile !== undefined && cvs !== undefined;

  return (
    <section aria-labelledby="cv-title" className={`${card} flex flex-col gap-3.5 p-5`}>
      <div className="flex items-center justify-between">
        <h2 id="cv-title" className="text-[17px] font-bold text-gray-900">
          Moje CV
        </h2>
        <Link href="/profile/cv" className="text-[13px] font-semibold text-blue-700 hover:underline">
          Edytuj
        </Link>
      </div>

      <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-gray-300 bg-white">
          <Icon src="/icons/file-blue.svg" width={15.3333} height={17} box={20} />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          {cvs === undefined ? (
            <span className="h-4 w-36 animate-pulse rounded bg-gray-200" />
          ) : latest ? (
            <>
              <p className="truncate text-sm font-semibold text-gray-900">{latest.filename}</p>
              <p className="text-xs text-gray-600">Dodane {timeAgo(latest.uploadDate)}</p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-gray-900">Brak CV</p>
              <Link href="/profile/cv" className="text-xs font-semibold text-blue-700 hover:underline">
                Dodaj CV, aby aplikować jednym kliknięciem
              </Link>
            </>
          )}
        </div>
      </div>

      {ready && (
        <>
          <div className="flex items-center justify-between text-[13px] font-semibold">
            <span className="text-gray-900">Profil uzupełniony w {percent}%</span>
            <span className="text-blue-700">{percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Uzupełnienie profilu"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 overflow-hidden rounded-full bg-gray-200"
          >
            <div className="h-full rounded-full bg-blue-700" style={{ width: `${percent}%` }} />
          </div>
          <ul className="flex flex-col gap-3">
            {checks.map((c) => (
              <li key={c.label} className="flex items-center gap-2.5 text-[13px]">
                {c.done ? (
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-green-600">
                    <Icon src="/icons/check-white-md.svg" width={10.5} height={8} />
                  </span>
                ) : (
                  <span aria-hidden="true" className="size-5 shrink-0 rounded-full border-2 border-gray-400" />
                )}
                <span className={c.done ? "text-gray-600" : "font-medium text-gray-900"}>
                  {c.done ? c.label : <Link href="/profile/cv" className="hover:text-blue-700">Dodaj: {c.label.toLowerCase()}</Link>}
                </span>
                <span className="sr-only">{c.done ? "(uzupełnione)" : "(do uzupełnienia)"}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function RecommendedOffers({ appliedOfferIds }: { appliedOfferIds: string[] }) {
  const [jobs, setJobs] = useState<JobCardData[] | undefined>(undefined);
  const applied = appliedOfferIds.join(",");

  useEffect(() => {
    let cancelled = false;
    const skip = new Set(applied.split(","));
    fetchJobOffers({ page: 1, pageSize: 9 })
      .then((data) => {
        if (cancelled) return;
        setJobs((data.items ?? []).filter((o) => !skip.has(o.id)).slice(0, 3).map(toCardData));
      })
      .catch(() => !cancelled && setJobs([]));
    return () => {
      cancelled = true;
    };
  }, [applied]);

  if (jobs !== undefined && jobs.length === 0) return null;

  return (
    <section aria-labelledby="recommended-title" className="flex flex-col gap-4 pt-2">
      <div className="flex items-center justify-between">
        <h2 id="recommended-title" className="text-lg font-bold text-gray-900">
          Nowe oferty dla Ciebie
        </h2>
        <Link href="/offers" className="flex items-center gap-1 text-[13px] font-semibold text-blue-700 hover:underline">
          Zobacz wszystkie
          <Icon src="/icons/arrow-right-blue.svg" width={10.1667} height={9} box={14} />
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {jobs === undefined
          ? [0, 1, 2].map((i) => <div key={i} aria-hidden="true" className="h-[230px] animate-pulse rounded-2xl border border-gray-200 bg-white" />)
          : jobs.map((job) => <JobCard key={job.id} job={job} />)}
      </div>
    </section>
  );
}
