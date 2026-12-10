import Link from "next/link";

const COLUMNS = [
  {
    title: "Dla kandydatów",
    links: [
      { href: "/offers", label: "Oferty pracy" },
      { href: "/employers", label: "Pracodawcy" },
      { href: "/salaries", label: "Raport zarobków" },
      { href: "/profile/cv", label: "Kreator CV" },
    ],
  },
  {
    title: "Dla pracodawców",
    links: [
      { href: "/create-offer", label: "Dodaj ogłoszenie" },
      { href: "/recruitment", label: "Panel rekrutera" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="font-[family-name:var(--font-roboto)] bg-gray-900 px-4 pt-16 pb-8 sm:px-8 xl:px-[120px]">
      <div className="flex flex-col gap-10 lg:flex-row">
        <div className="flex flex-1 flex-col gap-4">
          <Link href="/" className="flex w-fit items-center gap-2.5" aria-label="Rekrutacje Online – strona główna">
            <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-[10px] bg-blue-700 text-xl font-bold text-white">
              R
            </span>
            <span className="text-[22px] font-bold text-white">Rekrutacje Online</span>
          </Link>
          <p className="max-w-[320px] text-sm leading-[1.55] text-gray-300">
            Portal pracy wspomagający kandydatów w poszukiwaniu ofert pracy i pracodawców w rekrutacji najlepszych kandydatów.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-10 lg:flex lg:gap-10">
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title} className="lg:w-[200px]">
              <h2 className="text-sm font-semibold text-white">{col.title}</h2>
              <ul className="mt-3 flex flex-col gap-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm text-gray-300 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-3 border-t border-gray-700 pt-6 text-[13px] text-gray-400 sm:flex-row sm:items-start sm:justify-between">
        <p>© 2026 Rekrutacje Online</p>
      </div>
    </footer>
  );
}
