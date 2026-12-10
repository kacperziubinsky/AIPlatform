"use client";

import Icon from "@/components/ui/icon";
import Link from "next/link";
import { offersLabel } from "@/lib/offer-format";
import { formatPln, useOfferStats } from "@/lib/use-offer-stats";
import { Category } from "@/types/offer";
import SectionHeader from "./SectionHeader";

type IconSpec = { src: string; width: number; height: number };

const CODE: IconSpec = { src: "/icons/cat-code.svg", width: 18.5, height: 16.6671 };
const CATEGORY_ICONS: Partial<Record<number, IconSpec>> = {
  [Category.Ai]: { src: "/icons/cat-chart.svg", width: 20.3333, height: 16.6667 },
  [Category.Pm]: { src: "/icons/cat-users.svg", width: 20.3333, height: 17.5833 },
};

export default function Categories() {
  const stats = useOfferStats();
  if (stats === null) return null;

  return (
    <section
      aria-labelledby="categories-title"
      aria-busy={stats === undefined}
      className="flex flex-col gap-8 bg-white px-4 py-14 sm:px-8 md:py-[72px] xl:px-[120px]"
    >
      <SectionHeader
        id="categories-title"
        title="Przeglądaj według kategorii"
        subtitle="Wybierz obszar i zobacz aktualne oferty"
        linkHref="/offers"
        linkLabel="Wszystkie oferty"
      />

      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stats === undefined
          ? Array.from({ length: 6 }, (_, i) => (
              <li key={i} aria-hidden="true" className="h-[90px] animate-pulse rounded-2xl border border-gray-200 bg-white" />
            ))
          : stats.categories.map((cat) => {
              const icon = CATEGORY_ICONS[cat.value] ?? CODE;
              return (
                <li key={cat.value}>
                  <Link
                    href={`/offers?category=${cat.value}`}
                    className="group flex h-full items-center gap-3.5 rounded-2xl border border-gray-300 bg-white p-5 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                      <Icon src={icon.src} width={icon.width} height={icon.height} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-base font-semibold text-gray-900">{cat.label}</span>
                      <span className="text-[13px] text-gray-600">
                        {cat.count.toLocaleString("pl-PL")} {offersLabel(cat.count)}
                        {cat.averageSalary !== undefined && <> · śr. {formatPln(cat.averageSalary)}</>}
                      </span>
                    </span>
                    <span className="flex size-[18px] shrink-0 items-center justify-center transition-transform group-hover:translate-x-0.5">
                      <Icon src="/icons/chevron-right.svg" width={6.5} height={11} />
                    </span>
                  </Link>
                </li>
              );
            })}
      </ul>
    </section>
  );
}
