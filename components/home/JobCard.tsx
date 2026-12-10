"use client";

import { useState } from "react";
import Icon from "@/components/ui/icon";
import Link from "next/link";
import CompanyLogo from "./CompanyLogo";

export interface JobCardData {
  id: string;
  href: string;
  title: string;
  company: string;
  meta: string;
  salary: string;
  tags: string[];
  postedAgo: string;
  logoColor?: string;
}

export default function JobCard({ job }: { job: JobCardData }) {
  const [saved, setSaved] = useState(false);

  return (
    <article className="relative flex flex-col gap-3.5 rounded-2xl border border-gray-300 bg-white p-5 transition-colors hover:border-gray-400">
      <div className="flex items-center justify-between">
        <CompanyLogo name={job.company} color={job.logoColor} />
        <button
          type="button"
          onClick={() => setSaved((s) => !s)}
          aria-pressed={saved}
          aria-label={saved ? `Usuń z zapisanych: ${job.title}` : `Zapisz ofertę: ${job.title}`}
          className="relative z-10 -m-2 flex size-9 items-center justify-center rounded-full transition-colors hover:bg-gray-100"
        >
          {saved ? (
            <Icon src="/icons/heart-md.svg" width={14.2} height={13.2139} />
          ) : (
            <Icon src="/icons/heart-outline.svg" width={15.1333} height={14.0377} />
          )}
        </button>
      </div>

      <div className="flex flex-col gap-1">
        <h3 className="text-[17px] font-semibold text-gray-900">
          <Link href={job.href} className="after:absolute after:inset-0 after:rounded-2xl">
            {job.title}
          </Link>
        </h3>
        <p className="text-sm text-gray-600">{job.meta}</p>
      </div>

      <p className="text-[15px] font-semibold text-green-700">{job.salary}</p>

      {job.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Technologie">
          {job.tags.map((tag) => (
            <li key={tag} className="rounded-lg bg-gray-100 px-2.5 py-1 text-[13px] font-medium text-gray-800">
              {tag}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex items-start justify-between border-t border-gray-300 pt-3">
        <span className="text-[13px] text-gray-600">{job.postedAgo}</span>
        <span aria-hidden="true" className="flex items-center gap-1 text-[13px] font-semibold text-blue-700">
          Szczegóły
          <span className="flex size-3.5 items-center justify-center">
            <Icon src="/icons/arrow-right-sm.svg" width={10.1667} height={9} />
          </span>
        </span>
      </div>
    </article>
  );
}
