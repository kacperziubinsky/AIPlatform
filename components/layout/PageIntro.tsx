import Link from "next/link";

export default function PageIntro({ title, subtitle, crumb }: { title: string; subtitle: string; crumb: string }) {
  return (
    <header className="flex flex-col gap-4 border-b border-gray-300 bg-gray-50 px-4 pt-6 pb-10 sm:px-8 xl:px-[120px]">
      <nav aria-label="Ścieżka nawigacji" className="text-[13px]">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="font-medium text-gray-600 hover:text-gray-900">
              Strona główna
            </Link>
          </li>
          <li aria-hidden="true" className="font-medium text-gray-600">/</li>
          <li aria-current="page" className="font-semibold text-gray-900">
            {crumb}
          </li>
        </ol>
      </nav>
      <h1 className="text-[32px] leading-tight font-bold tracking-[-0.01em] text-gray-900 sm:text-[40px]">{title}</h1>
      <p className="max-w-[720px] text-[17px] text-gray-600">{subtitle}</p>
    </header>
  );
}
