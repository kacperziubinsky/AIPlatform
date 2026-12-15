import {
  Candidate,
  ChangeStatusRequest,
  CreateApplication,
  CreatedApplication,
  CreateEvaluationRequest,
  CvAnalysis,
  Evaluation,
  MyApplication,
  RecruiterApplication,
  RequestAiEvaluationRequest,
} from "@/types/applications";
import { apiFetch } from "@/lib/api-client";
import { readApiError } from "@/lib/api-error";

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await apiFetch(`/recruitment/api${path}`, init);

  if (response.status === 403) {
    throw new Error("Brak uprawnień do tej operacji.");
  }

  return response;
}

export async function createApplication(data: CreateApplication): Promise<CreatedApplication> {
  const response = await request("/applications", {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (response.status === 404) {
    throw await readApiError(response, "CV lub oferta nie jest dostępna. Odśwież i spróbuj ponownie.");
  }

  if (response.status === 409) {
    throw new Error("Już aplikowałeś na tę ofertę.");
  }

  if (!response.ok) {
    throw await readApiError(response, "Wystąpił błąd podczas wysyłania aplikacji.");
  }

  return response.json();
}

export async function fetchApplications(): Promise<MyApplication[]> {
  const response = await request("/applications/me");

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się pobrać aplikacji.");
  }

  return response.json();
}

export async function withdrawApplication(id: string): Promise<void> {
  const response = await request(`/applications/${id}`, { method: "DELETE" });

  if (response.status === 404) {
    throw new Error("Aplikacja nie została znaleziona.");
  }

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się wycofać aplikacji.");
  }
}

export async function fetchOfferApplications(offerId: string): Promise<RecruiterApplication[]> {
  const response = await request(`/offers/${offerId}/applications`);

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się pobrać aplikacji.");
  }

  return response.json();
}

export async function fetchApplicationById(id: string): Promise<RecruiterApplication> {
  const response = await request(`/applications/${id}`);

  if (response.status === 404) {
    throw new Error("Aplikacja nie została znaleziona.");
  }

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się pobrać aplikacji.");
  }

  return response.json();
}

export async function changeApplicationStatus(id: string, data: ChangeStatusRequest): Promise<void> {
  const response = await request(`/applications/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

  if (response.status === 404) {
    throw new Error("Aplikacja nie została znaleziona.");
  }

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się zmienić statusu.");
  }
}

export async function requestAiEvaluation(id: string, data: RequestAiEvaluationRequest = {}): Promise<void> {
  const response = await request(`/applications/${id}/ai-evaluation`, {
    method: "POST",
    body: JSON.stringify({ comment: data.comment?.trim() || null }),
  });

  if (response.status === 404) {
    throw new Error("Aplikacja nie została znaleziona.");
  }

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się zlecić oceny AI.");
  }
}

export async function analyseCv(offerId: string, file: File, signal?: AbortSignal): Promise<CvAnalysis> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await request(`/offers/${offerId}/cv-analysis`, { method: "POST", body: formData, signal });

  if (response.status === 400) {
    throw new Error("Nie udało się odczytać CV. Sprawdź, czy plik nie jest uszkodzony i zawiera tekst, a nie skan.");
  }

  if (response.status === 404) {
    throw new Error("Oferta nie jest już dostępna.");
  }

  if (response.status === 413) {
    throw new Error("Plik jest za duży.");
  }

  if (response.status >= 500) {
    throw new Error("Analiza AI jest chwilowo niedostępna. Spróbuj ponownie później.");
  }

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się przeanalizować CV.");
  }

  return response.json();
}

export async function addEvaluation(id: string, data: CreateEvaluationRequest): Promise<Evaluation> {
  const response = await request(`/applications/${id}/evaluations`, {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się dodać oceny.");
  }

  return response.json();
}

export async function fetchCandidate(id: string): Promise<Candidate> {
  const response = await request(`/applications/${id}/candidate`);

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się pobrać danych kandydata.");
  }

  return response.json();
}

export async function downloadApplicationCv(id: string, fallbackName: string): Promise<void> {
  const response = await request(`/applications/${id}/cv/file`);

  if (response.status === 404) {
    throw new Error("Plik CV nie jest już dostępny.");
  }

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się pobrać pliku CV.");
  }

  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(disposition);
  const fileName = match ? decodeURIComponent(match[1] ?? match[2]) : fallbackName;

  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
