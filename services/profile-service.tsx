import { apiFetch } from "@/lib/api-client";
import { readApiError } from "@/lib/api-error";
import { UserProfile, parseUserProfile } from "@/types/profile";

export async function fetchUserProfile(): Promise<UserProfile> {
  const response = await apiFetch("/user/api/users/me");

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się pobrać profilu.");
  }

  const data = await response.json();
  return parseUserProfile(data);
}

export async function updateUserProfile(profileData: Partial<UserProfile>): Promise<UserProfile> {
  const response = await apiFetch("/user/api/users/me", {
    method: "PUT",
    body: JSON.stringify({
      firstname: profileData.firstName,
      lastname: profileData.lastName,
      phone: profileData.phoneNumber,
      city: profileData.city,
      stack: profileData.stack,
      experience: profileData.experience,
    }),
  });

  if (!response.ok) {
    throw await readApiError(response, "Nie udało się zapisać profilu.");
  }

  const data = await response.json();
  return parseUserProfile(data);
}
