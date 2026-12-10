"use client";

import SalaryBars, { salaryRows } from "@/components/salaries/SalaryBars";
import { useOfferStats } from "@/lib/use-offer-stats";
import SectionHeader from "./SectionHeader";

export default function SalaryOverview() {
  const stats = useOfferStats();
  const rows = salaryRows(stats?.categories ?? []);

  if (stats === null || (stats && rows.length === 0)) return null;

  return (
    <section
      aria-labelledby="salaries-title"
      aria-busy={stats === undefined}
      className="flex flex-col gap-8 bg-white px-4 pb-14 sm:px-8 md:pb-[72px] xl:px-[120px]"
    >
      <SectionHeader
        id="salaries-title"
        title="Zarobki w kategoriach"
        subtitle="Średnie wynagrodzenie (netto / mies.) w aktywnych ofertach"
        linkHref="/salaries"
        linkLabel="Pełny raport zarobków"
      />

      <div className="rounded-2xl border border-gray-300 bg-white p-5 sm:p-6">
        {stats === undefined ? (
          <div aria-hidden="true" className="flex flex-col gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-8 animate-pulse rounded bg-gray-100" />
            ))}
          </div>
        ) : (
          <SalaryBars rows={rows} />
        )}
      </div>
    </section>
  );
}
