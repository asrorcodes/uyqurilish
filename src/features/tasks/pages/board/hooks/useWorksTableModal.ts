import { useState, useCallback } from "react";
import type { WorksTableItem } from "../api/boardApi";
import type { BoardWorkItem } from "../types";

export interface UseWorksTableModalParams {
  /** WorksTableItem → BoardWorkItem (qator босилганда модалга берилади) */
  createPartialBoardWorkItem: (item: WorksTableItem) => BoardWorkItem;
  /** Хатолик учун тост (handleRowClick ичида) */
  toast: { error: (title: string, message?: string) => void };
}

/**
 * Жадвалда қатор босилганда ViewCreatedWorkModal очиш: қисқа маълумот билан модал очилади.
 */
export function useWorksTableModal({
  createPartialBoardWorkItem,
  toast,
}: UseWorksTableModalParams) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedWork, setSelectedWork] = useState<BoardWorkItem | null>(null);

  const openModal = useCallback(
    (item: WorksTableItem) => {
      const partialWork = createPartialBoardWorkItem(item);
      setSelectedWork(partialWork);
      setModalOpen(true);
    },
    [createPartialBoardWorkItem],
  );

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setSelectedWork(null);
  }, []);

  const handleRowClick = useCallback(
    async (item: WorksTableItem) => {
      try {
        openModal(item);
      } catch (error: unknown) {
        const err = error as {
          name?: string;
          response?: { data?: { message?: string } };
        };
        console.error("Error opening work detail:", error);
        if (err.name !== "CanceledError" && err.name !== "AbortError") {
          toast.error(
            "Хатолик",
            err?.response?.data?.message ||
              "Қўшимча маълумотларни юклашда хатолик",
          );
        }
      }
    },
    [openModal, toast],
  );

  const handleModalOpenChange = useCallback(
    (open: boolean) => {
      setModalOpen(open);
      if (!open) setSelectedWork(null);
    },
    [],
  );

  return {
    modalOpen,
    selectedWork,
    handleRowClick,
    handleModalOpenChange,
  };
}
