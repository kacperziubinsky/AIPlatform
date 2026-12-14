import { JobOffer, SalaryType, WORK_MODE_OPTIONS, WorkMode, dictionaryLabel } from "@/types/offer";

export function offerPlace(offer: Pick<JobOffer, "workMode" | "location">): string {
  const mode = offer.workMode !== undefined && offer.workMode !== null ? dictionaryLabel(WORK_MODE_OPTIONS, offer.workMode) : "";
  const location = offer.workMode === WorkMode.Remote ? "" : (offer.location ?? "").trim();
  return [location, mode === "—" ? "" : mode].filter(Boolean).join(" · ");
}

type SalaryFields = Pick<JobOffer, "salaryMin" | "salaryMax" | "salaryType">;

const toAmount = (value: number) => value.toLocaleString("pl-PL");
const isAmount = (value: number | null | undefined): value is number => typeof value === "number" && Number.isFinite(value);

/** "10 000 – 15 000 zł", "od 10 000 zł", "do 15 000 zł" or a fallback when no range is set. */
export function formatSalary(offer: Partial<SalaryFields>): string {
  const min = isAmount(offer.salaryMin) ? offer.salaryMin : null;
  const max = isAmount(offer.salaryMax) ? offer.salaryMax : null;
  if (min === null && max === null) return "Wynagrodzenie do uzgodnienia";
  if (min !== null && max !== null) return min === max ? `${toAmount(min)} zł` : `${toAmount(min)} – ${toAmount(max)} zł`;
  return min !== null ? `od ${toAmount(min)} zł` : `do ${toAmount(max!)} zł`;
}

export function hasSalary(offer: Partial<SalaryFields>): boolean {
  return isAmount(offer.salaryMin) || isAmount(offer.salaryMax);
}

/** "brutto" / "netto" */
export function salaryTypeLabel(type: SalaryType | number | null | undefined): string {
  return type === SalaryType.Net ? "netto" : "brutto";
}

/** "brutto / mies." – empty when the salary is not disclosed. */
export function salaryPeriodLabel(offer: Partial<SalaryFields>, long = false): string {
  if (!hasSalary(offer)) return "";
  return `${salaryTypeLabel(offer.salaryType)} / ${long ? "miesiąc" : "mies."}`;
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "";
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs)) return "";
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 1) return "przed chwilą";
  if (hours < 24) return `${hours} godz. temu`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "wczoraj";
  return `${days} dni temu`;
}

export function isNewOffer(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const diffMs = Date.now() - new Date(iso).getTime();
  return Number.isFinite(diffMs) && diffMs < 48 * 3_600_000;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("pl-PL");
}

export function offersLabel(count: number): string {
  if (count === 1) return "oferta";
  const lastTwo = count % 100;
  const last = count % 10;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return "oferty";
  return "ofert";
}
