"use client";

import { useId, useState } from "react";
import Icon from "@/components/ui/icon";
import { useRouter } from "next/navigation";
import { WorkMode } from "@/types/offer";

const REMOTE = "Zdalnie";
const LOCATIONS = ["Cała Polska", REMOTE, "Warszawa", "Kraków", "Wrocław", "Gdańsk", "Poznań", "Łódź"];

export default function HeroSearch() {
  const router = useRouter();
  const keywordId = useId();
  const locationId = useId();
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState(LOCATIONS[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    const term = keyword.trim();
    if (term) params.set("searchTerm", term);
    if (location === REMOTE) params.set("workMode", String(WorkMode.Remote));
    else if (location !== LOCATIONS[0]) params.set("location", location);
    const query = params.toString();
    router.push(`/offers${query ? `?${query}` : ""}`);
  };

  return (
    <form
      role="search"
      aria-label="Wyszukiwanie ofert"
      onSubmit={handleSubmit}
      className="flex w-full max-w-[1000px] flex-col gap-2 rounded-2xl border border-gray-300 bg-white p-2 shadow-[0_4px_6px_rgba(0,0,0,0.07)] md:flex-row md:items-center md:gap-0"
    >
      <div className="flex h-14 min-w-0 flex-1 items-center gap-3 px-4">
        <span className="flex size-[22px] shrink-0 items-center justify-center">
          <Icon src="/icons/search.svg" width={16.4667} height={16.4667} />
        </span>
        <label htmlFor={keywordId} className="sr-only">
          Stanowisko, firma lub umiejętność
        </label>
        <input
          id={keywordId}
          type="search"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Stanowisko, firma lub umiejętność"
          className="h-full min-w-0 flex-1 bg-transparent text-base text-gray-900 focus:outline-none"
        />
      </div>

      <div aria-hidden="true" className="hidden h-8 w-px shrink-0 bg-gray-300 md:block" />

      <div className="relative flex h-14 items-center gap-3 border-t border-gray-200 px-4 md:w-[280px] md:shrink-0 md:border-t-0">
        <span className="flex size-[22px] shrink-0 items-center justify-center">
          <Icon src="/icons/pin.svg" width={14.6333} height={18.3} />
        </span>
        <label htmlFor={locationId} className="sr-only">
          Lokalizacja
        </label>
        <select
          id={locationId}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pr-8 text-base text-gray-900 focus:outline-none"
        >
          {LOCATIONS.map((loc) => (
            <option key={loc}>{loc}</option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-4 flex size-[18px] items-center justify-center">
          <Icon src="/icons/chevron-down.svg" width={11} height={6.5} />
        </span>
      </div>

      <button
        type="submit"
        className="h-14 shrink-0 rounded-xl bg-blue-700 px-6 text-base font-semibold text-white transition-colors hover:bg-blue-800"
      >
        Szukaj ofert
      </button>
    </form>
  );
}
