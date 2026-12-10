"use client";

import { Suspense, useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Icon from "@/components/ui/icon";
import JobCard from "@/components/home/JobCard";
import { toCardData } from "@/components/home/NewOffer";
import OfferRow from "@/components/offers/OfferRow";
import OfferFilters, { OfferFilterValues } from "@/components/offers/OfferFilters";
import Pagination from "@/components/offers/Pagination";
import { fetchJobOffers } from "@/services/offer-service";
import { useOfferDictionaries } from "@/lib/use-offer-dictionaries";
import { offersLabel } from "@/lib/offer-format";
import { Category, Experience, JobOffer, WorkMode, dictionaryLabel } from "@/types/offer";

const PAGE_SIZE = 20;
const FILTER_KEYS = ["category", "experience", "workMode", "company", "location", "minSalary", "maxSalary"] as const;

function SearchBand({ initialQuery, onSearch }: { initialQuery: string; onSearch: (term: string) => void }) {
  const [query, setQuery] = useState(initialQuery);
  const inputId = useId();

  return (
    <div className="border-b border-gray-300 bg-gray-50 px-4 py-5 sm:px-8 xl:px-[120px]">
      <form
        role="search"
        aria-label="Wyszukiwanie ofert"
        onSubmit={(e) => {
          e.preventDefault();
          onSearch(query.trim());
        }}
        className="flex gap-3"
      >
        <div className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-[10px] border border-gray-300 bg-white px-3.5 focus-within:border-blue-700 focus-within:ring-2 focus-within:ring-blue-700/20">
          <Icon src="/icons/search-sm.svg" width={15.1333} height={15.1333} box={20} />
          <label htmlFor={inputId} className="sr-only">
            Stanowisko, firma lub umiejętność
          </label>
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Stanowisko, firma lub umiejętność"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] font-medium text-gray-900 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              aria-label="Wyczyść wyszukiwanie"
              onClick={() => {
                setQuery("");
                onSearch("");
              }}
              className="flex size-7 items-center justify-center rounded-md hover:bg-gray-100"
            >
              <Icon src="/icons/x.svg" width={10} height={10} box={18} />
            </button>
          )}
        </div>
        <button type="submit" className="h-12 shrink-0 rounded-xl bg-blue-700 px-6 text-base font-semibold text-white transition-colors hover:bg-blue-800">
          Szukaj
        </button>
      </form>
    </div>
  );
}

function ViewToggle({ view, onChange }: { view: "list" | "grid"; onChange: (v: "list" | "grid") => void }) {
  const btn = (active: boolean) =>
    `flex size-[34px] items-center justify-center rounded-lg transition-colors ${active ? "bg-white shadow-sm" : "hover:bg-gray-200"}`;
  return (
    <div role="group" aria-label="Widok wyników" className="flex gap-0.5 rounded-[10px] bg-gray-100 p-[3px]">
      <button type="button" aria-pressed={view === "list"} aria-label="Widok listy" onClick={() => onChange("list")} className={btn(view === "list")}>
        <Icon src="/icons/view-list.svg" width={15.5} height={11} box={18} />
      </button>
      <button type="button" aria-pressed={view === "grid"} aria-label="Widok kafelków" onClick={() => onChange("grid")} className={btn(view === "grid")}>
        <Icon src="/icons/view-grid.svg" width={15.3} height={15.3} box={18} />
      </button>
    </div>
  );
}

function OffersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { categories, experiences, workModes } = useOfferDictionaries();

  const searchTerm = searchParams.get("searchTerm") || "";
  const filters: OfferFilterValues = {
    category: searchParams.get("category") || "",
    experience: searchParams.get("experience") || "",
    workMode: searchParams.get("workMode") || "",
    company: searchParams.get("company") || "",
    location: searchParams.get("location") || "",
    minSalary: searchParams.get("minSalary") || "",
    maxSalary: searchParams.get("maxSalary") || "",
  };
  const parsedPage = Number(searchParams.get("page"));
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [offers, setOffers] = useState<JobOffer[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "grid">("list");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { category, experience, workMode, company, location, minSalary, maxSalary } = filters;

  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (cancelled) return null;
        setIsLoading(true);
        setError(null);
        return fetchJobOffers({
          searchTerm: searchTerm || undefined,
          category: category !== "" ? (Number(category) as Category) : undefined,
          experience: experience !== "" ? (Number(experience) as Experience) : undefined,
          workMode: workMode !== "" ? (Number(workMode) as WorkMode) : undefined,
          company: company || undefined,
          location: location || undefined,
          minSalary: minSalary ? Number(minSalary) : undefined,
          maxSalary: maxSalary ? Number(maxSalary) : undefined,
          page,
          pageSize: PAGE_SIZE,
        });
      })
      .then((data) => {
        if (cancelled || !data) return;
        setOffers(data.items ?? []);
        setTotalCount(data.totalCount ?? 0);
        setTotalPages(data.totalPages ?? 0);
      })
      .catch((err) => {
        if (cancelled) return;
        setOffers([]);
        setTotalCount(0);
        setTotalPages(0);
        setError(err instanceof Error ? err.message : "Nie udało się pobrać ofert");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [searchTerm, category, experience, workMode, company, location, minSalary, maxSalary, page]);

  const pushParams = (params: URLSearchParams) => {
    const query = params.toString();
    router.push(query ? `/offers?${query}` : "/offers");
  };

  const updateParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    Object.entries(updates).forEach(([key, value]) => (value ? params.set(key, value) : params.delete(key)));
    pushParams(params);
  };

  const clearFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    FILTER_KEYS.forEach((key) => params.delete(key));
    pushParams(params);
  };

  const goToPage = (target: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (target <= 1) params.delete("page");
    else params.set("page", String(target));
    pushParams(params);
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.getElementById("offers-results-heading")?.focus();
  };

  const categoryLabel = category !== "" ? dictionaryLabel(categories, Number(category)) : "";
  const experienceLabel = experience !== "" ? dictionaryLabel(experiences, Number(experience)) : "";
  const workModeLabel = workMode !== "" ? dictionaryLabel(workModes, Number(workMode)) : "";
  const salaryLabel =
    minSalary || maxSalary
      ? `${minSalary ? Number(minSalary).toLocaleString("pl-PL") : "0"} – ${maxSalary ? Number(maxSalary).toLocaleString("pl-PL") : "∞"} zł`
      : "";

  type ActiveFilter = { label: string; clear: Record<string, string> };
  const activeFilters: ActiveFilter[] = [];
  if (categoryLabel) activeFilters.push({ label: categoryLabel, clear: { category: "" } });
  if (experienceLabel) activeFilters.push({ label: experienceLabel, clear: { experience: "" } });
  if (workModeLabel) activeFilters.push({ label: workModeLabel, clear: { workMode: "" } });
  if (location) activeFilters.push({ label: location, clear: { location: "" } });
  if (company) activeFilters.push({ label: company, clear: { company: "" } });
  if (salaryLabel) activeFilters.push({ label: salaryLabel, clear: { minSalary: "", maxSalary: "" } });

  const summary = [searchTerm, company, categoryLabel].filter(Boolean).join(" · ");

  return (
    <div className="flex flex-col bg-gray-50 font-[family-name:var(--font-roboto)]">
      <SearchBand key={searchTerm} initialQuery={searchTerm} onSearch={(term) => updateParams({ searchTerm: term })} />

      <nav aria-label="Ścieżka nawigacji" className="px-4 pt-5 text-[13px] sm:px-8 xl:px-[120px]">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="font-medium text-gray-600 hover:text-gray-900">
              Strona główna
            </Link>
          </li>
          <li aria-hidden="true" className="font-medium text-gray-600">/</li>
          <li>
            {searchTerm ? (
              <Link href="/offers" className="font-medium text-gray-600 hover:text-gray-900">
                Oferty pracy
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold text-gray-900">Oferty pracy</span>
            )}
          </li>
          {searchTerm && (
            <>
              <li aria-hidden="true" className="font-medium text-gray-600">/</li>
              <li aria-current="page" className="font-semibold text-gray-900">
                „{searchTerm}”
              </li>
            </>
          )}
        </ol>
      </nav>

      <div className="flex flex-col gap-8 px-4 pt-6 pb-20 sm:px-8 lg:flex-row xl:px-[120px]">
        <aside className="lg:w-[300px] lg:shrink-0">
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="offer-filters"
            onClick={() => setFiltersOpen((open) => !open)}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white text-[15px] font-semibold text-gray-900 lg:hidden"
          >
            <Icon src="/icons/filter.svg" width={15.5} height={14} box={18} />
            {filtersOpen ? "Ukryj filtry" : "Pokaż filtry"}
            {activeFilters.length > 0 && (
              <span className="rounded-full bg-blue-700 px-2 text-xs text-white">{activeFilters.length}</span>
            )}
          </button>
          <div id="offer-filters" className={`${filtersOpen ? "mt-4 block" : "hidden"} lg:mt-0 lg:block`}>
            <OfferFilters values={filters} onChange={updateParams} onClear={clearFilters} />
          </div>
        </aside>

        <section aria-labelledby="offers-results-heading" aria-busy={isLoading} className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-end gap-x-2.5 gap-y-1">
              <h1 id="offers-results-heading" tabIndex={-1} className="text-[26px] font-bold tracking-[-0.01em] text-gray-900 focus:outline-none">
                {isLoading ? "Oferty pracy" : `${totalCount.toLocaleString("pl-PL")} ${offersLabel(totalCount)}`}
              </h1>
              {summary && <p className="pb-1 text-[15px] text-gray-600">{summary}</p>}
            </div>
            <ViewToggle view={view} onChange={setView} />
          </div>

          {(activeFilters.length > 0 || searchTerm) && (
            <ul className="flex flex-wrap items-center gap-2" aria-label="Aktywne filtry">
              {searchTerm && (
                <li>
                  <button
                    type="button"
                    onClick={() => updateParams({ searchTerm: "" })}
                    aria-label={`Usuń wyszukiwanie: ${searchTerm}`}
                    className="flex items-center gap-1.5 rounded-full bg-blue-50 py-1.5 pr-2 pl-3 text-[13px] font-medium text-blue-900 hover:bg-blue-100"
                  >
                    „{searchTerm}”
                    <Icon src="/icons/x-blue.svg" width={9} height={9} box={14} />
                  </button>
                </li>
              )}
              {activeFilters.map((f) => (
                <li key={f.label}>
                  <button
                    type="button"
                    onClick={() => updateParams(f.clear)}
                    aria-label={`Usuń filtr: ${f.label}`}
                    className="flex items-center gap-1.5 rounded-full bg-blue-50 py-1.5 pr-2 pl-3 text-[13px] font-medium text-blue-900 hover:bg-blue-100"
                  >
                    {f.label}
                    <Icon src="/icons/x-blue.svg" width={9} height={9} box={14} />
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => pushParams(new URLSearchParams())}
                  className="px-1 text-[13px] font-semibold text-blue-700 hover:text-blue-800"
                >
                  Wyczyść wszystko
                </button>
              </li>
            </ul>
          )}

          <p role="status" className="sr-only">
            {isLoading
              ? "Ładowanie ofert..."
              : error
                ? ""
                : offers.length === 0
                  ? "Brak ofert spełniających wybrane kryteria."
                  : `Znaleziono ${totalCount} ofert. Strona ${page} z ${Math.max(totalPages, 1)}.`}
          </p>

          {error && (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          {isLoading ? (
            <div aria-hidden="true" className="flex flex-col gap-4">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="h-[134px] animate-pulse rounded-2xl border border-gray-200 bg-white" />
              ))}
            </div>
          ) : offers.length === 0 && !error ? (
            <div className="rounded-2xl border border-gray-300 bg-white px-6 py-14 text-center">
              <p className="text-lg font-semibold text-gray-900">Brak ofert spełniających wybrane kryteria</p>
              <p className="mt-1 text-sm text-gray-600">Spróbuj zmienić filtry lub wyszukiwaną frazę.</p>
              <button
                type="button"
                onClick={() => pushParams(new URLSearchParams())}
                className="mt-5 h-10 rounded-[10px] border border-gray-300 px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50"
              >
                Wyczyść wszystko
              </button>
            </div>
          ) : view === "list" ? (
            <ul className="flex flex-col gap-4">
              {offers.map((offer) => (
                <li key={offer.id}>
                  <OfferRow offer={offer} />
                </li>
              ))}
            </ul>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {offers.map((offer) => (
                <li key={offer.id} className="flex">
                  <div className="flex w-full flex-col [&>article]:flex-1">
                    <JobCard job={toCardData(offer)} />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {!isLoading && <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />}
        </section>
      </div>
    </div>
  );
}

export default function OffersPage() {
  return (
    <Suspense fallback={<div role="status" className="min-h-[60vh] bg-gray-50 p-8">Ładowanie widoku ofert...</div>}>
      <OffersContent />
    </Suspense>
  );
}
