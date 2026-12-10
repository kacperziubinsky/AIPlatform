"use client";

import { useEffect, useState } from "react";
import { fetchCategories, fetchCompanies, fetchExperiences, fetchWorkModes } from "@/services/offer-info-service";
import { DEFAULT_OFFER_DICTIONARIES, OfferDictionaries } from "@/types/offer";

export function useOfferDictionaries(): OfferDictionaries {
  const [dictionaries, setDictionaries] = useState<OfferDictionaries>(DEFAULT_OFFER_DICTIONARIES);

  useEffect(() => {
    let active = true;
    Promise.all([fetchCategories(), fetchExperiences(), fetchWorkModes()])
      .then(([categories, experiences, workModes]) => {
        if (!active) return;
        setDictionaries({
          categories: categories.length ? categories : DEFAULT_OFFER_DICTIONARIES.categories,
          experiences: experiences.length ? experiences : DEFAULT_OFFER_DICTIONARIES.experiences,
          workModes: workModes.length ? workModes : DEFAULT_OFFER_DICTIONARIES.workModes,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return dictionaries;
}

export function useCompanies(): string[] {
  const [companies, setCompanies] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    fetchCompanies()
      .then((list) => active && setCompanies(list))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return companies;
}
