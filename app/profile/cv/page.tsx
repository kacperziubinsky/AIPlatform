"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import UploadBox from "@/components/ui/upload-box";
import UserCvList from "@/components/ui/user-cv-list";
import EditProfileModal from "@/components/modals/EditProfileModal";
import { useAccount } from "@/components/account/AccountShell";
import { deleteUserCV, fetchUserCV } from "@/services/cv-service";
import { deleteAccount } from "@/services/auth-service";
import { clearToken } from "@/lib/auth-token";
import { dictionaryLabel, EXPERIENCE_OPTIONS } from "@/types/offer";
import type { UserCV } from "@/types/cv";

const card = "rounded-2xl border border-gray-300 bg-white p-6";
const sectionTitle = "text-[17px] font-bold text-gray-900";

export default function ProfileCvPage() {
  const router = useRouter();
  const { isRecruiter, profile, profileError, setProfile } = useAccount();
  const [cvList, setCvList] = useState<UserCV[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);

  const loadCvList = useCallback(() => {
    fetchUserCV()
      .then((cvs) => setCvList(cvs ?? []))
      .catch((err) => console.error("CV load error:", err));
  }, []);

  useEffect(() => {
    if (!isRecruiter) loadCvList();
  }, [isRecruiter, loadCvList]);

  const cvInProgress = cvList.some((cv) => cv.parseStatus === "Pending" || cv.parseStatus === "Processing");

  useEffect(() => {
    if (!cvInProgress) return;
    const timer = setInterval(loadCvList, 5000);
    return () => clearInterval(timer);
  }, [cvInProgress, loadCvList]);

  const handleDeleteAccount = async () => {
    const what = isRecruiter ? "oferty" : "CV i aplikacje";
    if (!confirm(`Czy na pewno chcesz trwale usunąć konto? Usuniemy też Twoje ${what}. Tej operacji nie można cofnąć.`)) return;
    setIsDeletingAccount(true);
    setAccountError(null);
    try {
      await deleteAccount();
      clearToken();
      router.push("/offers");
    } catch (err) {
      setAccountError(err instanceof Error ? err.message : "Nie udało się usunąć konta.");
      setIsDeletingAccount(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] font-bold tracking-[-0.28px] text-gray-900">
          {isRecruiter ? "Mój profil" : "Moje CV i profil"}
        </h1>
        <p className="text-[15px] text-gray-600">
          {isRecruiter
            ? "Zarządzaj danymi swojego konta."
            : "Uzupełnij dane i CV – rekruterzy zobaczą je przy każdej aplikacji."}
        </p>
      </div>

      {profile === undefined ? (
        <div role="status" className={`${card} h-48 animate-pulse`}>
          <span className="sr-only">Ładowanie profilu...</span>
        </div>
      ) : profile === null ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {profileError ?? "Nie udało się pobrać profilu."}
        </p>
      ) : (
        <section aria-labelledby="personal-title" className={`${card} flex flex-col gap-5`}>
          <EditProfileModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            profile={profile}
            onProfileUpdated={setProfile}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="personal-title" className={sectionTitle}>
              Dane osobowe
            </h2>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex h-9 items-center rounded-[10px] border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-50"
            >
              Edytuj profil
            </button>
          </div>

          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            {[
              ["Imię i nazwisko", `${profile.firstName} ${profile.lastName}`.trim()],
              ["Miasto", profile.city],
              ["Telefon", profile.phoneNumber],
              ...(isRecruiter ? [] : [["Doświadczenie", dictionaryLabel(EXPERIENCE_OPTIONS, profile.experience)]]),
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1">
                <dt className="text-[13px] text-gray-600">{label}</dt>
                <dd className={value ? "font-semibold text-gray-900" : "text-gray-500 italic"}>{value || "Nie podano"}</dd>
              </div>
            ))}
          </dl>

          {!isRecruiter && (
            <div className="flex flex-col gap-2">
              <h3 className="text-[13px] text-gray-600">Stack technologiczny</h3>
              {profile.stack.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {profile.stack.map((tech) => (
                    <li key={tech} className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-900">
                      {tech}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500 italic">Brak dodanych technologii.</p>
              )}
            </div>
          )}
        </section>
      )}

      {!isRecruiter && (
        <section aria-labelledby="cv-title" className={`${card} flex flex-col gap-4`}>
          <h2 id="cv-title" className={sectionTitle}>
            Dodaj lub zaktualizuj swoje CV
          </h2>
          <UploadBox onSuccess={loadCvList} />
          {cvError && (
            <p role="alert" className="text-sm text-red-700">
              {cvError}
            </p>
          )}
          <UserCvList
            cvList={cvList}
            onDelete={async (id) => {
              if (!confirm("Czy na pewno chcesz usunąć to CV?")) return;
              setCvError(null);
              try {
                await deleteUserCV(id);
                setCvList((prev) => prev.filter((cv) => cv.id !== id));
              } catch (err) {
                setCvError(err instanceof Error ? err.message : "Nie udało się usunąć CV.");
              }
            }}
          />
        </section>
      )}

      <section aria-labelledby="delete-title" className="rounded-2xl border border-red-200 bg-white p-6">
        <h2 id="delete-title" className="text-[17px] font-bold text-red-700">
          Usuń konto
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Trwale usuwa konto razem z {isRecruiter ? "ofertami" : "CV i aplikacjami"}. Tej operacji nie można cofnąć.
        </p>
        {accountError && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {accountError}
          </p>
        )}
        <button
          type="button"
          onClick={handleDeleteAccount}
          disabled={isDeletingAccount}
          className="mt-4 inline-flex h-10 items-center rounded-[10px] bg-red-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
        >
          {isDeletingAccount ? "Usuwanie..." : "Usuń konto"}
        </button>
      </section>
    </>
  );
}
