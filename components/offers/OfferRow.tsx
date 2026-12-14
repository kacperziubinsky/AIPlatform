"use client";

import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/ui/icon";
import CompanyLogo from "@/components/home/CompanyLogo";
import { CATEGORY_OPTIONS, EXPERIENCE_OPTIONS, JobOffer, dictionaryLabel } from "@/types/offer";
import { formatSalary, salaryPeriodLabel, isNewOffer, offerPlace, timeAgo } from "@/lib/offer-format";

export default function OfferRow({ offer }: { offer: JobOffer }) {
  const [saved, setSaved] = useState(false);
  const category = dictionaryLabel(CATEGORY_OPTIONS, offer.category);
  const experience = dictionaryLabel(EXPERIENCE_OPTIONS, offer.experience);
  const details = [category, experience].filter((part) => part !== "—").join(" · ");
  const place = offerPlace(offer);
  const href = `/offers/${offer.id}`;

  return (
    <article className="group relative flex flex-col gap-4 rounded-2xl border-[1.5px] border-gray-300 bg-white p-5 transition-[border-color,box-shadow] hover:border-blue-700 hover:shadow-[0_4px_6px_rgba(0,0,0,0.07)] sm:flex-row">
      <div className="flex min-w-0 flex-1 gap-4">
        <span className="hidden sm:block">
          <CompanyLogo name={offer.company} size="row" />
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-lg font-semibold text-gray-900">
              <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl">
                {offer.title}
              </Link>
            </h3>
            {isNewOffer(offer.createdOn) && (
              <span className="rounded-md bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">Nowa</span>
            )}
          </div>
          <p className="text-sm font-medium text-gray-600">{offer.company}</p>

          <ul className="flex flex-wrap items-center gap-x-[18px] gap-y-1 text-sm text-gray-800">
            {details && (
              <li className="flex items-center gap-1.5">
                <Icon src="/icons/briefcase-sm.svg" width={13.8} height={13.1333} box={16} />
                {details}
              </li>
            )}
            {place && (
              <li className="flex items-center gap-1.5">
                <Icon src="/icons/pin.svg" width={11.4} height={14.3} box={16} />
                {place}
              </li>
            )}
            <li className="flex items-center gap-1.5">
              <Icon src="/icons/clock-sm.svg" width={13.8} height={13.8} box={16} />
              {timeAgo(offer.createdOn)}
            </li>
          </ul>

          {offer.stack?.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 pt-1" aria-label="Technologie">
              {offer.stack.slice(0, 5).map((tech) => (
                <li key={tech} className="rounded-lg bg-gray-100 px-2.5 py-1 text-[13px] font-medium text-gray-800">
                  {tech}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2.5 sm:flex-col sm:items-end sm:justify-start">
        <div className="flex flex-col sm:items-end sm:gap-2.5">
          <p className="text-lg font-bold whitespace-nowrap text-green-700">{formatSalary(offer)}</p>
          {salaryPeriodLabel(offer) && <p className="text-xs text-gray-600">{salaryPeriodLabel(offer)}</p>}
        </div>
        <div className="relative z-10 flex gap-2 sm:pt-1">
          <button
            type="button"
            onClick={() => setSaved((s) => !s)}
            aria-pressed={saved}
            aria-label={saved ? `Usuń z zapisanych: ${offer.title}` : `Zapisz ofertę: ${offer.title}`}
            className="flex size-10 items-center justify-center rounded-[10px] border border-gray-300 bg-white transition-colors hover:bg-gray-50"
          >
            {saved ? (
              <Icon src="/icons/heart-md.svg" width={14.2} height={13.2139} />
            ) : (
              <Icon src="/icons/heart-outline.svg" width={15.1333} height={14.0377} />
            )}
          </button>
          <Link
            href={`${href}?apply=1`}
            aria-label={`Aplikuj: ${offer.title}`}
            className="flex h-10 items-center rounded-[10px] border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 transition-colors group-hover:border-blue-700 group-hover:bg-blue-700 group-hover:text-white"
          >
            Aplikuj
          </Link>
        </div>
      </div>
    </article>
  );
}
