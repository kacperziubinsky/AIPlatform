import { apiFetch } from "@/lib/api-client";
import { OfferDictionaries } from "@/types/offer";

let cached: Promise<OfferDictionaries> | null = null;

export function fetchOfferDictionaries(): Promise<OfferDictionaries> {
  if (!cached) {
    cached = apiFetch("/offer/offers/dictionaries", { auth: false })
      .then((response) => {
        if (!response.ok) throw new Error("Nie udało się pobrać słowników.");
        return response.json() as Promise<OfferDictionaries>;
      })
      .catch((err) => {
        cached = null;
        throw err;
      });
  }
  return cached;
}
