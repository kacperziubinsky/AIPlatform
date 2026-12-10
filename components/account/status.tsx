import type { ApplicationStatus } from "@/types/applications";

export const APPLICATION_STATUS: Record<ApplicationStatus, { label: string; pill: string; dot: string }> = {
  Submitted: { label: "Wysłana", pill: "bg-gray-100 text-gray-600", dot: "bg-gray-600" },
  InReview: { label: "W trakcie oceny", pill: "bg-sky-50 text-blue-700", dot: "bg-blue-700" },
  Interview: { label: "Rozmowa", pill: "bg-blue-50 text-blue-700", dot: "bg-blue-700" },
  Offered: { label: "Oferta", pill: "bg-green-50 text-green-700", dot: "bg-green-600" },
  Hired: { label: "Zatrudniony", pill: "bg-green-50 text-green-700", dot: "bg-green-600" },
  Rejected: { label: "Odrzucona", pill: "bg-red-50 text-red-700", dot: "bg-red-700" },
  Withdrawn: { label: "Wycofana", pill: "bg-gray-100 text-gray-600", dot: "bg-gray-400" },
};

export function StatusPill({ status }: { status: ApplicationStatus }) {
  const s = APPLICATION_STATUS[status] ?? APPLICATION_STATUS.Submitted;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${s.pill}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${s.dot}`} />
      <span className="sr-only">Status: </span>
      {s.label}
    </span>
  );
}

export const PIPELINE_STEPS = ["Wysłana", "Oceniana", "Rozmowa", "Oferta"] as const;

export function reachedSteps(status: ApplicationStatus): number {
  switch (status) {
    case "Submitted":
    case "Rejected":
    case "Withdrawn":
      return 1;
    case "InReview":
      return 2;
    case "Interview":
      return 3;
    case "Offered":
    case "Hired":
      return 4;
  }
}

export const ACTIVE_STATUSES: ApplicationStatus[] = ["Submitted", "InReview", "Interview", "Offered"];

export function shortDate(date?: string) {
  if (!date || isNaN(Date.parse(date))) return "—";
  return new Date(date).toLocaleDateString("pl-PL", { day: "numeric", month: "short" }).replace(".", "");
}

export function longDate(date?: string) {
  if (!date || isNaN(Date.parse(date))) return "—";
  return new Date(date).toLocaleString("pl-PL", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}
