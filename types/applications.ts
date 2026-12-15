export type ApplicationStatus =
  | "Submitted"
  | "InReview"
  | "Interview"
  | "Offered"
  | "Hired"
  | "Rejected"
  | "Withdrawn";

export type AiEvaluationStatus = "Pending" | "Processing" | "AwaitingAnswers" | "Completed" | "Failed";

export type MatchLevel = "None" | "Weak" | "Partial" | "Full";

export type EvaluationSource = "AI" | "Recruiter";

export interface CreateApplication {
  offerId: string;
  cvId: string;
  coverLetter?: string;
}

export interface CreatedApplication {
  id: string;
  offerId: string;
  status: ApplicationStatus;
  createdAt: string;
}

export interface MyApplication {
  id: string;
  offerId: string;
  offerTitle: string | null;
  company: string | null;
  status: ApplicationStatus;
  appliedAt: string;
  updatedAt: string;
}

export interface RequirementAssessment {
  requirementId: string;
  name: string;
  weight: number;
  isRequired: boolean;
  level: MatchLevel;
  evidence: string | null;
}

export interface Evaluation {
  id: string;
  score: number;
  comment: string | null;
  source: EvaluationSource;
  breakdown: RequirementAssessment[];
  createdAt: string;
}

export interface RecruiterApplication {
  id: string;
  offerId: string;
  applicantId: string;
  cvId: string;
  coverLetter: string | null;
  status: ApplicationStatus;
  aiStatus: AiEvaluationStatus;
  aiScore: number | null;
  aiError: string | null;
  evaluations: Evaluation[];
  history: StatusChange[];
  createdAt: string;
}

export interface StatusChange {
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  changedBy: string;
  changedByRole: "Applicant" | "Recruiter";
  note: string | null;
  changedAt: string;
}

export interface CandidateProfile {
  firstname: string | null;
  lastname: string | null;
  phone: string | null;
  city: string | null;
  stack: string[];
  experience: number;
}

export interface ParsedCv {
  fullName: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  skills: string[];
  workHistory: { title: string | null; company: string | null; start: string | null; end: string | null }[];
  education: { degree: string | null; school: string | null; field: string | null }[];
  languages: { name: string; level: string | null }[];
}

export interface Candidate {
  applicantId: string;
  profile: CandidateProfile | null;
  cv: {
    id: string;
    fileName: string | null;
    uploadedAt: string | null;
    parseStatus: string;
    parseError: string | null;
    data: ParsedCv | null;
    isDeleted: boolean;
  };
}

export interface ChangeStatusRequest {
  status: ApplicationStatus;
  note?: string;
}

/** The API caps the whole multipart request at 10 MB, so leave room for its overhead. */
export const CV_ANALYSIS_MAX_MB = 9;

export interface CvAnalysis {
  score: number;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
}

export const AI_EVALUATION_COMMENT_MAX = 2000;

export interface RequestAiEvaluationRequest {
  /** Optional guidance for the AI, e.g. what to focus on during re-evaluation. */
  comment?: string;
}

export interface CreateEvaluationRequest {
  score: number;
  comment?: string;
}

export const STATUS_LABELS: Record<ApplicationStatus, { label: string; className: string }> = {
  Submitted: { label: "Wysłana", className: "bg-blue-100 text-blue-800" },
  InReview: { label: "W trakcie", className: "bg-amber-100 text-amber-800" },
  Interview: { label: "Rozmowa", className: "bg-purple-100 text-purple-800" },
  Offered: { label: "Oferta", className: "bg-teal-100 text-teal-800" },
  Hired: { label: "Zatrudniony", className: "bg-lime-100 text-lime-800" },
  Rejected: { label: "Odrzucona", className: "bg-red-100 text-red-800" },
  Withdrawn: { label: "Wycofana", className: "bg-gray-100 text-gray-600" },
};

export const AI_STATUS_LABELS: Record<AiEvaluationStatus, string> = {
  Pending: "Oczekuje na ocenę",
  Processing: "Ocenianie...",
  AwaitingAnswers: "Czeka na odpowiedzi",
  Completed: "Oceniono",
  Failed: "Błąd oceny",
};

export function isAiInProgress(status: AiEvaluationStatus) {
  return status === "Pending" || status === "Processing";
}

export const FINAL_STATUSES: ApplicationStatus[] = ["Hired", "Rejected", "Withdrawn"];

const PIPELINE: ApplicationStatus[] = ["Submitted", "InReview", "Interview", "Offered", "Hired"];

export function allowedNextStatuses(from: ApplicationStatus): ApplicationStatus[] {
  if (FINAL_STATUSES.includes(from)) return [];
  const index = PIPELINE.indexOf(from);
  return [...PIPELINE.slice(index + 1), "Rejected"];
}
