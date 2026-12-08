"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { fetchOfferApplications } from "@/services/application-service";
import { fetchJobOfferById } from "@/services/offer-service";
import {
  AI_STATUS_LABELS,
  ApplicationStatus,
  isAiInProgress,
  RecruiterApplication,
  STATUS_LABELS,
} from "@/types/applications";
import { JobOffer } from "@/types/offer";

interface OfferApplicationsPageProps {
  params: Promise<{ id: string }>;
}

function formatDate(date?: string) {
  if (!date || isNaN(Date.parse(date))) return "—";
  return new Date(date).toLocaleDateString("pl-PL");
}

function scoreClass(score: number) {
  if (score >= 75) return "text-lime-700";
  if (score >= 50) return "text-amber-700";
  return "text-red-700";
}

export default function OfferApplicationsPage({ params }: OfferApplicationsPageProps) {
  const { id } = use(params);
  const [offer, setOffer] = useState<JobOffer | null>(null);
  const [applications, setApplications] = useState<RecruiterApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "">("");
  const [sortBy, setSortBy] = useState<"newest" | "score">("newest");

  useEffect(() => {
    Promise.all([fetchJobOfferById(id).catch(() => null), fetchOfferApplications(id)])
      .then(([offerData, apps]) => {
        setOffer(offerData);
        setApplications(apps);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Nie udało się pobrać aplikacji."))
      .finally(() => setIsLoading(false));
  }, [id]);

  const aiInProgress = applications.some((app) => isAiInProgress(app.aiStatus));

  useEffect(() => {
    if (!aiInProgress) return;
    const timer = setInterval(() => {
      fetchOfferApplications(id).then(setApplications).catch(() => {});
    }, 5000);
    return () => clearInterval(timer);
  }, [aiInProgress, id]);

  const statusCounts = applications.reduce<Partial<Record<ApplicationStatus, number>>>((acc, app) => {
    acc[app.status] = (acc[app.status] ?? 0) + 1;
    return acc;
  }, {});

  const visible = applications
    .filter((app) => !statusFilter || app.status === statusFilter)
    .sort((a, b) =>
      sortBy === "score"
        ? (b.aiScore ?? -1) - (a.aiScore ?? -1)
        : Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <Link href="/recruitment" className="inline-flex text-sm text-gray-600 hover:text-gray-800 mb-6">
        <span aria-hidden="true">← </span>Powrót do rekrutacji
      </Link>

      <h1 className="text-3xl font-bold text-gray-900 mb-1">{offer?.title ?? "Aplikacje"}</h1>
      {offer?.company && <p className="text-gray-600 font-medium mb-6">{offer.company}</p>}

      {error && (
        <div role="alert" className="p-4 mb-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>
      )}

      {isLoading ? (
        <div className="space-y-4" role="status">
          <span className="sr-only">Ładowanie aplikacji...</span>
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-gray-100 animate-pulse rounded-lg border border-gray-200" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        !error && (
          <div className="text-center py-12 border rounded-lg bg-gray-50 text-gray-600">
            Brak aplikacji na tę ofertę.
          </div>
        )
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Filtruj według statusu" className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={statusFilter === ""}
                onClick={() => setStatusFilter("")}
                className={`text-sm px-3 py-1 rounded-full border transition-colors ${
                  statusFilter === "" ? "bg-lime-700 text-white border-lime-700" : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                }`}
              >
                Wszystkie ({applications.length})
              </button>
              {(Object.keys(statusCounts) as ApplicationStatus[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={statusFilter === s}
                  onClick={() => setStatusFilter(s)}
                  className={`text-sm px-3 py-1 rounded-full border transition-colors ${
                    statusFilter === s ? "bg-lime-700 text-white border-lime-700" : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {STATUS_LABELS[s]?.label ?? s} ({statusCounts[s]})
                </button>
              ))}
            </div>
            <label htmlFor="applications-sort" className="sr-only">
              Sortuj aplikacje
            </label>
            <select
              id="applications-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "newest" | "score")}
              className="p-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="newest">Najnowsze</option>
              <option value="score">Najwyższy wynik AI</option>
            </select>
          </div>

          <p role="status" className="sr-only">
            Wyświetlono {visible.length} z {applications.length} aplikacji.
          </p>
          <ul className="grid gap-3">
            {visible.map((app) => {
              const status = STATUS_LABELS[app.status];
              return (
                <li key={app.id}>
                <Link
                  href={`/recruitment/applications/${app.id}`}
                  className="p-4 border border-gray-200 rounded-lg bg-white shadow-sm hover:shadow-md transition-shadow flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm text-gray-600">
                      <span className="sr-only">Aplikacja, </span>Wysłano: {formatDate(app.createdAt)}
                    </p>
                    <p aria-hidden="true" className="text-xs text-gray-600 font-mono mt-1 break-all">{app.id}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-gray-600">Wynik AI<span className="sr-only">:</span></p>
                      {app.aiScore !== null ? (
                        <p className={`text-xl font-bold ${scoreClass(app.aiScore)}`}>
                          {app.aiScore}
                          <span className="sr-only"> na 100</span>
                        </p>
                      ) : (
                        <p className={`text-sm ${app.aiStatus === "Failed" ? "text-red-700" : "text-gray-600"}`}>
                          {AI_STATUS_LABELS[app.aiStatus] ?? app.aiStatus}
                        </p>
                      )}
                    </div>
                    <span className={`text-sm font-semibold px-3 py-1 rounded-full ${status?.className ?? ""}`}>
                      <span className="sr-only">Status: </span>
                      {status?.label ?? app.status}
                    </span>
                  </div>
                </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
