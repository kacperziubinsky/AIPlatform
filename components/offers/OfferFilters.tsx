"use client";

import { useEffect, useId, useState } from "react";
import Icon from "@/components/ui/icon";
import { useCompanies, useOfferDictionaries } from "@/lib/use-offer-dictionaries";
import { fetchAverageSalaries } from "@/services/offer-info-service";
import { DictionaryItem, dictionaryLabel } from "@/types/offer";

export const SALARY_MAX = 50_000;
const SALARY_STEP = 500;

export interface OfferFilterValues {
  category: string;
  experience: string;
  workMode: string;
  company: string;
  location: string;
  minSalary: string;
  maxSalary: string;
}

interface OfferFiltersProps {
  values: OfferFilterValues;
  onChange: (updates: Partial<OfferFilterValues>) => void;
  onClear: () => void;
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details open className="group border-b border-gray-300 py-[18px] last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center justify-between text-[15px] font-semibold text-gray-900 [&::-webkit-details-marker]:hidden">
        {title}
        <Icon
          src="/icons/chevron-up.svg"
          width={10}
          height={6}
          box={16}
          className="transition-transform group-[:not([open])]:rotate-180"
        />
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

const fmt = (n: number) => n.toLocaleString("pl-PL");

function SalaryFilter({ min, max, onCommit }: { min: string; max: string; onCommit: (min: string, max: string) => void }) {
  const id = useId();
  const [lo, setLo] = useState(min ? Number(min) : 0);
  const [hi, setHi] = useState(max ? Number(max) : SALARY_MAX);

  const commit = (nextLo = lo, nextHi = hi) =>
    onCommit(nextLo > 0 ? String(nextLo) : "", nextHi < SALARY_MAX ? String(nextHi) : "");

  const pct = (v: number) => `${(v / SALARY_MAX) * 100}%`;
  const thumb =
    "pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-[18px] [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-blue-700 [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-[18px] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-blue-700 [&::-webkit-slider-thumb]:bg-white";

  return (
    <div className="flex flex-col gap-3">
      <div className="relative h-5">
        <div className="absolute top-1/2 h-1 w-full -translate-y-1/2 rounded-full bg-gray-200" />
        <div
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-blue-700"
          style={{ left: pct(lo), right: `calc(100% - ${pct(hi)})` }}
        />
        <input
          type="range"
          aria-label="Wynagrodzenie od"
          min={0}
          max={SALARY_MAX}
          step={SALARY_STEP}
          value={lo}
          onChange={(e) => setLo(Math.min(Number(e.target.value), hi - SALARY_STEP))}
          onPointerUp={() => commit()}
          onKeyUp={() => commit()}
          className={thumb}
        />
        <input
          type="range"
          aria-label="Wynagrodzenie do"
          min={0}
          max={SALARY_MAX}
          step={SALARY_STEP}
          value={hi}
          onChange={(e) => setHi(Math.max(Number(e.target.value), lo + SALARY_STEP))}
          onPointerUp={() => commit()}
          onKeyUp={() => commit()}
          className={thumb}
        />
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor={`${id}-min`} className="flex h-10 min-w-0 flex-1 items-center gap-1 rounded-lg border border-gray-300 px-3 text-sm font-medium text-gray-900 focus-within:border-blue-700">
          od
          <input
            id={`${id}-min`}
            type="number"
            inputMode="numeric"
            min={0}
            step={SALARY_STEP}
            value={lo || ""}
            placeholder="0"
            onChange={(e) => setLo(Math.max(0, Number(e.target.value) || 0))}
            onBlur={() => commit()}
            onKeyDown={(e) => e.key === "Enter" && commit()}
            className="w-full min-w-0 bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          zł
        </label>
        <span aria-hidden="true" className="text-sm text-gray-600">–</span>
        <label htmlFor={`${id}-max`} className="flex h-10 min-w-0 flex-1 items-center gap-1 rounded-lg border border-gray-300 px-3 text-sm font-medium text-gray-900 focus-within:border-blue-700">
          do
          <input
            id={`${id}-max`}
            type="number"
            inputMode="numeric"
            min={0}
            step={SALARY_STEP}
            value={hi >= SALARY_MAX ? "" : hi}
            placeholder={fmt(SALARY_MAX)}
            onChange={(e) => setHi(Number(e.target.value) || SALARY_MAX)}
            onBlur={() => commit()}
            onKeyDown={(e) => e.key === "Enter" && commit()}
            className="w-full min-w-0 bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          zł
        </label>
      </div>
    </div>
  );
}

function CategoryAverage({ category, categories }: { category: string; categories: DictionaryItem[] }) {
  const [averages, setAverages] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    let active = true;
    fetchAverageSalaries()
      .then((data) => active && setAverages(data))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!averages || category === "") return null;
  const label = dictionaryLabel(categories, Number(category));
  const average = averages[label];
  if (average === undefined) return null;
  return (
    <p className="mt-3 text-[13px] text-gray-600">
      Średnio w kategorii {label}:{" "}
      <span className="font-semibold text-gray-900">{Math.round(average).toLocaleString("pl-PL")} zł</span>
    </p>
  );
}

function LocationFilter({ value, onCommit }: { value: string; onCommit: (location: string) => void }) {
  const id = useId();
  const [text, setText] = useState(value);
  const commit = () => {
    const next = text.trim();
    if (next !== value) onCommit(next);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="sr-only">
        Miasto
      </label>
      <input
        id={id}
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        placeholder="np. Warszawa"
        className="h-10 rounded-lg border border-gray-300 px-3 text-sm font-medium text-gray-900 focus:border-blue-700 focus:outline-none"
      />
    </div>
  );
}

const chipClass = (active: boolean) =>
  `rounded-lg border px-3 py-1.5 text-[13px] transition-colors ${
    active ? "border-blue-700 bg-blue-50 font-semibold text-blue-700" : "border-gray-300 bg-white font-medium text-gray-900 hover:border-gray-400"
  }`;

export default function OfferFilters({ values, onChange, onClear }: OfferFiltersProps) {
  const { categories, experiences, workModes } = useOfferDictionaries();
  const companies = useCompanies();
  const name = useId();
  const companyId = useId();
  const companyOptions = values.company && !companies.includes(values.company) ? [values.company, ...companies] : companies;

  return (
    <section aria-label="Filtry ofert" className="rounded-2xl border border-gray-300 bg-white px-5 pt-4 pb-1">
      <div className="flex items-center justify-between border-b border-gray-300 pt-1 pb-3.5">
        <h2 className="flex items-center gap-2 text-[17px] font-bold text-gray-900">
          <Icon src="/icons/filter.svg" width={15.5} height={14} box={18} />
          Filtry
        </h2>
        <button type="button" onClick={onClear} className="text-sm font-semibold text-blue-700 hover:text-blue-800">
          Wyczyść
        </button>
      </div>

      <FilterSection title="Wynagrodzenie (netto / mies.)">
        <SalaryFilter
          key={`${values.minSalary}-${values.maxSalary}`}
          min={values.minSalary}
          max={values.maxSalary}
          onCommit={(minSalary, maxSalary) => {
            if (minSalary !== values.minSalary || maxSalary !== values.maxSalary) onChange({ minSalary, maxSalary });
          }}
        />
        <CategoryAverage category={values.category} categories={categories} />
      </FilterSection>

      <FilterSection title="Tryb pracy">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Tryb pracy">
          {workModes.map((mode) => {
            const active = values.workMode === String(mode.value);
            return (
              <button
                key={mode.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ workMode: active ? "" : String(mode.value) })}
                className={chipClass(active)}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title="Lokalizacja">
        <LocationFilter key={values.location} value={values.location} onCommit={(location) => onChange({ location })} />
      </FilterSection>

      {companyOptions.length > 0 && (
        <FilterSection title="Firma">
          <label htmlFor={companyId} className="sr-only">
            Firma
          </label>
          <div className="relative">
            <select
              id={companyId}
              value={values.company}
              onChange={(e) => onChange({ company: e.target.value })}
              className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-gray-300 bg-white pr-9 pl-3 text-sm font-medium text-gray-900 focus:border-blue-700 focus:outline-none"
            >
              <option value="">Wszystkie firmy</option>
              {companyOptions.map((company) => (
                <option key={company} value={company}>
                  {company}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute top-1/2 right-3 flex -translate-y-1/2">
              <Icon src="/icons/chevron-down.svg" width={11} height={6.5} box={16} />
            </span>
          </div>
        </FilterSection>
      )}

      <FilterSection title="Poziom doświadczenia">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Poziom doświadczenia">
          {experiences.map((level) => {
            const active = values.experience === String(level.value);
            return (
              <button
                key={level.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ experience: active ? "" : String(level.value) })}
                className={chipClass(active)}
              >
                {level.label}
              </button>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title="Kategoria">
        <fieldset>
          <legend className="sr-only">Kategoria</legend>
          <ul className="flex flex-col gap-2.5">
            {[{ value: "", label: "Wszystkie kategorie" }, ...categories.map((c) => ({ value: String(c.value), label: c.label }))].map(
              (option) => (
                <li key={option.value || "all"}>
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-gray-900">
                    <input
                      type="radio"
                      name={name}
                      checked={values.category === option.value}
                      onChange={() => onChange({ category: option.value })}
                      className="size-[18px] cursor-pointer accent-blue-700"
                    />
                    {option.label}
                  </label>
                </li>
              ),
            )}
          </ul>
        </fieldset>
      </FilterSection>
    </section>
  );
}
