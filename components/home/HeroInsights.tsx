"use client";

import Link from "next/link";
import { useOfferStats } from "@/lib/use-offer-stats";

const plural = (n: number, one: string, few: string, many: string) => {
  if (n === 1) return one;
  const lastTwo = n % 100;
  const last = n % 10;
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
};

export default function HeroInsights() {
  const stats = useOfferStats();
  if (!stats) return <div aria-hidden="true" className="h-[84px]" />;

  const popular = stats.categories.filter((c) => c.count > 0).sort((a, b) => b.count - a.count).slice(0, 6);
  const counters = [
    { value: stats.totalOffers, label: plural(stats.totalOffers, "aktywna oferta", "aktywne oferty", "aktywnych ofert") },
    { value: stats.companies.length, label: plural(stats.companies.length, "pracodawca", "pracodawców", "pracodawców") },
  ];

  return (
    <>
      {popular.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm font-medium text-gray-600">Popularne:</span>
          {popular.map((category) => (
            <Link
              key={category.value}
              href={`/offers?category=${category.value}`}
              className="rounded-full border border-gray-300 bg-white px-3 py-1.5 text-[13px] font-medium text-gray-900 transition-colors hover:border-gray-400 hover:bg-gray-100"
            >
              {category.label}
            </Link>
          ))}
        </div>
      )}

      <dl className="flex flex-wrap justify-center gap-x-12 gap-y-3 pt-4">
        {counters.map((stat) => (
          <div key={stat.label} className="flex flex-row-reverse items-center gap-2">
            <dt className="text-[15px] text-gray-600">{stat.label}</dt>
            <dd className="text-[22px] font-bold text-gray-900">{stat.value.toLocaleString("pl-PL")}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
