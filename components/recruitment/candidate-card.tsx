"use client";

import { useEffect, useState } from "react";
import { downloadApplicationCv, fetchCandidate } from "@/services/application-service";
import { Candidate } from "@/types/applications";
import { dictionaryLabel, EXPERIENCE_OPTIONS } from "@/types/offer";

interface CandidateCardProps {
  applicationId: string;
}

function period(start: string | null, end: string | null) {
  if (!start && !end) return null;
  return `${start ?? "?"} – ${end ?? "obecnie"}`;
}

export default function CandidateCard({ applicationId }: CandidateCardProps) {
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    fetchCandidate(applicationId)
      .then(setCandidate)
      .catch((err) => setError(err instanceof Error ? err.message : "Nie udało się pobrać danych kandydata."));
  }, [applicationId]);

  const handleDownload = async () => {
    setIsDownloading(true);
    setDownloadError(null);
    try {
      await downloadApplicationCv(applicationId, candidate?.cv.fileName ?? "cv.pdf");
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Nie udało się pobrać pliku CV.");
    } finally {
      setIsDownloading(false);
    }
  };

  if (error) {
    return <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl">{error}</div>;
  }

  if (!candidate) {
    return <div className="h-40 bg-gray-100 animate-pulse rounded-xl border border-gray-200" />;
  }

  const { profile, cv } = candidate;
  const data = cv.data;
  const name =
    [profile?.firstname, profile?.lastname].filter(Boolean).join(" ") || data?.fullName || "Kandydat bez nazwy";

  return (
    <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div>
          <span className="text-xs font-semibold text-lime-700 uppercase tracking-wider">Kandydat</span>
          <h2 className="text-2xl font-bold text-gray-900 mt-1">{name}</h2>
          <p className="text-sm text-gray-500 mt-1 flex flex-wrap items-center gap-2">
            <span>📍 {profile?.city || data?.location || "Brak miasta"}</span>
            <span>•</span>
            <span>📞 {profile?.phone || data?.phone || "Brak telefonu"}</span>
            {data?.email && (
              <>
                <span>•</span>
                <a href={`mailto:${data.email}`} className="text-lime-700 hover:text-lime-800">
                  ✉️ {data.email}
                </a>
              </>
            )}
          </p>
        </div>

        {cv.isDeleted ? (
          <span className="text-sm text-gray-400 italic">Kandydat usunął to CV</span>
        ) : (
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="bg-lime-700 hover:bg-lime-800 text-white font-medium py-2 px-4 rounded-lg disabled:opacity-50"
          >
            {isDownloading ? "Pobieranie..." : "Pobierz CV"}
          </button>
        )}
      </div>

      {downloadError && <p className="text-sm text-red-600">{downloadError}</p>}

      {profile && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <h3 className="text-gray-500">Doświadczenie</h3>
            <p className="font-medium text-gray-900">{dictionaryLabel(EXPERIENCE_OPTIONS, profile.experience)}</p>
          </div>
          {profile.stack.length > 0 && (
            <div>
              <h3 className="text-gray-500 mb-1">Stack z profilu</h3>
              <div className="flex flex-wrap gap-1.5">
                {profile.stack.map((tech) => (
                  <span key={tech} className="bg-lime-100 text-lime-900 text-xs px-2 py-0.5 rounded-md border border-lime-200">
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!cv.isDeleted && cv.parseStatus === "Failed" && (
        <p className="text-sm text-red-600">Nie udało się przeanalizować CV{cv.parseError ? `: ${cv.parseError}` : "."}</p>
      )}
      {!cv.isDeleted && (cv.parseStatus === "Pending" || cv.parseStatus === "Processing") && (
        <p className="text-sm text-amber-700">CV jest jeszcze analizowane.</p>
      )}

      {data && (
        <div className="space-y-4 pt-4 border-t border-gray-100 text-sm">
          {data.skills.length > 0 && (
            <div>
              <h3 className="text-gray-500 mb-1">Umiejętności z CV</h3>
              <div className="flex flex-wrap gap-1.5">
                {data.skills.map((skill) => (
                  <span key={skill} className="bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded-md border border-gray-200">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {data.workHistory.length > 0 && (
            <div>
              <h3 className="text-gray-500 mb-1">Doświadczenie zawodowe</h3>
              <ul className="space-y-1.5">
                {data.workHistory.map((job, i) => (
                  <li key={i}>
                    <span className="font-medium text-gray-900">{job.title || "Stanowisko"}</span>
                    {job.company && <span className="text-gray-600"> · {job.company}</span>}
                    {period(job.start, job.end) && (
                      <span className="text-gray-400"> · {period(job.start, job.end)}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.education.length > 0 && (
            <div>
              <h3 className="text-gray-500 mb-1">Wykształcenie</h3>
              <ul className="space-y-1.5">
                {data.education.map((edu, i) => (
                  <li key={i}>
                    <span className="font-medium text-gray-900">{edu.school || "Uczelnia"}</span>
                    {[edu.degree, edu.field].filter(Boolean).length > 0 && (
                      <span className="text-gray-600"> · {[edu.degree, edu.field].filter(Boolean).join(", ")}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.languages.length > 0 && (
            <div>
              <h3 className="text-gray-500 mb-1">Języki</h3>
              <p className="text-gray-800">
                {data.languages.map((l) => (l.level ? `${l.name} (${l.level})` : l.name)).join(", ")}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
