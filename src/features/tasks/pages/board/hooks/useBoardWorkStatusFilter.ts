import { useState, useCallback, useEffect } from "react";
import type { CreatedWorkStatus } from "../api/boardApi";

const STORAGE_KEY = "board-created-work-status";

const isCreatedWorkStatus = (v: unknown): v is CreatedWorkStatus =>
  v === "NOT_STARTED" || v === "IN_PROGRESS" || v === "COMPLETED";

/**
 * "Яратилди" устуни учун progress фильтри (`workStatus`):
 * `NOT_STARTED` / `IN_PROGRESS` / `COMPLETED`. localStorage да сақланади.
 * `null` — фильтр йўқ (барча).
 */
export function useBoardWorkStatusFilter() {
  const [workStatus, setWorkStatus] = useState<CreatedWorkStatus | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored && isCreatedWorkStatus(stored)) {
        setWorkStatus(stored);
      }
    } catch (error) {
      console.error("Error reading work status filter:", error);
    } finally {
      setInitialized(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !initialized) return;
    try {
      if (workStatus) {
        window.localStorage.setItem(STORAGE_KEY, workStatus);
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      console.error("Error saving work status filter:", error);
    }
  }, [workStatus, initialized]);

  const handleWorkStatusChange = useCallback(
    (next: CreatedWorkStatus | null) => {
      setWorkStatus(next);
    },
    [],
  );

  return {
    workStatus,
    handleWorkStatusChange,
    workStatusInitialized: initialized,
  };
}
