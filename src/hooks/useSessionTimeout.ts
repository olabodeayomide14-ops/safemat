import { useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";

const TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
const WARNING_MS = 2 * 60 * 1000; // Warn 2 min before

// Roles that get auto-timeout (NOT patient)
const TIMEOUT_ROLES = ["operator", "hospital_primary_admin", "hospital_secondary_admin", "clinician"];

export function useSessionTimeout() {
  const { userRole, signOut } = useAuth();
  const [showWarning, setShowWarning] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const warningRef = useRef<ReturnType<typeof setTimeout>>();

  const shouldTimeout = userRole && TIMEOUT_ROLES.includes(userRole);

  const resetTimers = useCallback(() => {
    if (!shouldTimeout) return;
    setShowWarning(false);
    clearTimeout(warningRef.current);
    clearTimeout(timeoutRef.current);

    warningRef.current = setTimeout(() => setShowWarning(true), TIMEOUT_MS - WARNING_MS);
    timeoutRef.current = setTimeout(() => {
      signOut();
    }, TIMEOUT_MS);
  }, [shouldTimeout, signOut]);

  const dismissWarning = useCallback(() => {
    resetTimers();
  }, [resetTimers]);

  useEffect(() => {
    if (!shouldTimeout) return;
    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach(e => window.addEventListener(e, resetTimers, { passive: true }));
    resetTimers();
    return () => {
      events.forEach(e => window.removeEventListener(e, resetTimers));
      clearTimeout(warningRef.current);
      clearTimeout(timeoutRef.current);
    };
  }, [shouldTimeout, resetTimers]);

  return { showWarning, dismissWarning };
}
