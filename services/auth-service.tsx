import { apiFetch } from "@/lib/api-client";
import { readApiError } from "@/lib/api-error";
import { LoginRequest, AuthResponse, RegisterStep1Request, RegisterStep2Request } from "@/types/credentials";

export async function LoginUser(credentials: LoginRequest): Promise<AuthResponse> {
    const response = await apiFetch("/auth/auth/login", {
        auth: false,
        method: "POST",
        body: JSON.stringify(credentials),
    });

    if (response.status === 401) {
        throw new Error("Nieprawidłowy email lub hasło.");
    }

    if (!response.ok) {
        throw await readApiError(response, "Nie udało się zalogować.");
    }

    return response.json();
}

export async function RegisterUserStep1(credentials: RegisterStep1Request): Promise<void> {
    const response = await apiFetch("/auth/auth/register", {
        auth: false,
        method: "POST",
        body: JSON.stringify(credentials),
    });

    if (response.status === 409) {
        throw new Error("Konto z tym adresem email już istnieje.");
    }

    if (!response.ok) {
        throw await readApiError(response, "Nie udało się zarejestrować.");
    }
}

export async function RegisterUserStep2(data: RegisterStep2Request): Promise<void> {
    const response = await apiFetch("/user/api/users/me", {
        method: "PUT",
        body: JSON.stringify({
            ...data,
            firstname: data.firstName,
            lastname: data.lastName,
            phone: data.phoneNumber,
            city: data.city,
            stack: data.stack,
            experience: data.experience
        }),
    });

    if (!response.ok) {
        throw await readApiError(response, "Nie udało się zapisać profilu.");
    }
}

export async function deleteAccount(): Promise<void> {
    const response = await apiFetch("/auth/auth/me", { method: "DELETE" });

    if (!response.ok && response.status !== 404) {
        throw new Error("Nie udało się usunąć konta. Spróbuj ponownie za chwilę.");
    }
}
