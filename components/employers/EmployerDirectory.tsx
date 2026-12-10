"use client";

import { useId, useState } from "react";
import Link from "next/link";
import Icon from "@/components/ui/icon";
import CompanyLogo from "@/components/home/CompanyLogo";
import { useOfferStats } from "@/lib/use-offer-stats";

const companiesLabel = (n: number) => {
  if (n === 1) return "firma";
  const lastTwo = n % 100;
  const last = n % 10;
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? "firmy" : "firm";
};

export default function EmployerDirectory() {
  const stats = useOfferStats();
  const [query, setQuery] = useState("");
  const inputId = useId();

  const companies = stats?.companies ?? [];
  const needle = query.trim().toLocaleLowerCase("pl-PL");
  const visible = needle ? companies.filter((c) => c.toLocaleLowerCase("pl-PL").includes(needle)) : companies;

  return (
    <div className="flex flex-col gap-6 bg-gray-50 px-4 pt-8 pb-20 sm:px-8 xl:px-[120px]" aria-busy={stats === undefined}>
      {stats === null ? (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
          Nie udało się pobrać listy pracodawców. Spróbuj odświeżyć stronę.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p role="status" className="text-[15px] text-gray-600">
              {stats === undefined
                ? "Ładowanie pracodawców..."
                : needle
                  ? `Znaleziono ${visible.length} z ${companies.length} ${companiesLabel(companies.length)}`
                  : `${companies.length} ${companiesLabel(companies.length)} rekrutuje`}
            </p>
            <div className="flex h-11 items-center gap-2.5 rounded-[10px] border border-gray-300 bg-white px-3.5 focus-within:border-blue-700 focus-within:ring-2 focus-within:ring-blue-700/20 sm:w-80">
              <Icon src="/icons/search-sm.svg" width={15.1333} height={15.1333} box={20} />
              <label htmlFor={inputId} className="sr-only">
                Szukaj firmy
              </label>
              <input
                id={inputId}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Szukaj firmy"
                className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-gray-900 focus:outline-none"
              />
            </div>
          </div>

          {stats === undefined ? (
            <ul aria-hidden="true" className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {Array.from({ length: 12 }, (_, i) => (
                <li key={i} className="h-[150px] animate-pulse rounded-2xl border border-gray-200 bg-white" />
              ))}
            </ul>
          ) : visible.length === 0 ? (
            <div className="rounded-2xl border border-gray-300 bg-white px-6 py-14 text-center">
              <p className="text-lg font-semibold text-gray-900">
                {companies.length === 0 ? "Żadna firma nie ma teraz aktywnych ofert" : "Brak firm pasujących do wyszukiwania"}
              </p>
              <Link href="/offers" className="mt-3 inline-block text-sm font-semibold text-blue-700 hover:text-blue-800">
                Przeglądaj wszystkie oferty
              </Link>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {visible.map((name) => (
                <li key={name}>
                  <Link
                    href={`/offers?company=${encodeURIComponent(name)}`}
                    className="flex h-full flex-col items-center gap-2.5 rounded-2xl border border-gray-300 bg-white px-4 py-6 text-center transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <CompanyLogo name={name} size="lg" />
                    <span className="text-[15px] font-semibold break-words text-gray-900">{name}</span>
                    <span className="text-[13px] font-medium text-blue-700">Zobacz oferty</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
