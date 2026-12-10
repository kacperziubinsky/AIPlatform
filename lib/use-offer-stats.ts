"use client";

import { useEffect, useState } from "react";
import { fetchAverageSalaries, fetchCategories, fetchCompanies, fetchOfferCounts } from "@/services/offer-info-service";

export interface CategoryStat {
  value: number;
  label: string;
  count: number;
  averageSalary?: number;
}

export interface OfferStats {
  categories: CategoryStat[];
  companies: string[];
  totalOffers: number;
}

export function useOfferStats(): OfferStats | null | undefined {
  const [stats, setStats] = useState<OfferStats | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    Promise.all([fetchCategories(), fetchOfferCounts(), fetchAverageSalaries(), fetchCompanies()])
      .then(([categories, counts, salaries, companies]) => {
        if (!active) return;
        const stats = categories.map((c) => ({
          value: c.value,
          label: c.label,
          count: counts[c.label] ?? 0,
          averageSalary: salaries[c.label],
        }));
        setStats({
          categories: stats,
          companies,
          totalOffers: stats.reduce((sum, c) => sum + c.count, 0),
        });
      })
      .catch(() => active && setStats(null));
    return () => {
      active = false;
    };
  }, []);

  return stats;
}

export const formatPln = (value: number) => `${Math.round(value).toLocaleString("pl-PL")} zł`;
