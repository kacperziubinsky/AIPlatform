import { getToken, hasStoredToken, redirectToLogin } from "@/lib/auth-token";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

interface ApiFetchOptions extends RequestInit {
  auth?: boolean;
}

export async function apiFetch(path: string, { auth = true, ...init }: ApiFetchOptions = {}): Promise<Response> {
  const headers = new Headers(init.headers);

  if (typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    const hadToken = hasStoredToken();
    const token = getToken();
    if (!token) {
      redirectToLogin(hadToken);
      throw new Error(hadToken ? "Sesja wygasła. Zaloguj się ponownie." : "Zaloguj się, aby kontynuować.");
    }
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, { cache: "no-store", ...init, headers });

  if (auth && response.status === 401) {
    redirectToLogin(true);
    throw new Error("Sesja wygasła. Zaloguj się ponownie.");
  }

  return response;
}
