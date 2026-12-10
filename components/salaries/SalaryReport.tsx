"use client";

import Link from "next/link";
import { formatPln, useOfferStats } from "@/lib/use-offer-stats";
import SalaryBars, { salaryRows } from "./SalaryBars";

const card = "rounded-2xl border border-gray-300 bg-white p-5 sm:p-6";

function StatTile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <li className={`${card} flex flex-col gap-1`}>
      <p className="text-[13px] font-medium text-gray-600">{label}</p>
      <p className="text-[28px] font-bold text-gray-900 tabular-nums">{value}</p>
      {detail && <p className="text-sm text-gray-600">{detail}</p>}
    </li>
  );
}

export default function SalaryReport() {
  const stats = useOfferStats();
  const rows = salaryRows(stats?.categories ?? []);
  const withoutData = (stats?.categories ?? []).filter((c) => c.averageSalary === undefined);

  return (
    <div className="flex flex-col gap-8 bg-gray-50 px-4 pt-8 pb-20 sm:px-8 xl:px-[120px]" aria-busy={stats === undefined}>
      {stats === undefined ? (
        <div aria-hidden="true" className="flex flex-col gap-6">
          <div className="grid gap-5 md:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="h-[118px] animate-pulse rounded-2xl border border-gray-200 bg-white" />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-2xl border border-gray-200 bg-white" />
        </div>
      ) : stats === null ? (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
          Nie udało się pobrać danych o zarobkach. Spróbuj odświeżyć stronę.
        </p>
      ) : rows.length === 0 ? (
        <div className={`${card} text-center`}>
          <p className="text-lg font-semibold text-gray-900">Brak danych o zarobkach</p>
          <p className="mt-1 text-sm text-gray-600">Raport pojawi się, gdy aktywne oferty będą miały podane wynagrodzenie.</p>
          <Link href="/offers" className="mt-4 inline-block text-sm font-semibold text-blue-700 hover:text-blue-800">
            Przeglądaj oferty
          </Link>
        </div>
      ) : (
        <>
          <ul className="grid gap-5 md:grid-cols-3">
            <StatTile label="Najwyżej płatna kategoria" value={formatPln(rows[0].averageSalary)} detail={rows[0].label} />
            <StatTile
              label="Najniżej płatna kategoria"
              value={formatPln(rows[rows.length - 1].averageSalary)}
              detail={rows[rows.length - 1].label}
            />
            <StatTile
              label="Aktywne oferty"
              value={stats.totalOffers.toLocaleString("pl-PL")}
              detail={`${stats.companies.length.toLocaleString("pl-PL")} ${stats.companies.length === 1 ? "pracodawca" : "pracodawców"}`}
            />
          </ul>

          <section aria-labelledby="salary-categories" className={`${card} flex flex-col gap-4`}>
            <div className="flex flex-col gap-1">
              <h2 id="salary-categories" className="text-[20px] font-bold text-gray-900">
                Średnie wynagrodzenie według kategorii
              </h2>
              <p className="text-sm text-gray-600">Kliknij „Oferty”, aby zobaczyć ogłoszenia z danej kategorii.</p>
            </div>
            <SalaryBars rows={rows} showCounts />
            {withoutData.length > 0 && (
              <p className="border-t border-gray-200 pt-4 text-sm text-gray-600">
                Brak danych o wynagrodzeniu: {withoutData.map((c) => c.label).join(", ")}.
              </p>
            )}
          </section>

          <section aria-labelledby="salary-method" className={`${card} flex flex-col gap-2`}>
            <h2 id="salary-method" className="text-[17px] font-bold text-gray-900">
              Jak liczymy średnie?
            </h2>
            <p className="text-sm leading-relaxed text-gray-600">
              Bierzemy pod uwagę tylko aktywne ogłoszenia (niewygasłe i nieusunięte) z podanym wynagrodzeniem. Średnia to
              suma wynagrodzeń podzielona przez liczbę takich ofert w kategorii, więc przy małej liczbie ogłoszeń jedna
              oferta może mocno ją przesunąć — sprawdź liczbę ofert obok każdej kategorii.
            </p>
            <p className="text-sm text-gray-600">
              Szukasz konkretnych widełek?{" "}
              <Link href="/offers" className="font-semibold text-blue-700 hover:text-blue-800">
                Filtruj oferty po wynagrodzeniu
              </Link>
              .
            </p>
          </section>
        </>
      )}
    </div>
  );
}
