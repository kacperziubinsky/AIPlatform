"use client";

import { useEffect, useState } from "react";
import { fetchJobOffers } from "@/services/offer-service";
import { formatSalary, salaryTypeLabel, hasSalary, timeAgo } from "@/lib/offer-format";
import { CATEGORY_OPTIONS, EXPERIENCE_OPTIONS, JobOffer, dictionaryLabel } from "@/types/offer";
import { offerPlace } from "@/lib/offer-format";
import JobCard, { JobCardData } from "./JobCard";
import SectionHeader from "./SectionHeader";

const OFFERS_COUNT = 6;

export function toCardData(offer: JobOffer): JobCardData {
  const meta = [offer.company, offerPlace(offer), dictionaryLabel(CATEGORY_OPTIONS, offer.category), dictionaryLabel(EXPERIENCE_OPTIONS, offer.experience)]
    .filter((part) => part && part !== "—")
    .join(" · ");

  return {
    id: offer.id,
    href: `/offers/${offer.id}`,
    title: offer.title,
    company: offer.company,
    meta,
    salary: hasSalary(offer) ? `${formatSalary(offer)} ${salaryTypeLabel(offer.salaryType)}` : formatSalary(offer),
    tags: (offer.stack ?? []).slice(0, 3),
    postedAgo: timeAgo(offer.createdOn),
  };
}

function CardSkeleton() {
  return <div aria-hidden="true" className="h-[251px] animate-pulse rounded-2xl border border-gray-200 bg-white" />;
}

export default function NewOffers() {
  const [jobs, setJobs] = useState<JobCardData[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchJobOffers({ page: 1, pageSize: OFFERS_COUNT })
      .then((data) => {
        const items = data.items ?? [];
        if (!cancelled) setJobs(items.map(toCardData));
      })
      .catch(() => {
        if (cancelled) return;
        setJobs([]);
        setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section aria-labelledby="new-offers-title" aria-busy={jobs === null} className="flex flex-col gap-8 bg-gray-50 px-4 py-14 sm:px-8 md:py-[72px] xl:px-[120px]">
      <SectionHeader
        id="new-offers-title"
        title="Najnowsze oferty"
        subtitle="Świeże ogłoszenia od sprawdzonych pracodawców"
        linkHref="/offers"
        linkLabel="Zobacz wszystkie oferty"
      />

      {jobs !== null && jobs.length === 0 ? (
        <p role={error ? "alert" : undefined} className="rounded-2xl border border-gray-300 bg-white px-6 py-10 text-center text-[15px] text-gray-600">
          {error ? "Nie udało się pobrać ofert. Spróbuj odświeżyć stronę." : "Nie ma jeszcze opublikowanych ofert."}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {jobs === null
            ? Array.from({ length: OFFERS_COUNT }, (_, i) => <CardSkeleton key={i} />)
            : jobs.map((job) => <JobCard key={job.id} job={job} />)}
        </div>
      )}
    </section>
  );
}
