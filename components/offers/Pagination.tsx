import Icon from "@/components/ui/icon";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function pageItems(page: number, total: number): (number | "gap")[] {
  const pages = new Set([1, total, page - 1, page, page + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...pages].sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) items.push("gap");
    items.push(p);
  });
  return items;
}

const box = "flex size-10 items-center justify-center rounded-[10px] text-sm font-semibold";

export default function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Paginacja" className="flex justify-center pt-4">
      <ul className="flex flex-wrap items-center gap-2">
        <li>
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Poprzednia strona"
            className={`${box} border border-gray-300 bg-white hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <Icon src="/icons/chevron-left-md.svg" width={6.5} height={11} box={18} />
          </button>
        </li>
        {pageItems(page, totalPages).map((item, i) =>
          item === "gap" ? (
            <li key={`gap-${i}`} aria-hidden="true" className={`${box} border border-gray-300 bg-white text-gray-900`}>
              …
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === page ? "page" : undefined}
                aria-label={`Strona ${item}`}
                className={`${box} ${
                  item === page ? "bg-blue-700 text-white" : "border border-gray-300 bg-white text-gray-900 hover:bg-gray-50"
                }`}
              >
                {item}
              </button>
            </li>
          ),
        )}
        <li>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Następna strona"
            className={`${box} border border-gray-300 bg-white hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <Icon src="/icons/chevron-right-md.svg" width={6.5} height={11} box={18} />
          </button>
        </li>
      </ul>
    </nav>
  );
}
