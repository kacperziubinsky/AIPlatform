"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RegisterUserStep2, RegisterUserStep1 } from "@/services/auth-service";
import { LoginUser } from "@/services/auth-service";
import { setToken } from "@/lib/auth-token";
import { Experience, EXPERIENCE_OPTIONS } from "@/types/offer";

type Role = "Applicant" | "Recruiter";

export default function RegisterWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<Role>("Applicant");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [phone, setPhone] = useState("+48");
  const [city, setCity] = useState("");
  const [stackInput, setStackInput] = useState("C#, .NET, PostgreSQL, Docker");
  const [experience, setExperience] = useState<Experience>(Experience.Junior);

  const isRecruiter = role === "Recruiter";
  const id = useId();
  const step2HeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step === 2) step2HeadingRef.current?.focus();
  }, [step]);

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      await RegisterUserStep1({
        email,
        password,
        role,
      });

      const authData = await LoginUser({ email, password });
      setToken(authData.token);

      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Błąd rejestracji.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const stackArray = isRecruiter
      ? []
      : stackInput
          .split(",")
          .map((item) => item.trim())
          .filter((item) => item.length > 0);

    try {
      await RegisterUserStep2(
        {
          firstName: firstname,
          lastName: lastname,
          phoneNumber: phone,
          city,
          stack: stackArray,
          experience: Number(experience) as Experience,
        }
      );

      router.push("/offers");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nie udało się zapisać profilu.");
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass =
    "w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-lime-600 focus:outline-none";

  return (
    <div className="w-full max-w-md bg-white p-8 border border-gray-200 rounded-2xl shadow-sm">
      <ol aria-label="Etapy rejestracji" className="flex items-center justify-between mb-6">
        <li aria-current={step === 1 ? "step" : undefined} className={`flex-1 text-center font-semibold text-xs py-1 border-b-2 ${step === 1 ? "border-lime-600 text-lime-700" : "border-gray-200 text-gray-600"}`}>
          1. Konto
        </li>
        <li aria-current={step === 2 ? "step" : undefined} className={`flex-1 text-center font-semibold text-xs py-1 border-b-2 ${step === 2 ? "border-lime-600 text-lime-700" : "border-gray-200 text-gray-600"}`}>
          {isRecruiter ? "2. Profil Rekrutera" : "2. Profil Kandydata"}
        </li>
      </ol>

      {error && (
        <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}

      {step === 1 && (
        <form onSubmit={handleStep1Submit} className="space-y-4">
          <fieldset>
            <legend className="sr-only">Typ konta</legend>
            <div className="grid grid-cols-2 gap-1 p-1 bg-gray-100 rounded-lg">
              {([
                ["Applicant", "Szukam pracy"],
                ["Recruiter", "Jestem rekruterem"],
              ] as const).map(([value, label]) => (
                <label
                  key={value}
                  className={`py-2 text-sm font-medium rounded-md transition-colors text-center cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-blue-700 ${
                    role === value ? "bg-white text-lime-700 shadow-sm" : "text-gray-600 hover:text-gray-800"
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={value}
                    checked={role === value}
                    onChange={() => setRole(value)}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor={`${id}-email`} className="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
            <input
              id={`${id}-email`}
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder={isRecruiter ? "rekruter@firma.com" : "kandydat@example.com"}
            />
          </div>

          <div>
            <label htmlFor={`${id}-password`} className="block text-sm font-medium text-gray-700 mb-1">Hasło</label>
            <input
              id={`${id}-password`}
              autoComplete="new-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-lime-700 hover:bg-lime-800 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50 mt-2"
          >
            {isLoading ? "Tworzenie konta..." : "Przejdź do profilu"}
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleStep2Submit} aria-labelledby={`${id}-step2`} className="space-y-4">
          <h2
            id={`${id}-step2`}
            ref={step2HeadingRef}
            tabIndex={-1}
            className="text-lg font-semibold text-gray-900 focus:outline-none"
          >
            Konto utworzone. Krok 2: uzupełnij profil
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${id}-firstname`} className="block text-sm font-medium text-gray-700 mb-1">Imię</label>
              <input
                id={`${id}-firstname`}
                autoComplete="given-name"
                type="text"
                required
                value={firstname}
                onChange={(e) => setFirstname(e.target.value)}
                className={inputClass}
                placeholder="Jan"
              />
            </div>
            <div>
              <label htmlFor={`${id}-lastname`} className="block text-sm font-medium text-gray-700 mb-1">Nazwisko</label>
              <input
                id={`${id}-lastname`}
                autoComplete="family-name"
                type="text"
                required
                value={lastname}
                onChange={(e) => setLastname(e.target.value)}
                className={inputClass}
                placeholder="Testowy"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${id}-phone`} className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
              <input
                id={`${id}-phone`}
                autoComplete="tel"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass}
                placeholder="+48123456789"
              />
            </div>
            <div>
              <label htmlFor={`${id}-city`} className="block text-sm font-medium text-gray-700 mb-1">Miasto</label>
              <input
                id={`${id}-city`}
                autoComplete="address-level2"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputClass}
                placeholder="Warszawa"
              />
            </div>
          </div>

          {!isRecruiter && (
            <>
              <div>
                <label htmlFor={`${id}-experience`} className="block text-sm font-medium text-gray-700 mb-1">
                  Doświadczenie
                </label>
                <select
                  id={`${id}-experience`}
                  value={experience}
                  onChange={(e) => setExperience(Number(e.target.value) as Experience)}
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-lime-600 focus:outline-none"
                >
                  {EXPERIENCE_OPTIONS.map((x) => (
                    <option key={x.value} value={x.value}>
                      {x.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={`${id}-stack`} className="block text-sm font-medium text-gray-700 mb-1">
                  Stos technologiczny (rozdziel po przecinku)
                </label>
                <input
                  id={`${id}-stack`}
                  type="text"
                  required
                  value={stackInput}
                  onChange={(e) => setStackInput(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-lime-600 focus:outline-none font-mono text-xs"
                  placeholder="C#, .NET, PostgreSQL, Docker"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-lime-700 hover:bg-lime-800 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50 mt-2"
          >
            {isLoading
              ? "Zapisywanie..."
              : isRecruiter
              ? "Zakończ i przejdź do panelu"
              : "Zakończ i przejdź do ofert"}
          </button>
        </form>
      )}
    </div>
  );
}