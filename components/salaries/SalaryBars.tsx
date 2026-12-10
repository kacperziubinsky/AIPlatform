import Link from "next/link";
import { offersLabel } from "@/lib/offer-format";
import { CategoryStat, formatPln } from "@/lib/use-offer-stats";

export type SalaryRow = CategoryStat & { averageSalary: number };

export function salaryRows(categories: CategoryStat[]): SalaryRow[] {
  return categories
    .filter((c): c is SalaryRow => c.averageSalary !== undefined)
    .sort((a, b) => b.averageSalary - a.averageSalary);
}

export default function SalaryBars({ rows, showCounts = false }: { rows: SalaryRow[]; showCounts?: boolean }) {
  const max = Math.max(...rows.map((r) => r.averageSalary), 1);

  return (
    <table className="w-full border-separate border-spacing-y-1.5 text-sm">
      <caption className="sr-only">Średnie wynagrodzenie w aktywnych ofertach według kategorii</caption>
      <thead className={showCounts ? "text-left text-xs font-semibold text-gray-600" : "sr-only"}>
        <tr>
          <th scope="col" className="pb-2 font-semibold">Kategoria</th>
          <th scope="col" className="pb-2 font-semibold">
            Średnie wynagrodzenie (netto / mies.)
          </th>
          {showCounts && (
            <>
              <th scope="col" className="hidden pb-2 pl-6 text-right font-semibold sm:table-cell">Oferty</th>
              <th scope="col" className="pb-2 pl-4">
                <span className="sr-only">Akcje</span>
              </th>
            </>
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.value} className="group">
            <th scope="row" className="w-24 pr-3 text-left leading-tight font-medium text-gray-900 sm:w-44 sm:pr-4 sm:whitespace-nowrap">
              {showCounts ? (
                row.label
              ) : (
                <Link href={`/offers?category=${row.value}`} className="hover:text-blue-700 hover:underline">
                  {row.label}
                </Link>
              )}
            </th>
            <td className="py-1">
              <div className="flex items-center gap-3">
                <div className="h-6 min-w-12 flex-1">
                  <div
                    className="h-full rounded-r bg-blue-700 transition-colors group-hover:bg-blue-800"
                    style={{ width: `${Math.max((row.averageSalary / max) * 100, 2)}%` }}
                  />
                </div>
                <span className="shrink-0 text-right sm:w-24 font-semibold whitespace-nowrap text-gray-900 tabular-nums">
                  {formatPln(row.averageSalary)}
                </span>
              </div>
            </td>
            {showCounts && (
              <>
                <td className="hidden pl-6 text-right whitespace-nowrap text-gray-600 tabular-nums sm:table-cell">
                  {row.count.toLocaleString("pl-PL")} {offersLabel(row.count)}
                </td>
                <td className="pl-3 text-right whitespace-nowrap sm:pl-4">
                  <Link
                    href={`/offers?category=${row.value}`}
                    aria-label={`Zobacz oferty: ${row.label}`}
                    className="font-semibold text-blue-700 hover:text-blue-800"
                  >
                    Oferty<span aria-hidden="true"> →</span>
                  </Link>
                </td>
              </>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
