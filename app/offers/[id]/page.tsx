"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/components/ui/icon";
import CompanyLogo from "@/components/home/CompanyLogo";
import JobCard from "@/components/home/JobCard";
import { toCardData } from "@/components/home/NewOffer";
import CvAnalysisCard from "@/components/offers/CvAnalysisCard";
import CreateApplicationModal from "@/components/modals/CreateApplicationModal";
import { fetchJobOfferById, fetchJobOffers } from "@/services/offer-service";
import { fetchUserCV } from "@/services/cv-service";
import { getToken, getTokenInfo } from "@/lib/auth-token";
import { formatDate, formatSalary, salaryPeriodLabel, isNewOffer, offerPlace, timeAgo } from "@/lib/offer-format";
import { CATEGORY_OPTIONS, EXPERIENCE_OPTIONS, JobOffer, Requirement, dictionaryLabel } from "@/types/offer";
import { UserCV } from "@/types/cv";

interface SingleOfferPageProps {
  params: Promise<{ id: string }>;
}

const PAGE_X = "px-4 sm:px-8 xl:px-[120px]";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[22px] font-bold tracking-[-0.01em] text-gray-900">{children}</h2>;
}

function RequirementList({ items }: { items: Requirement[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((req) => (
        <li key={req.id} className="flex items-start gap-3">
          <span aria-hidden="true" className="mt-[10px] size-1.5 shrink-0 rounded-full bg-blue-700" />
          <span className="text-base leading-[1.55] text-gray-800">
            {req.name}
            {req.description && <span className="block text-sm text-gray-600">{req.description}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

function ApplyCard({ offer, onApply }: { offer: JobOffer; onApply: () => void }) {
  const [cv, setCv] = useState<UserCV | null | undefined>(undefined);
  const [role, setRole] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        const currentRole = getToken() ? (getTokenInfo().role?.toLowerCase() ?? "") : null;
        if (cancelled) return;
        setRole(currentRole);
        if (currentRole === null || currentRole === "recruiter") return;
        return fetchUserCV().then((list) => !cancelled && setCv(list[0] ?? null));
      })
      .catch(() => !cancelled && setCv(null));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-gray-300 bg-white p-6">
      <div className="flex flex-col gap-0.5">
        <p className="text-[26px] font-bold text-green-700">{formatSalary(offer)}</p>
        {salaryPeriodLabel(offer, true) && <p className="text-sm text-gray-600">{salaryPeriodLabel(offer, true)}</p>}
      </div>

      {role === null ? (
        <p className="rounded-[10px] bg-gray-100 p-3 text-sm text-gray-700">
          <Link href="/login" className="font-semibold text-blue-700 hover:text-blue-800">
            Zaloguj się
          </Link>
          , aby aplikować swoim CV.
        </p>
      ) : role !== "recruiter" && cv !== undefined ? (
        <div className="flex items-center gap-3 rounded-[10px] bg-gray-100 p-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-gray-300 bg-white">
            <Icon src="/icons/file.svg" width={15.3333} height={17} box={20} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            {cv ? (
              <>
                <p className="truncate text-sm font-semibold text-gray-900">{cv.filename}</p>
                <p className="text-xs text-gray-600">Dodane {formatDate(cv.uploadDate)}</p>
              </>
            ) : (
              <p className="text-sm text-gray-700">Nie masz jeszcze CV.</p>
            )}
          </div>
          <Link href="/profile/cv" className="text-[13px] font-semibold text-blue-700 hover:text-blue-800">
            {cv ? "Zmień" : "Dodaj CV"}
          </Link>
        </div>
      ) : null}

      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onApply}
        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[10px] bg-blue-700 text-base font-semibold text-white transition-colors hover:bg-blue-800"
      >
        Aplikuj teraz
        <Icon src="/icons/arrow-right-white.svg" width={12.5} height={11} box={18} />
      </button>

      {offer.endDate && <p className="text-center text-[13px] text-gray-600">Oferta ważna do {formatDate(offer.endDate)}</p>}
    </div>
  );
}

function SimilarOffers({ offer }: { offer: JobOffer }) {
  const [similar, setSimilar] = useState<JobOffer[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchJobOffers({ category: offer.category, page: 1, pageSize: 4 })
      .then((data) => !cancelled && setSimilar((data.items ?? []).filter((o) => o.id !== offer.id).slice(0, 3)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [offer.id, offer.category]);

  if (similar.length === 0) return null;

  return (
    <section aria-labelledby="similar-title" className={`flex flex-col gap-7 bg-gray-50 pt-16 pb-20 ${PAGE_X}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h2 id="similar-title" className="text-[26px] font-bold tracking-[-0.01em] text-gray-900 sm:text-[32px]">
            Podobne oferty
          </h2>
          <p className="text-base text-gray-600">Oferty o podobnym profilu stanowiska</p>
        </div>
        <Link
          href={`/offers?category=${offer.category}`}
          className="group inline-flex items-center gap-1.5 text-[15px] font-semibold text-blue-700 hover:text-blue-800"
        >
          Zobacz więcej
          <Icon src="/icons/arrow-right.svg" width={11.3333} height={10} box={16} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {similar.map((o) => (
          <JobCard key={o.id} job={toCardData(o)} />
        ))}
      </div>
    </section>
  );
}

function OfferSkeleton() {
  return (
    <div role="status" className="font-[family-name:var(--font-roboto)]">
      <span className="sr-only">Ładowanie oferty...</span>
      <div className={`flex flex-col gap-6 bg-gray-50 pt-6 pb-10 ${PAGE_X}`}>
        <div className="h-4 w-64 animate-pulse rounded bg-gray-200" />
        <div className="flex items-center gap-6">
          <div className="size-16 animate-pulse rounded-[18px] bg-gray-200 sm:size-[88px]" />
          <div className="flex flex-1 flex-col gap-3">
            <div className="h-10 w-2/3 animate-pulse rounded bg-gray-200" />
            <div className="h-5 w-1/3 animate-pulse rounded bg-gray-200" />
          </div>
        </div>
      </div>
      <div className={`flex gap-10 pt-10 pb-16 ${PAGE_X}`}>
        <div className="h-64 flex-1 animate-pulse rounded-2xl bg-gray-100" />
        <div className="hidden h-64 w-[400px] animate-pulse rounded-2xl bg-gray-100 lg:block" />
      </div>
    </div>
  );
}

function OfferContent({ id }: { id: string }) {
  const [offer, setOffer] = useState<JobOffer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [shareMsg, setShareMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchJobOfferById(id)
      .then((data) => {
        if (cancelled) return;
        setOffer(data);
        if (new URLSearchParams(window.location.search).get("apply") === "1") setIsApplyOpen(true);
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Błąd podczas ładowania oferty."))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleShare = async () => {
    const url = window.location.href.split("?")[0];
    try {
      if (navigator.share) {
        await navigator.share({ title: offer?.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareMsg("Skopiowano link do oferty");
        setTimeout(() => setShareMsg(""), 2500);
      }
    } catch {
    }
  };

  if (isLoading) return <OfferSkeleton />;

  if (error || !offer) {
    return (
      <div className={`flex flex-col items-center gap-6 bg-gray-50 py-20 text-center font-[family-name:var(--font-roboto)] ${PAGE_X}`}>
        <div role="alert" className="w-full max-w-xl rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
          {error || "Oferta nie istnieje."}
        </div>
        <Link href="/offers" className="text-[15px] font-semibold text-blue-700 hover:text-blue-800">
          <span aria-hidden="true">← </span>Wróć do listy ofert
        </Link>
      </div>
    );
  }

  const categoryLabel = dictionaryLabel(CATEGORY_OPTIONS, offer.category);
  const experienceLabel = dictionaryLabel(EXPERIENCE_OPTIONS, offer.experience);
  const details = [categoryLabel, experienceLabel].filter((p) => p !== "—").join(" · ");
  const place = offerPlace(offer);
  const required = (offer.requirements ?? []).filter((r) => r.isRequired);
  const niceToHave = (offer.requirements ?? []).filter((r) => !r.isRequired);

  return (
    <div className="font-[family-name:var(--font-roboto)]">
      <CreateApplicationModal isOpen={isApplyOpen} onClose={() => setIsApplyOpen(false)} offerId={offer.id} offerTitle={offer.title} />

      <header className={`flex flex-col gap-6 bg-gray-50 pt-6 pb-10 ${PAGE_X}`}>
        <nav aria-label="Ścieżka nawigacji" className="text-[13px]">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/offers" className="font-medium text-gray-600 hover:text-gray-900">
                Oferty pracy
              </Link>
            </li>
            {categoryLabel !== "—" && (
              <>
                <li aria-hidden="true" className="font-medium text-gray-600">/</li>
                <li>
                  <Link href={`/offers?category=${offer.category}`} className="font-medium text-gray-600 hover:text-gray-900">
                    {categoryLabel}
                  </Link>
                </li>
              </>
            )}
            <li aria-hidden="true" className="font-medium text-gray-600">/</li>
            <li aria-current="page" className="font-semibold text-gray-900">
              {offer.title}
            </li>
          </ol>
        </nav>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center sm:gap-6">
            <CompanyLogo name={offer.company} size="xl" />
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[28px] leading-tight font-bold tracking-[-0.01em] text-gray-900 sm:text-[40px]">{offer.title}</h1>
                {isNewOffer(offer.createdOn) && (
                  <span className="rounded-md bg-green-50 px-2.5 py-[3px] text-[13px] font-semibold text-green-700">Nowa</span>
                )}
              </div>
              <Link
                href={`/offers?company=${encodeURIComponent(offer.company)}`}
                className="w-fit text-base font-semibold text-blue-700 hover:text-blue-800"
              >
                {offer.company}
              </Link>
              <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-[15px] font-medium text-gray-800">
                <li className="flex items-center gap-2 font-semibold text-green-700">
                  <Icon src="/icons/wallet.svg" width={15.3} height={12.3} box={18} />
                  {formatSalary(offer)} {salaryPeriodLabel(offer)}
                </li>
                {details && (
                  <li className="flex items-center gap-2">
                    <Icon src="/icons/briefcase-md.svg" width={15.3} height={14.55} box={18} />
                    {details}
                  </li>
                )}
                {place && (
                  <li className="flex items-center gap-2">
                    <Icon src="/icons/pin.svg" width={13} height={16.3} box={18} />
                    {place}
                  </li>
                )}
                <li className="flex items-center gap-2">
                  <Icon src="/icons/clock-md.svg" width={15.3} height={15.3} box={18} />
                  Opublikowano {timeAgo(offer.createdOn)}
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 lg:items-end">
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setSaved((s) => !s)}
                aria-pressed={saved}
                aria-label={saved ? "Usuń z zapisanych" : "Zapisz ofertę"}
                className="flex size-12 items-center justify-center rounded-xl border border-gray-300 bg-white hover:bg-gray-50"
              >
                {saved ? (
                  <Icon src="/icons/heart-md.svg" width={14.2} height={13.2139} box={20} />
                ) : (
                  <Icon src="/icons/heart-outline.svg" width={15.1333} height={14.0377} box={20} />
                )}
              </button>
              <button
                type="button"
                onClick={handleShare}
                aria-label="Udostępnij ofertę"
                className="flex size-12 items-center justify-center rounded-xl border border-gray-300 bg-white hover:bg-gray-50"
              >
                <Icon src="/icons/share.svg" width={16.8} height={18.4667} box={20} />
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setIsApplyOpen(true)}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 text-base font-semibold text-white transition-colors hover:bg-blue-800 lg:flex-none"
              >
                Aplikuj teraz
                <Icon src="/icons/arrow-right-white.svg" width={12.5} height={11} box={18} />
              </button>
            </div>
            <p role="status" className="min-h-[1lh] text-[13px] text-gray-600">
              {shareMsg}
            </p>
          </div>
        </div>

        {offer.stack?.length > 0 && (
          <ul aria-label="Technologie" className="flex flex-wrap gap-2">
            {offer.stack.map((tech) => (
              <li key={tech} className="rounded-lg border border-gray-300 bg-white px-3 py-[5px] text-[13px] font-medium text-gray-800">
                {tech}
              </li>
            ))}
          </ul>
        )}
      </header>

      <div className={`flex flex-col justify-between gap-10 bg-white pt-10 pb-[72px] lg:flex-row ${PAGE_X}`}>
        <article className="flex min-w-0 flex-1 flex-col gap-11 lg:max-w-[760px]">
          {offer.description && (
            <section className="flex flex-col gap-4">
              <SectionTitle>O stanowisku</SectionTitle>
              <p className="text-base leading-[1.65] whitespace-pre-line text-gray-800">{offer.description}</p>
            </section>
          )}
          {required.length > 0 && (
            <section className="flex flex-col gap-4">
              <SectionTitle>Wymagania</SectionTitle>
              <RequirementList items={required} />
            </section>
          )}
          {niceToHave.length > 0 && (
            <section className="flex flex-col gap-4">
              <SectionTitle>Mile widziane</SectionTitle>
              <RequirementList items={niceToHave} />
            </section>
          )}
        </article>

        <aside className="flex flex-col gap-5 lg:w-[400px] lg:shrink-0">
          <ApplyCard offer={offer} onApply={() => setIsApplyOpen(true)} />
          <CvAnalysisCard key={offer.id} offerId={offer.id} />

          <div className="flex flex-col gap-4 rounded-[20px] border border-gray-300 bg-white p-6">
            <div className="flex items-center gap-3">
              <CompanyLogo name={offer.company} />
              <p className="text-base font-semibold text-gray-900">{offer.company}</p>
            </div>
            <Link
              href={`/offers?company=${encodeURIComponent(offer.company)}`}
              className="flex h-10 items-center justify-center rounded-[10px] border border-gray-300 text-sm font-semibold text-gray-900 hover:bg-gray-50"
            >
              Zobacz oferty firmy
            </Link>
          </div>
        </aside>
      </div>

      <SimilarOffers offer={offer} />
    </div>
  );
}

export default function SingleOfferPage({ params }: SingleOfferPageProps) {
  const { id } = use(params);
  return <OfferContent id={id} />;
}
