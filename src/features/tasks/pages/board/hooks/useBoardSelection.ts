import {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { useAppToast } from "@/components/common/Toast";
import {
  archiveCreatedWorks,
  updateOrdersStatusBulk,
} from "../api/boardApi";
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
  /** FOREMAN: Жараёнда устунда Yakunlash → PENDING статусига ўзгартириш */
  isForeman?: boolean;
  /** ADMIN: FOREMAN bilan birga Жараёнда + Якунланди aralash tanlash */
  isAdmin?: boolean;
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
  handleStatusChangeApi: _handleStatusChangeApi,
  onOpenRequestMoneyModal,
  isForeman = false,
  isAdmin = false,
}: UseBoardSelectionParams) {
  const toast = useAppToast();
  const canMixProgressFinished = isForeman || isAdmin;
  const [selectedWorkIds, setSelectedWorkIds] = useState<number[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<BoardStatus | null>(null);

  const selectedWorkIdsRef = useRef<number[]>([]);
  const selectedStatusRef = useRef<BoardStatus | null>(null);
  selectedWorkIdsRef.current = selectedWorkIds;
  selectedStatusRef.current = selectedStatus;

  const selectedWorks = useMemo(() => {
    if (selectedWorkIds.length === 0) return [];
    const fromCreated = created.filter((w) => selectedWorkIds.includes(w.id));
    const fromInProgress = inProgress.filter((w) =>
      selectedWorkIds.includes(w.id),
    );
    const fromFinished = finished.filter((w) =>
      selectedWorkIds.includes(w.id),
    );
    return [...fromCreated, ...fromInProgress, ...fromFinished];
  }, [selectedWorkIds, created, inProgress, finished]);

  const hasMixedProgressFinished = useMemo(
    () =>
      selectedWorks.length > 0 &&
      selectedWorks.some((w) => w.status === "IN_PROGRESS") &&
      selectedWorks.some((w) => w.status === "FINISHED"),
    [selectedWorks],
  );

  const handleToggleSelectWork = useCallback(
    (work: BoardWorkItem, selected: boolean) => {
      setSelectedWorkIds((prev) => {
        if (selected) {
          const allowMix =
            canMixProgressFinished &&
            (work.status === "IN_PROGRESS" || work.status === "FINISHED");
          const sameOrAllowed =
            !selectedStatus ||
            selectedStatus === work.status ||
            (allowMix &&
              (selectedStatus === "IN_PROGRESS" || selectedStatus === "FINISHED"));
          if (!sameOrAllowed) return prev;
          if (prev.includes(work.id)) return prev;
          return [...prev, work.id];
        }
        return prev.filter((id) => id !== work.id);
      });
      if (selected && !selectedStatus) {
        setSelectedStatus(work.status);
      }
    },
    [selectedStatus, canMixProgressFinished],
  );

  const handleCompleteSelected = useCallback(async () => {
    const ids = selectedWorkIdsRef.current;
    const status = selectedStatusRef.current;
    if (!ids?.length || status !== "IN_PROGRESS") return;
    const items = ids.map((id) => ({ id: Number(id) })).filter((o) => o.id > 0);
    if (items.length === 0) return;
    // FOREMAN: Жараёнда → Yakunlash = PENDING (кутилмоқда), бошқа роллар = COMPLETED
    const bulkStatus = isForeman ? "PENDING" : "COMPLETED";
    try {
      await updateOrdersStatusBulk(items, bulkStatus);
      setSelectedWorkIds([]);
      setSelectedStatus(null);
      toast.success(
        "Муваффақиятли",
        isForeman
          ? `${items.length} та иш кутилмоқдага ўтказилди`
          : `${items.length} та иш якунланди`,
      );
      try {
        await refetch();
      } catch (refetchErr) {
        console.error("Refetch after complete:", refetchErr);
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      console.error("Error completing works:", error);
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Якунлашда хатолик",
      );
    }
  }, [refetch, toast, isForeman]);

  const handleArchiveSelected = useCallback(async () => {
    const ids = selectedWorkIdsRef.current ?? [];
    const status = selectedStatusRef.current;
    if (ids.length === 0) {
      toast.error("Хатолик", "Ишлар танланмаган");
      return;
    }
    const items = ids.map((id) => ({ id: Number(id) })).filter((o) => o.id > 0);
    if (items.length === 0) {
      toast.error("Хатолик", "Танланган ишлар учун ид топилмади");
      return;
    }
    try {
      if (status === "CREATED") {
        await archiveCreatedWorks(items.map((o) => o.id));
        setSelectedWorkIds([]);
        setSelectedStatus(null);
        toast.success("Муваффақиятли", `${items.length} та иш архивланди`);
        try {
          await refetch();
        } catch (refetchErr) {
          console.error("Refetch after archive (CREATED):", refetchErr);
        }
        return;
      }
      if (status !== "IN_PROGRESS" && status !== "FINISHED") {
        toast.error(
          "Хатолик",
          'Фақат "Яратилди", "Жараёнда" ва "Якунланди" ишларни архивлаш мумкин',
        );
        return;
      }
      await updateOrdersStatusBulk(items, "ARCHIVED");
      setSelectedWorkIds([]);
      setSelectedStatus(null);
      toast.success("Муваффақиятли", `${items.length} та иш архивланди`);
      try {
        await refetch();
      } catch (refetchErr) {
        console.error("Refetch after archive:", refetchErr);
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      console.error("Error archiving works:", error);
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Архивлашда хатолик",
      );
    }
  }, [refetch, toast]);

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
    header.setHasMixedProgressFinished(hasMixedProgressFinished);
    if (selectedStatus === "CREATED" && selectedWorkIds.length > 0) {
      header.setSelectedWorkIdsForResourceRequest(selectedWorkIds);
    } else {
      header.setSelectedWorkIdsForResourceRequest([]);
    }
    if (
      (selectedStatus === "FINISHED" || hasMixedProgressFinished) &&
      selectedWorks.length > 0
    ) {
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
  }, [
    selectedWorkIds,
    selectedStatus,
    selectedWorks,
    hasMixedProgressFinished,
  ]);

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
