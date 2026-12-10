import Categories from "@/components/home/Categories";
import HomeHero from "@/components/home/HomeHero";
import NewOffers from "@/components/home/NewOffer";
import SalaryOverview from "@/components/home/SalaryOverview";
import TopEmployers from "@/components/home/TopEmployers";

export default function Home() {
  return (
    <div className="flex flex-col font-[family-name:var(--font-roboto)]">
      <HomeHero />
      <Categories />
      <SalaryOverview />
      <NewOffers />
      <TopEmployers />
    </div>
  );
}
