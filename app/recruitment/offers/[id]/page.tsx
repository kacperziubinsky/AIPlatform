"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { fetchJobOfferById } from "@/services/offer-service";
import { formatDate, formatSalary, offerPlace, salaryPeriodLabel } from "@/lib/offer-format";
import { CATEGORY_OPTIONS, EXPERIENCE_OPTIONS, JobOffer, WORK_MODE_OPTIONS, dictionaryLabel } from "@/types/offer";

interface OfferReviewPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; updated?: string }>;
}

const card = "bg-white border border-gray-200 rounded-2xl p-6 shadow-sm";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-gray-600">{label}</dt>
      <dd className="mt-0.5 font-medium text-gray-900">{children}</dd>
    </div>
  );
}

export default function OfferReviewPage({ params, searchParams }: OfferReviewPageProps) {
  const { id } = use(params);
  const { created, updated } = use(searchParams);
  const [offer, setOffer] = useState<JobOffer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    fetchJobOfferById(id)
      .then(setOffer)
      .catch((err) => setError(err instanceof Error ? err.message : "Nie udało się pobrać oferty."));
  }, [id]);

  useEffect(() => {
    if (offer) headingRef.current?.focus();
  }, [offer]);

  const notice = created ? "Oferta została opublikowana." : updated ? "Zmiany zostały zapisane." : null;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto w-full max-w-2xl space-y-4">
        <Link href="/recruitment" className="inline-flex text-sm text-gray-600 hover:text-gray-800">
          <span aria-hidden="true">← </span>Powrót do moich ofert
        </Link>

        {error ? (
          <div role="alert" className="p-6 bg-red-50 border border-red-200 rounded-xl text-red-700">{error}</div>
        ) : !offer ? (
          <div role="status" className="h-96 bg-gray-100 animate-pulse rounded-2xl border border-gray-200">
            <span className="sr-only">Ładowanie oferty...</span>
          </div>
        ) : (
          <>
            {notice && (
              <div role="status" className="p-4 bg-lime-50 border border-lime-200 text-lime-900 rounded-xl text-sm">
                <p className="font-semibold">{notice}</p>
                <p className="mt-0.5">Sprawdź podsumowanie poniżej. Jeśli coś się nie zgadza, możesz od razu edytować ofertę.</p>
              </div>
            )}

            <article aria-labelledby="offer-review-title" className={`${card} space-y-6`}>
              <header className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Podgląd oferty</p>
                  <h1 id="offer-review-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-gray-900 focus:outline-none">
                    {offer.title}
                  </h1>
                  {offer.company && <p className="mt-0.5 font-medium text-gray-600">{offer.company}</p>}
                </div>
                <Link
                  href={`/recruitment/offers/${offer.id}/edit`}
                  className="bg-lime-700 hover:bg-lime-800 text-white font-medium py-2.5 px-4 rounded-lg"
                >
                  Edytuj ofertę
                </Link>
              </header>

              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Wynagrodzenie">
                  <span className="text-green-700">{formatSalary(offer)}</span> {salaryPeriodLabel(offer)}
                </Field>
                <Field label="Kategoria">{dictionaryLabel(CATEGORY_OPTIONS, offer.category)}</Field>
                <Field label="Doświadczenie">{dictionaryLabel(EXPERIENCE_OPTIONS, offer.experience)}</Field>
                <Field label="Tryb pracy">{offerPlace(offer) || dictionaryLabel(WORK_MODE_OPTIONS, offer.workMode)}</Field>
                <Field label="Okres publikacji">
                  {formatDate(offer.startDate)} – {formatDate(offer.endDate)}
                </Field>
              </dl>

              {offer.stack?.length > 0 && (
                <section aria-labelledby="offer-review-stack">
                  <h2 id="offer-review-stack" className="text-sm text-gray-600 mb-2">Technologie</h2>
                  <ul className="flex flex-wrap gap-2">
                    {offer.stack.map((tech) => (
                      <li key={tech} className="rounded-lg bg-gray-100 px-2.5 py-1 text-[13px] font-medium text-gray-800">
                        {tech}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section aria-labelledby="offer-review-description">
                <h2 id="offer-review-description" className="text-sm text-gray-600 mb-1">Opis</h2>
                <p className="text-gray-800 whitespace-pre-line">{offer.description}</p>
              </section>

              <section aria-labelledby="offer-review-requirements">
                <h2 id="offer-review-requirements" className="text-sm text-gray-600 mb-2">Wymagania</h2>
                {offer.requirements.length === 0 ? (
                  <p className="text-sm italic text-gray-600">Brak wymagań.</p>
                ) : (
                  <ul className="divide-y divide-gray-100 border border-gray-100 rounded-lg">
                    {offer.requirements.map((req) => (
                      <li key={req.id ?? req.name} className="p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-gray-800">{req.name}</span>
                          <span className="flex items-center gap-2">
                            <span
                              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                req.isRequired ? "bg-red-100 text-red-800" : "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {req.isRequired ? "Wymagane" : "Mile widziane"}
                            </span>
                            <span className="text-gray-600">waga {req.weight}</span>
                          </span>
                        </div>
                        {req.description && <p className="mt-1 text-gray-600">{req.description}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </article>

            <nav aria-label="Dalsze kroki" className="flex flex-wrap gap-3 text-sm font-medium">
              <Link
                href={`/offers/${offer.id}`}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-800 hover:bg-gray-50"
              >
                Zobacz jak kandydat
              </Link>
              <Link
                href={`/recruitment/offers/${offer.id}/applications`}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-800 hover:bg-gray-50"
              >
                Aplikacje
              </Link>
              <Link href="/create-offer" className="rounded-lg px-4 py-2.5 text-lime-700 hover:text-lime-800">
                <span aria-hidden="true">+ </span>Dodaj kolejną ofertę
              </Link>
            </nav>
          </>
        )}
      </div>
    </div>
  );
}
