const TOKEN_KEY = "accessToken";
const SESSION_EVENT = "session-changed";
const NAME_ID_CLAIM = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier";
const ROLE_CLAIM = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

export interface TokenInfo {
  userId: string | null;
  role: string | null;
}

function decodePayload(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join("")
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isExpired(token: string): boolean {
  const payload = decodePayload(token);
  if (!payload) return true;
  return typeof payload.exp === "number" && payload.exp * 1000 <= Date.now();
}

function notifySessionChanged() {
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function hasStoredToken(): boolean {
  return typeof window !== "undefined" && localStorage.getItem(TOKEN_KEY) !== null;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  if (isExpired(token)) {
    clearToken();
    return null;
  }
  return token;
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
  notifySessionChanged();
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  notifySessionChanged();
}

export function onSessionChange(callback: () => void): () => void {
  window.addEventListener(SESSION_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SESSION_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function redirectToLogin(expired: boolean) {
  clearToken();
  if (window.location.pathname === "/login") return;
  const params = new URLSearchParams({ redirectTo: window.location.pathname + window.location.search });
  if (expired) params.set("expired", "1");
  window.location.assign(`/login?${params}`);
}

export function getTokenInfo(): TokenInfo {
  const token = getToken();
  const payload = token ? decodePayload(token) : null;
  if (!payload) return { userId: null, role: null };

  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const v = payload[k];
      if (typeof v === "string") return v;
      if (Array.isArray(v) && typeof v[0] === "string") return v[0];
    }
    return null;
  };

  return {
    userId: pick("sub", NAME_ID_CLAIM, "userId", "id"),
    role: pick("role", ROLE_CLAIM, "roles"),
  };
}

export type SessionKind = "checking" | "anonymous" | "candidate" | "recruiter";

export function readSession(): Exclude<SessionKind, "checking"> {
  const token = typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY);
  if (!token || isExpired(token)) return "anonymous";
  const payload = decodePayload(token) ?? {};
  const raw = payload.role ?? payload[ROLE_CLAIM] ?? payload.roles;
  const role = Array.isArray(raw) ? raw[0] : raw;
  return typeof role === "string" && role.toLowerCase() === "recruiter" ? "recruiter" : "candidate";
}
