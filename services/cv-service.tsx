import { apiFetch } from "@/lib/api-client";
import { readApiError } from "@/lib/api-error";
import { parseUserCV, UserCV } from "@/types/cv";

export async function uploadUserCV(file: File, aiConsent = false): Promise<UserCV | null> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("aiConsent", aiConsent ? "true" : "false");

  const response = await apiFetch("/user/api/users/me/cvs", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się przesłać CV.");
  }

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  if (!text) {
    return null;
  }

  return JSON.parse(text) as UserCV;
}

export async function fetchUserCV(): Promise<UserCV[]> {
  const response = await apiFetch("/user/api/users/me/cvs");

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się pobrać listy CV.");
  }

  const text = await response.text();
  if (!text) {
    return [];
  }

  const data = JSON.parse(text);
  return data.map(parseUserCV);
}

export async function deleteUserCV(id: string): Promise<void> {
  const response = await apiFetch(`/user/api/users/me/cvs/${id}`, { method: "DELETE" });

  if (response.status === 404) {
    throw new Error("CV nie zostało znalezione.");
  }

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się usunąć CV.");
  }
}
