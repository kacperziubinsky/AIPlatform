"use client";

import Link from "next/link";
import { useOfferStats } from "@/lib/use-offer-stats";
import CompanyLogo from "./CompanyLogo";
import SectionHeader from "./SectionHeader";

const MAX_COMPANIES = 12;

export default function TopEmployers() {
  const stats = useOfferStats();
  if (!stats || stats.companies.length === 0) return null;
  const companies = stats.companies.slice(0, MAX_COMPANIES);

  return (
    <section aria-labelledby="employers-title" className="flex flex-col gap-8 bg-white px-4 py-14 sm:px-8 md:pt-[72px] md:pb-20 xl:px-[120px]">
      <SectionHeader
        id="employers-title"
        title="Pracodawcy"
        subtitle="Firmy, które teraz rekrutują"
        linkHref="/employers"
        linkLabel="Wszyscy pracodawcy"
      />

      <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
        {companies.map((name) => (
          <li key={name}>
            <Link
              href={`/offers?company=${encodeURIComponent(name)}`}
              className="flex h-full flex-col items-center gap-2.5 rounded-2xl border border-gray-300 bg-white px-4 py-6 text-center transition-colors hover:border-gray-400"
            >
              <CompanyLogo name={name} size="lg" />
              <span className="text-[15px] font-semibold break-words text-gray-900">{name}</span>
              <span className="text-[13px] font-medium text-blue-700">Zobacz oferty</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
