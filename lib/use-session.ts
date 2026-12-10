"use client";

import { useSyncExternalStore } from "react";
import { onSessionChange, readSession, type SessionKind } from "@/lib/auth-token";

export function useSession(): SessionKind {
  return useSyncExternalStore(onSessionChange, readSession, () => "checking");
}
