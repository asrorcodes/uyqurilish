import { useState, useCallback } from "react";
import type { BoardWorkItem } from "../types";
import type { WorkModalMode } from "../components/modals/WorkModal";

/**
 * Доскада якка иш модали: қайси иш ва қайси режим (moveToProgress / warehouseman / edit / viewCreated).
 * Очиш/ёпиш бир жойда.
 */
export function useWorkModal() {
  const [activeWork, setActiveWork] = useState<BoardWorkItem | null>(null);
  const [activeWorkMode, setActiveWorkMode] = useState<WorkModalMode>(null);

  const openWorkModal = useCallback((work: BoardWorkItem, mode: WorkModalMode) => {
    setActiveWork(work);
    setActiveWorkMode(mode);
  }, []);

  const closeActiveWorkModal = useCallback(() => {
    setActiveWork(null);
    setActiveWorkMode(null);
  }, []);

  return {
    activeWork,
    setActiveWork,
    activeWorkMode,
    setActiveWorkMode,
    openWorkModal,
    closeActiveWorkModal,
  };
}
