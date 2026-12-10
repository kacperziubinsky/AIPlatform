import type { Metadata } from "next";
import PageIntro from "@/components/layout/PageIntro";
import SalaryReport from "@/components/salaries/SalaryReport";

export const metadata: Metadata = {
  title: "Zarobki",
  description: "Średnie wynagrodzenia w aktywnych ofertach pracy, według kategorii.",
};

export default function SalariesPage() {
  return (
    <div className="font-[family-name:var(--font-roboto)]">
      <PageIntro
        crumb="Zarobki"
        title="Raport zarobków"
        subtitle="Średnie miesięczne wynagrodzenie netto w aktualnych ofertach, liczone na bieżąco z ogłoszeń w portalu."
      />
      <SalaryReport />
    </div>
  );
}
