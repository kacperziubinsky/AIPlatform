"use client";

import { useId, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoginUser } from "@/services/auth-service";
import { setToken } from "@/lib/auth-token";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("redirectTo");
  const redirectTo = requested && requested.startsWith("/") && !requested.startsWith("//") ? requested : "/offers";
  const expired = searchParams.get("expired") === "1";

  const id = useId();
  const errorId = `${id}-error`;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const data = await LoginUser({ email, password });
      
      setToken(data.token);

      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Błąd logowania");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 w-full max-w-sm">
      {expired && !error && (
        <div role="status" className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg">
          Sesja wygasła. Zaloguj się ponownie.
        </div>
      )}

      {error && (
        <div id={errorId} role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}

      <div>
        <label htmlFor={`${id}-email`} className="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
        <input
          id={`${id}-email`}
          type="email"
          autoComplete="email"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-lime-600 focus:outline-none"
          placeholder="twoj@email.com"
        />
      </div>

      <div>
        <label htmlFor={`${id}-password`} className="block text-sm font-medium text-gray-700 mb-1">Hasło</label>
        <input
          id={`${id}-password`}
          type="password"
          autoComplete="current-password"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-lime-600 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={isLoading}
        aria-busy={isLoading}
        className="w-full bg-lime-700 hover:bg-lime-800 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50"
      >
        {isLoading ? "Logowanie..." : "Zaloguj się"}
      </button>
    </form>
  );
}