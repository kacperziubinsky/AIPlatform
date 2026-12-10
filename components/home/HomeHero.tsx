import HeroInsights from "./HeroInsights";
import HeroSearch from "./HeroSearch";

export default function HomeHero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="flex flex-col items-center gap-7 bg-gray-50 px-4 pt-14 pb-12 sm:px-8 md:pt-20 md:pb-16 xl:px-[120px]"
    >
      <h1
        id="hero-title"
        className="max-w-[900px] text-center text-[40px] leading-[1.08] font-bold tracking-[-0.01em] text-gray-900 sm:text-5xl lg:text-[60px]"
      >
        Znajdź pracę, która naprawdę do Ciebie pasuje
      </h1>

      <p className="max-w-[720px] text-center text-[17px] leading-normal text-gray-600 sm:text-[19px]">
        Przeglądaj aktualne oferty od sprawdzonych pracodawców z całej Polski.
      </p>

      <div className="flex w-full justify-center pt-2">
        <HeroSearch />
      </div>

      <HeroInsights />
    </section>
  );
}
