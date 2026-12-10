import { JobOffer, WORK_MODE_OPTIONS, WorkMode, dictionaryLabel } from "@/types/offer";

export function offerPlace(offer: Pick<JobOffer, "workMode" | "location">): string {
  const mode = offer.workMode !== undefined && offer.workMode !== null ? dictionaryLabel(WORK_MODE_OPTIONS, offer.workMode) : "";
  const location = offer.workMode === WorkMode.Remote ? "" : (offer.location ?? "").trim();
  return [location, mode === "—" ? "" : mode].filter(Boolean).join(" · ");
}

export function formatSalary(salary: number | null | undefined): string {
  if (salary === null || salary === undefined || !Number.isFinite(salary)) return "Wynagrodzenie do uzgodnienia";
  return `${salary.toLocaleString("pl-PL")} zł`;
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
