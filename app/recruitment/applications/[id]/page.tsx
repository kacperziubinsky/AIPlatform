"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  addEvaluation,
  changeApplicationStatus,
  fetchApplicationById,
  requestAiEvaluation,
} from "@/services/application-service";
import { fetchJobOfferById } from "@/services/offer-service";
import {
  AI_EVALUATION_COMMENT_MAX,
  AI_STATUS_LABELS,
  allowedNextStatuses,
  isAiInProgress,
  ApplicationStatus,
  MatchLevel,
  RecruiterApplication,
  STATUS_LABELS,
} from "@/types/applications";
import { JobOffer } from "@/types/offer";
import CandidateCard from "@/components/recruitment/candidate-card";

interface ApplicationPageProps {
  params: Promise<{ id: string }>;
}

const MATCH_LABELS: Record<MatchLevel, { label: string; className: string }> = {
  Full: { label: "Pełne", className: "bg-lime-100 text-lime-800" },
  Partial: { label: "Częściowe", className: "bg-amber-100 text-amber-800" },
  Weak: { label: "Słabe", className: "bg-orange-100 text-orange-800" },
  None: { label: "Brak", className: "bg-red-100 text-red-700" },
};

function formatDate(date?: string) {
  if (!date || isNaN(Date.parse(date))) return "—";
  return new Date(date).toLocaleString("pl-PL");
}

export default function RecruiterApplicationPage({ params }: ApplicationPageProps) {
  const { id } = use(params);
  const [application, setApplication] = useState<RecruiterApplication | null>(null);
  const [offer, setOffer] = useState<JobOffer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const [nextStatus, setNextStatus] = useState<ApplicationStatus | "">("");
  const [note, setNote] = useState("");
  const [score, setScore] = useState("");
  const [comment, setComment] = useState("");
  const [aiComment, setAiComment] = useState("");

  const reload = useCallback(async () => {
    setApplication(await fetchApplicationById(id));
  }, [id]);

  useEffect(() => {
    fetchApplicationById(id)
      .then((app) => {
        setApplication(app);
        return fetchJobOfferById(app.offerId).then(setOffer).catch(() => setOffer(null));
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Nie udało się pobrać aplikacji."))
      .finally(() => setIsLoading(false));
  }, [id]);

  const runAction = async (action: () => Promise<unknown>) => {
    setIsBusy(true);
    setActionError(null);
    try {
      await action();
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Wystąpił błąd.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleStatusChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nextStatus) return;
    runAction(async () => {
      await changeApplicationStatus(id, { status: nextStatus, note: note.trim() || undefined });
      setNextStatus("");
      setNote("");
    });
  };

  const handleAddEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(score);
    if (score === "" || isNaN(value) || value < 0 || value > 100) {
      setActionError("Ocena musi być liczbą od 0 do 100.");
      return;
    }
    runAction(async () => {
      await addEvaluation(id, { score: value, comment: comment.trim() || undefined });
      setScore("");
      setComment("");
    });
  };

  const handleAiEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    runAction(async () => {
      await requestAiEvaluation(id, { comment: aiComment });
      setAiComment("");
    });
  };

  const backHref = application ? `/recruitment/offers/${application.offerId}/applications` : "/recruitment";
  const status = application ? STATUS_LABELS[application.status] : null;
  const nextOptions = application ? allowedNextStatuses(application.status) : [];
  const aiInProgress = application ? isAiInProgress(application.aiStatus) : false;

  useEffect(() => {
    if (!aiInProgress) return;
    const timer = setInterval(() => reload().catch(() => {}), 5000);
    return () => clearInterval(timer);
  }, [aiInProgress, reload]);

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Link href={backHref} className="inline-flex text-sm text-gray-600 hover:text-gray-800 mb-6">
        <span aria-hidden="true">← </span>Powrót do listy aplikacji
      </Link>

      {isLoading ? (
        <div role="status" className="h-48 bg-gray-100 animate-pulse rounded-xl border border-gray-200">
          <span className="sr-only">Ładowanie aplikacji...</span>
        </div>
      ) : error || !application ? (
        <div role="alert" className="p-6 bg-red-50 border border-red-200 rounded-xl text-red-700">
          {error || "Aplikacja nie istnieje."}
        </div>
      ) : (
        <div className="space-y-6">
          <article className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap justify-between items-start gap-3">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Aplikacja</h1>
                <p className="text-xs text-gray-600 font-mono mt-1 break-all">
                  <span className="sr-only">Identyfikator: </span>
                  {application.id}
                </p>
              </div>
              <span role="status" className={`text-sm font-semibold px-3 py-1 rounded-full ${status?.className ?? ""}`}>
                <span className="sr-only">Status: </span>
                {status?.label ?? application.status}
              </span>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-600">Oferta</dt>
                <dd className="font-medium text-gray-900">
                  {offer ? `${offer.title}${offer.company ? ` — ${offer.company}` : ""}` : application.offerId}
                </dd>
              </div>
              <div>
                <dt className="text-gray-600">Wysłano</dt>
                <dd className="font-medium text-gray-900">{formatDate(application.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-gray-600">Wynik AI</dt>
                <dd className="font-medium text-gray-900" aria-live="polite">
                  {application.aiScore !== null ? `${application.aiScore} / 100` : AI_STATUS_LABELS[application.aiStatus] ?? application.aiStatus}
                </dd>
              </div>
            </dl>

            {application.aiError && (
              <p role="status" className={`text-sm ${aiInProgress ? "text-amber-700" : "text-red-700"}`}>
                {aiInProgress ? "Ostatnia próba oceny AI nie powiodła się, ponawiam: " : "Błąd oceny AI: "}
                {application.aiError}
              </p>
            )}

            <div>
              <h2 className="text-sm text-gray-600 mb-1">List motywacyjny</h2>
              <p className="text-gray-800 whitespace-pre-line">
                {application.coverLetter || <span className="italic text-gray-600">Brak</span>}
              </p>
            </div>
          </article>

          <CandidateCard applicationId={application.id} />

          {actionError && (
            <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
              {actionError}
            </div>
          )}

          <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Działania</h2>

            {nextOptions.length > 0 ? (
              <form onSubmit={handleStatusChange} className="space-y-3" aria-label="Zmiana statusu">
                <div className="flex flex-wrap gap-2">
                  <label htmlFor="next-status" className="sr-only">
                    Nowy status aplikacji
                  </label>
                  <select
                    id="next-status"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ApplicationStatus)}
                    className="flex-1 min-w-0 p-2.5 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="">Zmień status...</option>
                    {nextOptions.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s].label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={!nextStatus || isBusy}
                    className="bg-lime-700 hover:bg-lime-800 text-white font-medium py-2.5 px-4 rounded-lg disabled:opacity-50"
                  >
                    Zapisz<span className="sr-only"> status</span>
                  </button>
                </div>
                <label htmlFor="status-note" className="sr-only">
                  Notatka do zmiany statusu (opcjonalnie)
                </label>
                <input
                  id="status-note"
                  type="text"
                  value={note}
                  maxLength={1000}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Notatka (opcjonalnie)"
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm"
                />
              </form>
            ) : (
              <p className="text-sm text-gray-600">Status jest końcowy i nie może zostać zmieniony.</p>
            )}

            <form
              onSubmit={handleAiEvaluation}
              aria-labelledby="ai-evaluation-heading"
              className="space-y-2 pt-4 border-t border-gray-100"
            >
              <h3 id="ai-evaluation-heading" className="text-sm font-semibold text-gray-700">Ponowna ocena AI</h3>
              <label htmlFor="ai-evaluation-comment" className="block text-sm text-gray-600">
                Komentarz dla AI (opcjonalnie)
              </label>
              <textarea
                id="ai-evaluation-comment"
                rows={3}
                value={aiComment}
                maxLength={AI_EVALUATION_COMMENT_MAX}
                onChange={(e) => setAiComment(e.target.value)}
                disabled={aiInProgress}
                placeholder="Np. zwróć większą uwagę na doświadczenie komercyjne z Kubernetes."
                aria-describedby="ai-evaluation-comment-count"
                className="w-full p-2.5 border border-gray-300 rounded-lg text-sm disabled:bg-gray-50"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="submit"
                  disabled={isBusy || aiInProgress}
                  className="bg-white border border-lime-700 text-lime-800 hover:bg-lime-50 font-medium py-2.5 px-4 rounded-lg disabled:opacity-50"
                >
                  {aiInProgress ? "Ocena AI w toku..." : "Oceń ponownie przez AI"}
                </button>
                <p id="ai-evaluation-comment-count" className="text-xs text-gray-600">
                  <span className="sr-only">Wykorzystano znaków: </span>
                  {aiComment.length}/{AI_EVALUATION_COMMENT_MAX}
                </p>
              </div>
            </form>

            <form
              onSubmit={handleAddEvaluation}
              aria-labelledby="own-evaluation-heading"
              className="space-y-2 pt-4 border-t border-gray-100"
            >
              <h3 id="own-evaluation-heading" className="text-sm font-semibold text-gray-700">Twoja ocena</h3>
              <div className="flex flex-wrap gap-2">
                <label htmlFor="evaluation-score" className="sr-only">
                  Ocena od 0 do 100
                </label>
                <input
                  id="evaluation-score"
                  type="number"
                  min={0}
                  max={100}
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  placeholder="0–100"
                  className="w-28 p-2.5 border border-gray-300 rounded-lg text-sm"
                />
                <label htmlFor="evaluation-comment" className="sr-only">
                  Komentarz do oceny (opcjonalnie)
                </label>
                <input
                  id="evaluation-comment"
                  type="text"
                  value={comment}
                  maxLength={2000}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Komentarz (opcjonalnie)"
                  className="flex-1 min-w-0 p-2.5 border border-gray-300 rounded-lg text-sm"
                />
                <button
                  type="submit"
                  disabled={isBusy}
                  className="bg-lime-700 hover:bg-lime-800 text-white font-medium py-2.5 px-4 rounded-lg disabled:opacity-50"
                >
                  Dodaj<span className="sr-only"> ocenę</span>
                </button>
              </div>
            </form>
          </section>

          {application.history?.length > 0 && (
            <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Historia</h2>
              <ol className="relative border-l border-gray-200 ml-2 space-y-4">
                {[...application.history]
                  .sort((a, b) => Date.parse(b.changedAt) - Date.parse(a.changedAt))
                  .map((change, i) => (
                    <li key={i} className="ml-4">
                      <span aria-hidden="true" className="absolute -left-1.5 mt-1.5 w-3 h-3 rounded-full bg-lime-600 border-2 border-white" />
                      <p className="text-sm text-gray-800">
                        {change.fromStatus && (
                          <>
                            {STATUS_LABELS[change.fromStatus]?.label ?? change.fromStatus}
                            <span aria-hidden="true"> → </span>
                            <span className="sr-only"> zmieniono na </span>
                          </>
                        )}
                        <span className="font-semibold">{STATUS_LABELS[change.toStatus]?.label ?? change.toStatus}</span>
                      </p>
                      <p className="text-xs text-gray-600">
                        {formatDate(change.changedAt)} · {change.changedByRole === "Applicant" ? "Kandydat" : "Rekruter"}
                      </p>
                      {change.note && <p className="text-sm text-gray-600 mt-1 whitespace-pre-line">{change.note}</p>}
                    </li>
                  ))}
              </ol>
            </section>
          )}

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Oceny</h2>
            {application.evaluations.length === 0 ? (
              <p className="text-sm text-gray-600">Brak ocen.</p>
            ) : (
              application.evaluations.map((ev) => (
                <article key={ev.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-600">
                      {ev.source === "AI" ? "AI" : "Rekruter"} · {formatDate(ev.createdAt)}
                    </span>
                    <span className="text-xl font-bold text-gray-900">
                      <span className="sr-only">Wynik: </span>
                      {ev.score}
                      <span className="sr-only"> na 100</span>
                    </span>
                  </div>
                  {ev.comment && <p className="text-sm text-gray-700 whitespace-pre-line">{ev.comment}</p>}
                  {ev.breakdown.length > 0 && (
                    <ul className="divide-y divide-gray-100 border border-gray-100 rounded-lg">
                      {ev.breakdown.map((b) => (
                        <li key={b.requirementId} className="p-3 text-sm">
                          <div className="flex justify-between items-center gap-2">
                            <span className="font-medium text-gray-800">
                              {b.name}
                              {b.isRequired && (
                                <>
                                  <span aria-hidden="true" className="text-red-700"> *</span>
                                  <span className="sr-only"> (wymagane)</span>
                                </>
                              )}
                              <span className="text-gray-600 font-normal"> · waga {b.weight}</span>
                            </span>
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${MATCH_LABELS[b.level]?.className ?? ""}`}>
                              <span className="sr-only">Dopasowanie: </span>
                              {MATCH_LABELS[b.level]?.label ?? b.level}
                            </span>
                          </div>
                          {b.evidence && <p className="text-gray-600 mt-1">{b.evidence}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
}
