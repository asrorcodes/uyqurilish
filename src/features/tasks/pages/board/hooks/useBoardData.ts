import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  moveToProgress,
  updateWorkStatus,
  updateCreatedOrder,
  updateOrdersOrder,
  deleteCreatedOrder,
  deleteWorkOrder,
  type CreatedWorkStatus,
} from "../api/boardApi";
import type {
  BoardWorkItem,
  BoardFilters,
  BoardStatus,
  MoveToProgressRequest,
} from "../types";
import { useAppToast } from "@/components/common/toast";
import { useBoardDataQuery, boardDataKeys } from "./useBoardDataQuery";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

export const useBoardData = (
  filters: BoardFilters,
  showArchived = false,
  createdWorkStatus: CreatedWorkStatus | null = null,
) => {
  const toast = useAppToast();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const isWarehouseman = user?.roles?.includes("WAREHOUSEMAN");
  const isForeman = user?.roles?.includes("FOREMAN");

  // React Query hook - ma'lumotlarni cache'laydi va avtomatik yangilaydi
  // To'g'ridan-to'g'ri cache'dan foydalanamiz, local state yo'q!
  const {
    created,
    inProgress,
    finished,
    archived,
    categories,
    createdTotal,
    inProgressTotal,
    finishedTotal,
    loading,
    isFetching,
    error,
    refetch: queryRefetch,
    createdQuery,
    inProgressQuery,
    finishedQuery,
    archivedQuery,
    hasMoreCreated,
    loadMoreCreated,
    loadingMoreCreated,
    hasMoreActive,
    loadMoreActive,
    loadingMoreActive,
  } = useBoardDataQuery(filters, showArchived, createdWorkStatus);

  // Refetch function - React Query refetch'ni chaqiramiz
  const refetch = useCallback(
    async (showLoading = true) => {
      try {
        await queryRefetch(showLoading);
      } catch (err: any) {
        console.error("Board data refetch error:", err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          "Маълумот юклашда хатолик";
        if (showLoading) {
          toast.error("Хатолик", errorMessage);
        }
      }
    },
    [queryRefetch, toast],
  );

  const handleMoveToProgress = useCallback(
    async (data: MoveToProgressRequest) => {
      try {
        const newWork = await moveToProgress(data);
        toast.success("Muvaffaqiyatli", "Иш жараёнга олиб келди");
        // Infinite query cache yangilash uchun refetch
        queryClient.invalidateQueries({ queryKey: boardDataKeys.all });
        queryRefetch(false).catch(() => {});
        return newWork;
      } catch (err: any) {
        console.error("Move to progress error:", err);
        queryRefetch(false).catch(() => {});
        const errorMessage =
          err?.response?.data?.message || err.message || "Олиб келишда хатолик";
        toast.error("Хатолик", errorMessage);
        throw err;
      }
    },
    [toast, queryClient, queryRefetch],
  );

  const handleStatusChange = useCallback(
    async (
      work: BoardWorkItem,
      newStatus: BoardStatus,
      insertIndex?: number,
    ) => {
      // Joriy ma'lumot hook'dan (infinite query natijasi)
      const currentActiveData = { inProgress, finished };
      let updatedWork: BoardWorkItem = { ...work, status: newStatus };
      let newOrderForOrders: number | undefined;

      // If same status (reordering within column)
      if (work.status === newStatus && insertIndex !== undefined) {
        const currentArray =
          newStatus === "IN_PROGRESS"
            ? currentActiveData.inProgress
            : currentActiveData.finished;

        const fromIndex = currentArray.findIndex((w) => w.id === work.id);
        if (fromIndex !== -1) {
          const targetIndex =
            insertIndex <= fromIndex
              ? insertIndex
              : Math.max(insertIndex - 1, 0);
          const targetItem = currentArray[targetIndex];
          if (targetItem && typeof targetItem.order === "number") {
            newOrderForOrders = targetItem.order;
            updatedWork = { ...updatedWork, order: newOrderForOrders };
          }
        }

        queryClient.invalidateQueries({ queryKey: boardDataKeys.all });
      } else {
        // Different status - order for API
        if (newStatus === "IN_PROGRESS") {
          if (
            insertIndex !== undefined &&
            currentActiveData.inProgress.length > 0
          ) {
            const targetIndex = Math.max(
              0,
              Math.min(insertIndex, currentActiveData.inProgress.length - 1),
            );
            const targetItem = currentActiveData.inProgress[targetIndex];
            if (targetItem && typeof targetItem.order === "number") {
              newOrderForOrders = targetItem.order;
              updatedWork = { ...updatedWork, order: newOrderForOrders };
            }
          }
        } else if (newStatus === "FINISHED") {
          if (
            insertIndex !== undefined &&
            currentActiveData.finished.length > 0
          ) {
            const targetIndex = Math.max(
              0,
              Math.min(insertIndex, currentActiveData.finished.length - 1),
            );
            const targetItem = currentActiveData.finished[targetIndex];
            if (targetItem && typeof targetItem.order === "number") {
              newOrderForOrders = targetItem.order;
              updatedWork = { ...updatedWork, order: newOrderForOrders };
            }
          }
        }
        queryClient.invalidateQueries({ queryKey: boardDataKeys.all });
      }

      try {
        // Status o'zgarsa - statusni yangilaymiz (FOREMAN: Жараёнда → Якунланди = PATCH PENDING)
        if (work.status !== newStatus) {
          const apiStatus =
            newStatus === "FINISHED"
              ? isForeman
                ? "PENDING"
                : "COMPLETED"
              : newStatus === "ARCHIVED"
                ? "ARCHIVED"
                : "IN_PROGRESS";
          await updateWorkStatus(work.id, apiStatus);
        }

        // Order o'zgarsa - orderni ham backendga yuboramiz
        if (
          (newStatus === "IN_PROGRESS" || newStatus === "FINISHED") &&
          typeof newOrderForOrders === "number"
        ) {
          updateOrdersOrder(work.id, newOrderForOrders).catch((err) => {
            console.error("updateOrdersOrder error:", err);
            // Backenddagi tartibni qayta yuklab olish
            queryRefetch(false).catch(() => {});
          });
        }

        // Background'da yangi ma'lumotlarni yuklaymiz (loading ko'rsatmasdan)
        queryRefetch(false).catch((err) => {
          console.error("Background refetch error:", err);
        });

        if (work.status !== newStatus) {
          toast.success("Muvaffaqiyatli", "Статус янгиланди");
        }
      } catch (err: any) {
        queryClient.invalidateQueries({ queryKey: boardDataKeys.all });
        queryRefetch(false).catch(() => {});

        console.error("Status change error:", err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          "Статусни ўзгартиришда хатолик";
        toast.error("Хатолик", errorMessage);
      }
    },
    [
      toast,
      queryClient,
      queryRefetch,
      isWarehouseman,
      isForeman,
      inProgress,
      finished,
    ],
  );

  const handleReorder = useCallback(
    (status: BoardStatus, workId: number, insertIndex: number) => {
      if (status === "CREATED") {
        const currentCreated = created;

        const work = currentCreated.find((w) => w.id === workId);
        if (!work) return;

        const fromIndex = currentCreated.findIndex((w) => w.id === workId);
        if (fromIndex === -1) return;

        // Target indexni eski massiv bo'yicha hisoblaymiz
        const targetIndex =
          insertIndex <= fromIndex ? insertIndex : Math.max(insertIndex - 1, 0);
        const targetItem = currentCreated[targetIndex];
        const targetOrder = targetItem?.order ?? 0;

        // Backend order'ni yangilaymiz; xatolik bo'lsa qayta yuklaymiz
        updateCreatedOrder(workId, targetOrder).catch((err) => {
          console.error("updateCreatedOrder error:", err);
          queryClient.invalidateQueries({ queryKey: boardDataKeys.all });
          queryRefetch(false).catch(() => {});
        });
      } else if (status === "IN_PROGRESS" || status === "FINISHED") {
        const currentArray = status === "IN_PROGRESS" ? inProgress : finished;
        const work = currentArray.find((w) => w.id === workId);
        if (!work) return;
        queryClient.invalidateQueries({ queryKey: boardDataKeys.all });
      }
    },
    [queryClient, queryRefetch, created, inProgress, finished],
  );

  const handleDeleteCreatedWork = useCallback(
    async (id: number) => {
      const res = await deleteCreatedOrder(id);
      if (res.success) {
        toast.success("Муваффақиятли", "Ўчирилди");
        await queryClient.invalidateQueries({ queryKey: boardDataKeys.all });
      } else {
        toast.error("Хатолик", res.message);
      }
    },
    [toast, queryClient],
  );

  const handleDeleteWorkOrder = useCallback(
    async (id: number) => {
      const res = await deleteWorkOrder(id);
      if (res.success) {
        toast.success("Муваффақиятли", "Ўчирилди");
        await queryClient.invalidateQueries({ queryKey: boardDataKeys.all });
      } else {
        toast.error("Хатолик", res.message);
      }
    },
    [toast, queryClient],
  );

  return {
    created,
    inProgress,
    finished,
    // Global loading (initial yuklanish uchun)
    loading,
    isFetching, // Background fetch indicator
    error,
    // Column-level loading (faqat initial loading uchun, background refetch uchun emas)
    // isFetching background refetch paytida true bo'lib qoladi, shuning uchun isLoading ishlatamiz
    createdLoading: createdQuery?.isLoading ?? false,
    inProgressLoading: inProgressQuery?.isLoading ?? false,
    finishedLoading: finishedQuery?.isLoading ?? false,
    archived,
    archivedLoading: archivedQuery?.isLoading ?? false,
    refetch,
    handleMoveToProgress,
    handleStatusChange,
    handleReorder,
    handleDeleteCreatedWork,
    handleDeleteWorkOrder,
    categories,
    hasMoreCreated,
    loadMoreCreated,
    loadingMoreCreated,
    hasMoreActive,
    loadMoreActive,
    loadingMoreActive,
    createdTotal,
    inProgressTotal,
    finishedTotal,
  };
};
