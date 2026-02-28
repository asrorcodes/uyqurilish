import {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { useAppToast } from "@/components/common/Toast";
import { updateWorkStatus, archiveCreatedWorks } from "../api/boardApi";
import type { BoardWorkItem, BoardStatus } from "../types";
import type { BoardHeaderContextType } from "../context/BoardHeaderContext";

export interface UseBoardSelectionParams {
  boardHeader: BoardHeaderContextType | null;
  created: BoardWorkItem[];
  inProgress: BoardWorkItem[];
  finished: BoardWorkItem[];
  refetch: (showLoading?: boolean) => Promise<void>;
  handleStatusChangeApi: (
    work: BoardWorkItem,
    newStatus: BoardStatus,
    insertIndex?: number,
  ) => Promise<void>;
  /** "Пул сўраш" босилганда модални очиш учун (танлов бўлса) */
  onOpenRequestMoneyModal: () => void;
}

/**
 * Доскада ишлар танлови: чекбокс, header га танланган сони/статус/тугмалар, якунлаш/архивлаш/пул сўраш.
 */
export function useBoardSelection({
  boardHeader,
  created,
  inProgress,
  finished,
  refetch,
  handleStatusChangeApi,
  onOpenRequestMoneyModal,
}: UseBoardSelectionParams) {
  const toast = useAppToast();
  const [selectedWorkIds, setSelectedWorkIds] = useState<number[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<BoardStatus | null>(null);

  const selectedWorks = useMemo(() => {
    if (!selectedStatus || selectedWorkIds.length === 0) return [];
    const allWorks = [
      ...(selectedStatus === "CREATED" ? created : []),
      ...(selectedStatus === "IN_PROGRESS" ? inProgress : []),
      ...(selectedStatus === "FINISHED" ? finished : []),
    ];
    return allWorks.filter((work) => selectedWorkIds.includes(work.id));
  }, [selectedWorkIds, selectedStatus, created, inProgress, finished]);

  const handleToggleSelectWork = useCallback(
    (work: BoardWorkItem, selected: boolean) => {
      setSelectedWorkIds((prev) => {
        if (selected) {
          if (selectedStatus && selectedStatus !== work.status) return prev;
          if (prev.includes(work.id)) return prev;
          return [...prev, work.id];
        }
        return prev.filter((id) => id !== work.id);
      });
      if (selected && !selectedStatus) {
        setSelectedStatus(work.status);
      }
    },
    [selectedStatus],
  );

  const handleCompleteSelected = useCallback(async () => {
    if (selectedWorkIds.length === 0 || selectedStatus !== "IN_PROGRESS") return;
    try {
      await Promise.all(
        selectedWorkIds.map((id) => {
          const work = inProgress.find((w) => w.id === id);
          return work ? handleStatusChangeApi(work, "FINISHED") : Promise.resolve();
        }),
      );
      toast.success(
        "Муваффақиятли",
        `${selectedWorkIds.length} та иш якунланди`,
      );
      setSelectedWorkIds([]);
      setSelectedStatus(null);
      await refetch();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      console.error("Error completing works:", error);
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Якунлашда хатолик",
      );
    }
  }, [
    selectedWorkIds,
    selectedStatus,
    inProgress,
    handleStatusChangeApi,
    refetch,
    toast,
  ]);

  const handleArchiveSelected = useCallback(async () => {
    if (selectedWorkIds.length === 0) return;
    try {
      if (selectedStatus === "CREATED") {
        await archiveCreatedWorks(selectedWorkIds);
        toast.success(
          "Муваффақиятли",
          `${selectedWorkIds.length} та иш архивланди`,
        );
        setSelectedWorkIds([]);
        setSelectedStatus(null);
        await refetch();
        return;
      }
      if (selectedStatus !== "IN_PROGRESS" && selectedStatus !== "FINISHED") {
        toast.error(
          "Хатолик",
          'Фақат "Яратилди", "Жараёнда" ва "Якунланди" ишларни архивлаш мумкин',
        );
        return;
      }
      const worksToArchive =
        selectedStatus === "IN_PROGRESS"
          ? inProgress.filter((w) => selectedWorkIds.includes(w.id))
          : finished.filter((w) => selectedWorkIds.includes(w.id));
      await Promise.all(
        worksToArchive.map((work) => updateWorkStatus(work.id, "ARCHIVED")),
      );
      toast.success(
        "Муваффақиятли",
        `${selectedWorkIds.length} та иш архивланди`,
      );
      setSelectedWorkIds([]);
      setSelectedStatus(null);
      await refetch();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      console.error("Error archiving works:", error);
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Архивлашда хатолик",
      );
    }
  }, [
    selectedWorkIds,
    selectedStatus,
    inProgress,
    finished,
    refetch,
    toast,
  ]);

  const handleRequestMoney = useCallback(() => {
    if (selectedWorks.length === 0) {
      toast.error("Хатолик", "Ишлар танланмаган");
      return;
    }
    onOpenRequestMoneyModal();
  }, [selectedWorks.length, toast, onOpenRequestMoneyModal]);

  const handleRequestMoneySuccess = useCallback(() => {
    setSelectedWorkIds([]);
    setSelectedStatus(null);
    refetch();
  }, [refetch]);

  const boardHeaderRef = useRef(boardHeader);
  boardHeaderRef.current = boardHeader;

  // Tashqi signal (MainLayout) orqali tanlovni тозалаш
  useEffect(() => {
    if (!boardHeader) return;
    if (boardHeader.clearSelectionToken) {
      setSelectedWorkIds([]);
      setSelectedStatus(null);
    }
  }, [boardHeader?.clearSelectionToken]);

  useEffect(() => {
    const header = boardHeaderRef.current;
    if (!header) return;
    header.setSelectedCount(selectedWorkIds.length);
    header.setSelectedStatus(selectedStatus);
    if (selectedStatus === "CREATED" && selectedWorkIds.length > 0) {
      header.setSelectedWorkIdsForResourceRequest(selectedWorkIds);
    } else {
      header.setSelectedWorkIdsForResourceRequest([]);
    }
    if (selectedStatus === "FINISHED" && selectedWorks.length > 0) {
      const originalStatuses = selectedWorks
        .map((w) => w.originalStatus)
        .filter(
          (s): s is "PENDING" | "COMPLETED" =>
            s === "PENDING" || s === "COMPLETED",
        );
      header.setSelectedFinishedOriginalStatuses(originalStatuses);
    } else {
      header.setSelectedFinishedOriginalStatuses([]);
    }
    if (selectedWorkIds.length === 0 && selectedStatus !== null) {
      setSelectedStatus(null);
    }
  }, [selectedWorkIds, selectedStatus, selectedWorks]);

  useEffect(() => {
    const header = boardHeaderRef.current;
    if (!header) return;
    if (selectedWorks.length === 0) {
      header.setIsRequestMoneyDisabled(false);
      return;
    }
    const allCompleted = selectedWorks.every((w) => w.progress === 100);
    header.setIsRequestMoneyDisabled(allCompleted);
  }, [selectedWorks]);

  const handleCompleteSelectedRef = useRef(handleCompleteSelected);
  const handleArchiveSelectedRef = useRef(handleArchiveSelected);
  const handleRequestMoneyRef = useRef(handleRequestMoney);
  useEffect(() => {
    handleCompleteSelectedRef.current = handleCompleteSelected;
    handleArchiveSelectedRef.current = handleArchiveSelected;
    handleRequestMoneyRef.current = handleRequestMoney;
  }, [handleCompleteSelected, handleArchiveSelected, handleRequestMoney]);

  useEffect(() => {
    const header = boardHeaderRef.current;
    if (header?.setActions) {
      header.setActions({
        onComplete: () => handleCompleteSelectedRef.current(),
        onArchive: () => handleArchiveSelectedRef.current(),
        onRequestMoney: () => handleRequestMoneyRef.current(),
      });
    }
  }, []);

  return {
    selectedWorkIds,
    selectedStatus,
    selectedWorks,
    handleToggleSelectWork,
    handleCompleteSelected,
    handleArchiveSelected,
    handleRequestMoney,
    handleRequestMoneySuccess,
  };
}
