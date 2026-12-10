import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export async function generateMetadata({ params }: LayoutProps<"/offers/[id]">): Promise<Metadata> {
  const { id } = await params;

  try {
    const res = await fetch(`${API_URL}/offer/offers/${id}`, { cache: "no-store" });
    if (!res.ok) return { title: "Nie znaleziono oferty" };

    const offer: { title?: string; company?: string; description?: string } = await res.json();
    return {
      title: offer.company ? `${offer.title} – ${offer.company}` : offer.title ?? "Oferta pracy",
      description: offer.description?.slice(0, 160),
    };
  } catch {
    return { title: "Oferta pracy" };
  }
}

async function Connection() {
  await connection();
  return null;
}

export default function OfferLayout({ children }: LayoutProps<"/offers/[id]">) {
  return (
    <>
      {children}
      <Suspense>
        <Connection />
      </Suspense>
    </>
  );
}
