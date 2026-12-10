import { apiFetch } from "@/lib/api-client";
import { DictionaryItem, EnumOption } from "@/types/offer";

const BASE = "/offer/offers/information";

const cache = new Map<string, Promise<unknown>>();

function getCached<T>(path: string, errorMessage: string): Promise<T> {
  let request = cache.get(path) as Promise<T> | undefined;
  if (!request) {
    request = apiFetch(`${BASE}/${path}`, { auth: false })
      .then((response) => {
        if (!response.ok) throw new Error(errorMessage);
        return response.json() as Promise<T>;
      })
      .catch((err) => {
        cache.delete(path);
        throw err;
      });
    cache.set(path, request);
  }
  return request;
}

const toItems = (options: EnumOption[]): DictionaryItem[] =>
  options.map((o) => ({ value: o.id, name: o.name, label: o.displayName }));

export const fetchCategories = () =>
  getCached<EnumOption[]>("categories", "Nie udało się pobrać kategorii.").then(toItems);

export const fetchExperiences = () =>
  getCached<EnumOption[]>("experiences", "Nie udało się pobrać poziomów doświadczenia.").then(toItems);

export const fetchWorkModes = () =>
  getCached<EnumOption[]>("workmodes", "Nie udało się pobrać trybów pracy.").then(toItems);

export const fetchCompanies = () => getCached<string[]>("companies", "Nie udało się pobrać listy firm.");

export const fetchOfferCounts = () =>
  getCached<Record<string, number>>("offers-count", "Nie udało się pobrać liczby ofert.");

export const fetchAverageSalaries = () =>
  getCached<Record<string, number>>("salaries", "Nie udało się pobrać średnich zarobków.");
