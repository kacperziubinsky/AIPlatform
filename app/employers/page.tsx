import type { Metadata } from "next";
import PageIntro from "@/components/layout/PageIntro";
import EmployerDirectory from "@/components/employers/EmployerDirectory";

export const metadata: Metadata = {
  title: "Pracodawcy",
  description: "Firmy, które obecnie rekrutują w portalu.",
};

export default function EmployersPage() {
  return (
    <div className="font-[family-name:var(--font-roboto)]">
      <PageIntro crumb="Pracodawcy" title="Pracodawcy" subtitle="Firmy, które mają teraz aktywne oferty pracy. Wybierz firmę, aby zobaczyć jej ogłoszenia." />
      <EmployerDirectory />
    </div>
  );
}
