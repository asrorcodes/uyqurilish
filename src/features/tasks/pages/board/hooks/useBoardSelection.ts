import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useAppToast } from "@/components/common/toast";
import { archiveCreatedWorks, updateOrdersStatusBulk } from "../api/boardApi";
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
  /** "Аналитика" босилганда модални очиш учун (танланган ишлар бўйича) */
  onOpenAnalyticsModal: () => void;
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
  onOpenAnalyticsModal,
  isForeman = false,
  isAdmin = false,
}: UseBoardSelectionParams) {
  const toast = useAppToast();
  const canMixProgressFinished = isForeman || isAdmin;
  const [selectedWorkIds, setSelectedWorkIds] = useState<number[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<BoardStatus | null>(
    null,
  );
  const [selectedBuildingName, setSelectedBuildingName] = useState<
    string | null
  >(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<number | null>(
    null,
  );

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
    const fromFinished = finished.filter((w) => selectedWorkIds.includes(w.id));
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
        if (!selected) {
          return prev.filter((id) => id !== work.id);
        }

        if (prev.includes(work.id)) return prev;

        // Agar allaqachon tanlangan ishlar bo'lsa, birinchisi bilan solishtiramiz
        if (prev.length > 0) {
          const firstId = prev[0];
          const allItems = [...created, ...inProgress, ...finished];
          const firstWork = allItems.find((w) => w.id === firstId);

          if (firstWork) {
            // 1. Objekt (Building) bo'yicha cheklov
            // Eslatma: Ba'zi joylarda buildingName bo'sh, shuning uchun sectionName ni ham tekshiramiz
            if (firstWork.buildingId !== work.buildingId) {
              return prev;
            }

            // 2. Status bo'yicha cheklov
            const allowMix =
              canMixProgressFinished &&
              (work.status === "IN_PROGRESS" || work.status === "FINISHED");

            const sameStatus = firstWork.status === work.status;
            const bothActive =
              (firstWork.status === "IN_PROGRESS" ||
                firstWork.status === "FINISHED") &&
              (work.status === "IN_PROGRESS" || work.status === "FINISHED");

            const sameOrAllowed = sameStatus || (allowMix && bothActive);

            if (!sameOrAllowed) return prev;
          }
        }

        return [...prev, work.id];
      });
    },
    [created, inProgress, finished, canMixProgressFinished],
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

  /**
   * "📊 Аналитика" — танлов бўлмаса ҳам очилади.
   * - Танлов > 0 → `?ids=...` режимида юкланади.
   * - Танлов === 0 → биринчи секция бўйича юкланади (модал ичида).
   */
  const handleAnalytics = useCallback(() => {
    onOpenAnalyticsModal();
  }, [onOpenAnalyticsModal]);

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
      setSelectedBuildingName(null);
    }
  }, [boardHeader?.clearSelectionToken]);

  useEffect(() => {
    if (selectedWorkIds.length === 0) {
      if (selectedStatus !== null) setSelectedStatus(null);
      if (selectedBuildingName !== null) setSelectedBuildingName(null);
      if (selectedBuildingId !== null) setSelectedBuildingId(null);
    }
  }, [selectedWorkIds, selectedStatus, selectedBuildingName, selectedBuildingId]);

  useEffect(() => {
    const header = boardHeaderRef.current;
    if (!header) return;

    if (selectedWorkIds.length > 0) {
      const firstId = selectedWorkIds[0];
      const allItems = [...created, ...inProgress, ...finished];
      const firstWork = allItems.find((w) => w.id === firstId);
      if (firstWork) {
        setSelectedStatus(firstWork.status);
        setSelectedBuildingName(
          firstWork.buildingName || firstWork.buildingSectionName || "",
        );
        setSelectedBuildingId(firstWork.buildingId);
      }
    } else {
      setSelectedStatus(null);
      setSelectedBuildingName(null);
      setSelectedBuildingId(null);
    }

    header.setSelectedCount(selectedWorkIds.length);
    header.setSelectedStatus(selectedStatus);
    header.setHasMixedProgressFinished(hasMixedProgressFinished);
    if (selectedStatus === "CREATED" && selectedWorkIds.length > 0) {
      header.setSelectedWorkIdsForResourceRequest(selectedWorkIds);
    } else if (
      isAdmin &&
      selectedStatus === "IN_PROGRESS" &&
      selectedWorkIds.length > 0
    ) {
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
    selectedBuildingId,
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
  const handleAnalyticsRef = useRef(handleAnalytics);
  useEffect(() => {
    handleCompleteSelectedRef.current = handleCompleteSelected;
    handleArchiveSelectedRef.current = handleArchiveSelected;
    handleRequestMoneyRef.current = handleRequestMoney;
    handleAnalyticsRef.current = handleAnalytics;
  }, [
    handleCompleteSelected,
    handleArchiveSelected,
    handleRequestMoney,
    handleAnalytics,
  ]);

  useEffect(() => {
    const header = boardHeaderRef.current;
    if (header?.setActions) {
      header.setActions({
        onComplete: () => handleCompleteSelectedRef.current(),
        onArchive: () => handleArchiveSelectedRef.current(),
        onRequestMoney: () => handleRequestMoneyRef.current(),
        onAnalytics: () => handleAnalyticsRef.current(),
      });
    }
  }, []);

  return {
    selectedWorkIds,
    selectedStatus,
    selectedBuildingName,
    selectedBuildingId,
    selectedWorks,
    handleToggleSelectWork,
    handleCompleteSelected,
    handleArchiveSelected,
    handleRequestMoney,
    handleAnalytics,
    handleRequestMoneySuccess,
  };
}
