"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CreateOffer, UpdateOffer } from "@/services/offer-service";
import { Category, Experience, JobOffer, OFFER_LIMITS, OfferRequirementRequest, SALARY_TYPE_OPTIONS, SalaryType, WorkMode, dictionaryLabel } from "@/types/offer";
import { useCompanies, useOfferDictionaries } from "@/lib/use-offer-dictionaries";
import { fetchAverageSalaries } from "@/services/offer-info-service";

const emptyRequirement = (): OfferRequirementRequest => ({
  name: "",
  description: "",
  weight: 3,
  isRequired: false,
});

const inputClass =
  "w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-lime-600 focus:outline-none";
const labelClass = "block text-sm font-medium text-gray-700 mb-1";

const toDateInput = (iso?: string) => (iso ? iso.slice(0, 10) : "");

interface OfferFormProps {
  initialOffer?: JobOffer;
  redirectTo?: string;
}

export default function CreateOfferForm({ initialOffer, redirectTo }: OfferFormProps = {}) {
  const router = useRouter();
  const isEdit = !!initialOffer;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const { categories, experiences, workModes } = useOfferDictionaries();
  const companies = useCompanies();
  const [averageSalaries, setAverageSalaries] = useState<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    fetchAverageSalaries()
      .then((data) => active && setAverageSalaries(data))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (error) {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      errorRef.current?.focus();
    }
  }, [error]);

  const [title, setTitle] = useState(initialOffer?.title ?? "");
  const [description, setDescription] = useState(initialOffer?.description ?? "");
  const [company, setCompany] = useState(initialOffer?.company ?? "");
  const [salaryMin, setSalaryMin] = useState(initialOffer?.salaryMin != null ? String(initialOffer.salaryMin) : "");
  const [salaryMax, setSalaryMax] = useState(initialOffer?.salaryMax != null ? String(initialOffer.salaryMax) : "");
  const [salaryType, setSalaryType] = useState<SalaryType>((initialOffer?.salaryType as SalaryType) ?? SalaryType.Gross);
  const [category, setCategory] = useState<Category>((initialOffer?.category as Category) ?? Category.Backend);
  const [experience, setExperience] = useState<Experience>((initialOffer?.experience as Experience) ?? Experience.Junior);
  const [workMode, setWorkMode] = useState<WorkMode>((initialOffer?.workMode as WorkMode) ?? WorkMode.Remote);
  const [location, setLocation] = useState(initialOffer?.location ?? "");
  const [stackInput, setStackInput] = useState(initialOffer?.stack.join(", ") ?? "");
  const [startDate, setStartDate] = useState(toDateInput(initialOffer?.startDate));
  const [endDate, setEndDate] = useState(toDateInput(initialOffer?.endDate));
  const [requirements, setRequirements] = useState<OfferRequirementRequest[]>(
    initialOffer?.requirements.length
      ? initialOffer.requirements.map(({ name, description, weight, isRequired }) => ({
          name,
          description,
          weight,
          isRequired,
        }))
      : [emptyRequirement()]
  );

  const categoryLabel = dictionaryLabel(categories, category);
  const categoryAverage = averageSalaries[categoryLabel];

  const updateRequirement = (
    index: number,
    patch: Partial<OfferRequirementRequest>
  ) => {
    setRequirements((prev) =>
      prev.map((r, i) => (i === index ? { ...r, ...patch } : r))
    );
  };

  const removeRequirement = (index: number) => {
    setRequirements((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (new Date(endDate) < new Date(startDate)) {
      setError("Data zakończenia nie może być wcześniejsza niż data rozpoczęcia.");
      return;
    }

    const min = salaryMin.trim() === "" ? null : Number(salaryMin);
    const max = salaryMax.trim() === "" ? null : Number(salaryMax);
    if (min !== null && max !== null && min > max) {
      setError("Wynagrodzenie minimalne nie może być wyższe niż maksymalne.");
      return;
    }

    const stack = stackInput
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const cleanRequirements = requirements.filter((r) => r.name.trim().length > 0);

    setIsLoading(true);
    try {
      const payload = {
        title,
        description,
        salaryMin: min,
        salaryMax: max,
        salaryType,
        category,
        experience,
        workMode,
        location: location.trim() || null,
        stack,
        requirements: cleanRequirements,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        company: company.trim(),
      };

      let offerId: string;
      if (isEdit) {
        await UpdateOffer(initialOffer.id, payload);
        offerId = initialOffer.id;
      } else {
        offerId = (await CreateOffer(payload)).id;
      }

      router.push(redirectTo ?? `/recruitment/offers/${offerId}?${isEdit ? "updated" : "created"}=1`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : isEdit ? "Nie udało się zaktualizować oferty." : "Nie udało się utworzyć oferty.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-2xl bg-white p-8 border border-gray-200 rounded-2xl shadow-sm space-y-4"
    >
      <h1 className="text-xl font-semibold text-gray-900">
        {isEdit ? "Edycja oferty" : "Nowa oferta pracy"}
      </h1>

      {error && (
        <div
          ref={errorRef}
          role="alert"
          tabIndex={-1}
          className="flex items-start justify-between gap-3 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg"
        >
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-red-700 hover:text-red-900" aria-label="Zamknij komunikat o błędzie">
            <span aria-hidden="true">✕</span>
          </button>
        </div>
      )}

      <div>
        <label htmlFor={`${id}-title`} className={labelClass}>Tytuł</label>
        <input
          id={`${id}-title`}
          type="text"
          required
          minLength={3}
          maxLength={OFFER_LIMITS.title}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputClass}
          placeholder="Senior .NET Developer"
          aria-describedby={`${id}-title-count`}
        />
        <p id={`${id}-title-count`} className="text-xs text-gray-600 mt-1 text-right">
          <span className="sr-only">Wykorzystano znaków: </span>
          {title.length}/{OFFER_LIMITS.title}
        </p>
      </div>

      <div>
        <label htmlFor={`${id}-description`} className={labelClass}>Opis</label>
        <textarea
          id={`${id}-description`}
          required
          rows={4}
          maxLength={OFFER_LIMITS.description}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputClass}
          placeholder="Rozwój mikroserwisów w .NET z bazą PostgreSQL."
        />
      </div>

      <div>
        <label htmlFor={`${id}-company`} className={labelClass}>Firma</label>
        <input
          id={`${id}-company`}
          type="text"
          required
          maxLength={OFFER_LIMITS.company}
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className={inputClass}
          list={`${id}-companies`}
          autoComplete="organization"
        />
        <datalist id={`${id}-companies`}>
          {companies.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </div>

      <fieldset aria-describedby={`${id}-salary-hint`}>
        <legend className={labelClass}>Widełki wynagrodzenia (PLN / miesiąc)</legend>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${id}-salary-min`} className="block text-xs text-gray-600 mb-1">Od</label>
            <input
              id={`${id}-salary-min`}
              type="number"
              min={0}
              step={100}
              inputMode="numeric"
              value={salaryMin}
              onChange={(e) => setSalaryMin(e.target.value)}
              className={inputClass}
              placeholder="np. 12 000"
            />
          </div>
          <div>
            <label htmlFor={`${id}-salary-max`} className="block text-xs text-gray-600 mb-1">Do</label>
            <input
              id={`${id}-salary-max`}
              type="number"
              min={salaryMin || 0}
              step={100}
              inputMode="numeric"
              value={salaryMax}
              onChange={(e) => setSalaryMax(e.target.value)}
              className={inputClass}
              placeholder="np. 18 000"
            />
          </div>
        </div>
        <div role="radiogroup" aria-label="Rodzaj wynagrodzenia" className="mt-2 inline-flex rounded-lg border border-gray-300 p-0.5">
          {SALARY_TYPE_OPTIONS.map((option) => (
            <label
              key={option.value}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-lime-600 ${
                salaryType === option.value ? "bg-lime-700 text-white" : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <input
                type="radio"
                name={`${id}-salary-type`}
                value={option.value}
                checked={salaryType === option.value}
                onChange={() => setSalaryType(option.value as SalaryType)}
                className="sr-only"
              />
              {option.label}
            </label>
          ))}
        </div>
        <p id={`${id}-salary-hint`} className="mt-1 text-xs text-gray-600">
          Zostaw puste, jeśli wynagrodzenie jest do uzgodnienia. Możesz podać tylko jedną granicę.
          {categoryAverage !== undefined && (
            <> Średnio w kategorii {categoryLabel}: {Math.round(categoryAverage).toLocaleString("pl-PL")} zł.</>
          )}
        </p>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-category`} className={labelClass}>Kategoria</label>
          <select
            id={`${id}-category`}
            value={category}
            onChange={(e) => setCategory(Number(e.target.value) as Category)}
            className={`${inputClass} bg-white`}
          >
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-experience`} className={labelClass}>Doświadczenie</label>
          <select
            id={`${id}-experience`}
            value={experience}
            onChange={(e) => setExperience(Number(e.target.value) as Experience)}
            className={`${inputClass} bg-white`}
          >
            {experiences.map((x) => (
              <option key={x.value} value={x.value}>
                {x.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-workmode`} className={labelClass}>Tryb pracy</label>
          <select
            id={`${id}-workmode`}
            value={workMode}
            onChange={(e) => setWorkMode(Number(e.target.value) as WorkMode)}
            className={`${inputClass} bg-white`}
          >
            {workModes.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-location`} className={labelClass}>
            Lokalizacja{workMode === WorkMode.Remote && <span className="font-normal text-gray-500"> (opcjonalnie)</span>}
          </label>
          <input
            id={`${id}-location`}
            type="text"
            required={workMode !== WorkMode.Remote}
            maxLength={OFFER_LIMITS.location}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className={inputClass}
            autoComplete="address-level2"
          />
        </div>
      </div>

      <div>
        <label htmlFor={`${id}-stack`} className={labelClass}>Stos technologiczny (rozdziel po przecinku)</label>
        <input
          id={`${id}-stack`}
          type="text"
          required
          value={stackInput}
          onChange={(e) => setStackInput(e.target.value)}
          className={`${inputClass} font-mono text-xs`}
          placeholder="C#, .NET, PostgreSQL, Kubernetes"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-start`} className={labelClass}>Data rozpoczęcia</label>
          <input
            id={`${id}-start`}
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`${id}-end`} className={labelClass}>Data zakończenia</label>
          <input
            id={`${id}-end`}
            type="date"
            required
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-gray-700 mb-2">Wymagania</legend>

        <div className="space-y-3">
          {requirements.map((req, i) => (
            <div key={i} role="group" aria-label={`Wymaganie ${i + 1}`} className="p-3 border border-gray-200 rounded-lg space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={req.name}
                  onChange={(e) => updateRequirement(i, { name: e.target.value })}
                  aria-label={`Nazwa wymagania ${i + 1}`}
                  className={inputClass}
                  placeholder="Nazwa (np. PostgreSQL)"
                />
                <select
                  value={req.weight}
                  onChange={(e) => updateRequirement(i, { weight: Number(e.target.value) })}
                  aria-label={`Waga wymagania ${i + 1} (1–5)`}
                  className={`${inputClass} bg-white`}
                >
                  {[1, 2, 3, 4, 5].map((w) => (
                    <option key={w} value={w}>
                      Waga: {w}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={req.description}
                onChange={(e) => updateRequirement(i, { description: e.target.value })}
                aria-label={`Opis wymagania ${i + 1}`}
                className={inputClass}
                placeholder="Opis wymagania"
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    id={`${id}-req-${i}-required`}
                    type="checkbox"
                    checked={req.isRequired}
                    onChange={(e) => updateRequirement(i, { isRequired: e.target.checked })}
                    aria-label={`Wymagane – wymaganie ${i + 1}${req.name.trim() ? `: ${req.name.trim()}` : ""}`}
                    className="accent-lime-700"
                  />
                  <label htmlFor={`${id}-req-${i}-required`}>Wymagane</label>
                </div>
                {requirements.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeRequirement(i)}
                    aria-label={`Usuń wymaganie ${i + 1}${req.name ? `: ${req.name}` : ""}`}
                    className="text-sm text-red-700 hover:text-red-800"
                  >
                    Usuń
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setRequirements((prev) => [...prev, emptyRequirement()])}
          className="mt-3 text-sm text-lime-700 hover:text-lime-800 font-medium"
        >
          <span aria-hidden="true">+ </span>Dodaj wymaganie
        </button>
      </fieldset>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-lime-700 hover:bg-lime-800 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50"
      >
        {isLoading ? "Zapisywanie..." : isEdit ? "Zapisz zmiany" : "Opublikuj ofertę"}
      </button>
    </form>
  );
}