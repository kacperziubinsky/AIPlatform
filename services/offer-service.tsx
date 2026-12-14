import { JobOffer, OfferFilterRequest, CreateOfferRequest, UpdateOfferRequest, PagedResult } from "@/types/offer";
import { apiFetch } from "@/lib/api-client";
import { readApiError } from "@/lib/api-error";

export async function fetchJobOffers(filters?: OfferFilterRequest): Promise<PagedResult<JobOffer>> {
    const queryParams = new URLSearchParams();

    if (filters?.searchTerm) queryParams.append("searchTerm", filters.searchTerm);
    if (filters?.category !== undefined) queryParams.append("category", filters.category.toString());
    if (filters?.experience !== undefined) queryParams.append("experience", filters.experience.toString());
    if (filters?.workMode !== undefined) queryParams.append("workMode", filters.workMode.toString());
    if (filters?.location) queryParams.append("location", filters.location);
    if (filters?.company) queryParams.append("company", filters.company);
    if (filters?.minSalary !== undefined) queryParams.append("minSalary", filters.minSalary.toString());
    if (filters?.maxSalary !== undefined) queryParams.append("maxSalary", filters.maxSalary.toString());
    if (filters?.page !== undefined) queryParams.append("page", filters.page.toString());
    if (filters?.pageSize !== undefined) queryParams.append("pageSize", filters.pageSize.toString());

    const query = queryParams.toString();
    const response = await apiFetch(`/offer/offers${query ? `?${query}` : ""}`, { auth: false });

    if (!response.ok) {
        throw await readApiError(response, "Nie udało się pobrać ofert.");
    }

    return response.json();
}

export async function fetchJobOfferById(id: string): Promise<JobOffer> {
  const response = await apiFetch(`/offer/offers/${id}`, { auth: false });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("Oferta nie została znaleziona.");
    }
    throw await readApiError(response, "Nie udało się pobrać oferty.");
  }

  return response.json();
}

export async function fetchMyOffers(): Promise<JobOffer[]> {
  const response = await apiFetch("/offer/offers/mine");

  if (response.status === 403) {
    throw new Error("Tylko rekruterzy mają dostęp do tej strony.");
  }

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się pobrać ofert.");
  }

  const data: JobOffer[] | PagedResult<JobOffer> = await response.json();
  return Array.isArray(data) ? data : data.items;
}

export async function DeleteOffer(id: string): Promise<void> {
  const response = await apiFetch(`/offer/offers/${id}`, { method: "DELETE" });

  if (response.status === 404) {
    throw new Error("Oferta nie została znaleziona.");
  }

  if (response.status === 403) {
    throw new Error("Brak uprawnień do usunięcia tej oferty.");
  }

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się usunąć oferty.");
  }
}

export async function CreateOffer(data: CreateOfferRequest): Promise<JobOffer> {
  const response = await apiFetch("/offer/offers", {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się utworzyć oferty.");
  }

  return response.json();
}

export async function UpdateOffer(id: string, data: UpdateOfferRequest): Promise<void> {
  const response = await apiFetch(`/offer/offers/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

  if (response.status === 404) {
    throw new Error("Oferta nie została znaleziona.");
  }

  if (response.status === 403) {
    throw new Error("Brak uprawnień do edycji tej oferty.");
  }

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się zaktualizować oferty.");
  }
}
