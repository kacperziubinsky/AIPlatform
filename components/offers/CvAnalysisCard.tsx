"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import Icon from "@/components/ui/icon";
import { useSession } from "@/lib/use-session";
import { analyseCv } from "@/services/application-service";
import { CV_ANALYSIS_MAX_MB, CvAnalysis } from "@/types/applications";

const ALLOWED_EXTENSIONS = [".pdf", ".docx"];

function validateFile(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!ALLOWED_EXTENSIONS.some((extension) => name.endsWith(extension))) return "Wybierz plik PDF lub DOCX.";
  if (file.size === 0) return "Wybrany plik jest pusty.";
  if (file.size > CV_ANALYSIS_MAX_MB * 1024 * 1024) return `Plik jest za duży. Maksymalny rozmiar to ${CV_ANALYSIS_MAX_MB} MB.`;
  return null;
}

function scoreLevel(score: number) {
  if (score < 40) return { label: "Słabe dopasowanie", text: "text-red-700", bar: "bg-red-600" };
  if (score <= 70) return { label: "Częściowe dopasowanie", text: "text-amber-700", bar: "bg-amber-500" };
  return { label: "Dobre dopasowanie", text: "text-green-700", bar: "bg-green-700" };
}

function ResultList({ title, items, dot }: { title: string; items: string[]; dot: string }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
      <ul className="flex flex-col gap-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm leading-normal text-gray-800">
            <span aria-hidden="true" className={`mt-[7px] size-1.5 shrink-0 rounded-full ${dot}`} />
            <span className="min-w-0 break-words">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function CvAnalysisCard({ offerId }: { offerId: string }) {
  const session = useSession();
  const id = useId();
  const [file, setFile] = useState<File | null>(null);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CvAnalysis | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  if (session === "checking" || session === "recruiter") return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    const problem = selected && validateFile(selected);
    setFile(problem ? null : selected);
    setError(problem);
    setResult(null);
    if (problem) e.target.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || isAnalysing) return;

    const controller = new AbortController();
    requestRef.current = controller;
    setIsAnalysing(true);
    setError(null);
    setResult(null);
    try {
      const analysis = await analyseCv(offerId, file, controller.signal);
      if (!controller.signal.aborted) setResult(analysis);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Nie udało się przeanalizować CV.");
    } finally {
      if (!controller.signal.aborted) setIsAnalysing(false);
    }
  };

  const level = result && scoreLevel(result.score);

  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-4 rounded-2xl border border-gray-300 bg-white p-6">
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-title`} className="text-lg font-bold text-gray-900">Sprawdź dopasowanie CV</h2>
        <p className="text-sm text-gray-600">AI porówna Twoje CV z tą ofertą i podpowie, co poprawić przed aplikowaniem.</p>
      </div>

      {session === "anonymous" ? (
        <p className="rounded-[10px] bg-gray-100 p-3 text-sm text-gray-700">
          <Link
            href={`/login?redirectTo=${encodeURIComponent(`/offers/${offerId}`)}`}
            className="font-semibold text-blue-700 hover:text-blue-800"
          >
            Zaloguj się
          </Link>
          , aby przeanalizować swoje CV.
        </p>
      ) : (
        <form onSubmit={handleSubmit} aria-busy={isAnalysing} className="flex flex-col gap-3">
          <div
            className={`relative flex items-center gap-3 rounded-[10px] border border-dashed p-3 focus-within:ring-2 focus-within:ring-blue-700 ${
              error ? "border-red-400 bg-red-50" : "border-gray-300 bg-gray-50 hover:border-blue-700"
            }`}
          >
            <Icon src="/icons/file.svg" width={15.3333} height={17} box={20} />
            <label htmlFor={`${id}-file`} className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-gray-900">{file ? file.name : "Wybierz plik CV"}</span>
              <span className="block text-xs text-gray-600">PDF lub DOCX, maks. {CV_ANALYSIS_MAX_MB} MB</span>
            </label>
            <input
              id={`${id}-file`}
              type="file"
              accept={ALLOWED_EXTENSIONS.join(",")}
              onChange={handleFileChange}
              disabled={isAnalysing}
              aria-describedby={`${id}-privacy`}
              className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
          </div>

          <p id={`${id}-privacy`} className="text-xs text-gray-600">
            Plik zostanie przetworzony przez AI tylko na potrzeby tej analizy. Nie zapisujemy go i nie zobaczy go rekruter.
          </p>

          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={!file || isAnalysing}
            className="flex h-11 w-full items-center justify-center rounded-[10px] border border-blue-700 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAnalysing ? "Analizuję CV..." : "Analizuj CV"}
          </button>
          <p role="status" className="text-center text-xs text-gray-600 empty:hidden">
            {isAnalysing ? "Analiza może potrwać kilka minut. Nie zamykaj tej strony." : ""}
          </p>
        </form>
      )}

      {session === "candidate" && result && level && (
        <div className="flex flex-col gap-5 border-t border-gray-200 pt-4">
          <div className="flex flex-col gap-2">
            <h3 ref={resultRef} tabIndex={-1} className="flex items-baseline justify-between gap-3 focus:outline-none">
              <span className={`text-sm font-semibold ${level.text}`}>{level.label}</span>
              <span className="text-2xl font-bold whitespace-nowrap text-gray-900">
                {result.score}
                <span className="text-sm font-medium text-gray-600"> / 100</span>
              </span>
            </h3>
            <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-gray-200">
              <div className={`h-full rounded-full ${level.bar}`} style={{ width: `${result.score}%` }} />
            </div>
          </div>
          <ResultList title="Mocne strony" items={result.strengths} dot="bg-green-700" />
          <ResultList title="Czego brakuje" items={result.weaknesses} dot="bg-red-600" />
          <ResultList title="Co poprawić w CV" items={result.improvements} dot="bg-blue-700" />
          <p className="text-xs text-gray-600">Ocena AI ma charakter pomocniczy i nie wpływa na Twoją aplikację.</p>
        </div>
      )}
    </section>
  );
}
