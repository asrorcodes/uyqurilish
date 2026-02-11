import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  moveToProgress,
  updateWorkStatus,
  updateCreatedOrder,
  updateOrdersOrder,
  deleteCreatedOrder,
  deleteWorkOrder,
} from '../api/boardApi';
import type {
  BoardWorkItem,
  BoardFilters,
  BoardStatus,
  MoveToProgressRequest,
} from '../types';
import { useAppToast } from '@/components/common/Toast';
import { useBoardDataQuery, boardDataKeys } from './useBoardDataQuery';
import { useAuthStore } from '@/features/auth/store/useAuthStore';

export const useBoardData = (filters: BoardFilters, showArchived = false) => {
  const toast = useAppToast();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const isWarehouseman = user?.roles?.includes('WAREHOUSEMAN');
  const isForeman = user?.roles?.includes('FOREMAN');

  // React Query hook - ma'lumotlarni cache'laydi va avtomatik yangilaydi
  // To'g'ridan-to'g'ri cache'dan foydalanamiz, local state yo'q!
  const {
    created,
    inProgress,
    finished,
    archived,
    categories,
    loading,
    isFetching,
    error,
    refetch: queryRefetch,
    createdQuery,
    activeQuery,
    archivedQuery,
  } = useBoardDataQuery(filters, showArchived);

  // Refetch function - React Query refetch'ni chaqiramiz
  const refetch = useCallback(
    async (showLoading = true) => {
      try {
        await queryRefetch(showLoading);
      } catch (err: any) {
        console.error('Board data refetch error:', err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          "Ma'lumot yuklashda xatolik";
        if (showLoading) {
          toast.error('Xatolik', errorMessage);
        }
      }
    },
    [queryRefetch, toast]
  );

  const handleMoveToProgress = useCallback(
    async (data: MoveToProgressRequest) => {
      try {
        const newWork = await moveToProgress(data);

        // Optimistic update: Cache'ni yangilaymiz
        // 1. CREATED dan olib tashlash (base va filter cache'larini)
        const updateCreatedCache = (old: BoardWorkItem[] | undefined) =>
          old?.filter((w) => w.id !== data.requiredWorkId) || [];

        queryClient.setQueryData<BoardWorkItem[]>(
          boardDataKeys.createdBase(isWarehouseman),
          updateCreatedCache
        );
        queryClient.setQueryData<BoardWorkItem[]>(
          boardDataKeys.created(filters, isWarehouseman),
          updateCreatedCache
        );

        // 2. IN_PROGRESS ga qo'shish (base va filter cache'larini)
        const updateActiveCache = (
          old:
            | { inProgress: BoardWorkItem[]; finished: BoardWorkItem[] }
            | undefined
        ) => {
          if (!old) return { inProgress: [newWork], finished: [] };
          return {
            ...old,
            inProgress: [...old.inProgress, newWork],
          };
        };

        queryClient.setQueryData<{
          inProgress: BoardWorkItem[];
          finished: BoardWorkItem[];
        }>(boardDataKeys.activeBase(isWarehouseman, isForeman), updateActiveCache);
        queryClient.setQueryData<{
          inProgress: BoardWorkItem[];
          finished: BoardWorkItem[];
        }>(boardDataKeys.active(filters, isWarehouseman, isForeman), updateActiveCache);

        toast.success('Muvaffaqiyatli', 'Иш жараёнга олиб келди');

        // Background'da cache'ni yangilaymiz
        queryRefetch(false).catch(() => {});

        return newWork;
      } catch (err: any) {
        console.error('Move to progress error:', err);
        // Xatolik bo'lsa, cache'ni qayta yuklaymiz
        queryRefetch(false).catch(() => {});
        const errorMessage =
          err?.response?.data?.message || err.message || 'Олиб келишда хатолик';
        toast.error('Xatolik', errorMessage);
        throw err;
      }
    },
    [toast, queryClient, filters, queryRefetch, isWarehouseman, isForeman]
  );

  const handleStatusChange = useCallback(
    async (
      work: BoardWorkItem,
      newStatus: BoardStatus,
      insertIndex?: number
    ) => {
      // Eski cache ma'lumotlarini saqlaymiz (xatolik bo'lsa qaytarish uchun)
      const activeCacheKey = boardDataKeys.active(filters, isWarehouseman, isForeman);
      const activeBaseKey = boardDataKeys.activeBase(isWarehouseman, isForeman);
      const oldActiveData = queryClient.getQueryData<{
        inProgress: BoardWorkItem[];
        finished: BoardWorkItem[];
      }>(activeCacheKey);
      const oldActiveBaseData = queryClient.getQueryData<{
        inProgress: BoardWorkItem[];
        finished: BoardWorkItem[];
      }>(activeBaseKey);

      // Optimistic update - cache'ni yangilaymiz
      let updatedWork: BoardWorkItem = { ...work, status: newStatus };
      let newOrderForOrders: number | undefined;

      // Cache'dan joriy ma'lumotlarni olamiz
      const currentActiveData = queryClient.getQueryData<{
        inProgress: BoardWorkItem[];
        finished: BoardWorkItem[];
      }>(activeCacheKey) || { inProgress: [], finished: [] };

      // If same status (reordering within column)
      if (work.status === newStatus && insertIndex !== undefined) {
        const currentArray =
          newStatus === 'IN_PROGRESS'
            ? currentActiveData.inProgress
            : currentActiveData.finished;

        const fromIndex = currentArray.findIndex((w) => w.id === work.id);
        if (fromIndex !== -1) {
          const targetIndex =
            insertIndex <= fromIndex
              ? insertIndex
              : Math.max(insertIndex - 1, 0);
          const targetItem = currentArray[targetIndex];
          if (targetItem && typeof targetItem.order === 'number') {
            newOrderForOrders = targetItem.order;
            updatedWork = { ...updatedWork, order: newOrderForOrders };
          }
        }

        // Cache'ni yangilaymiz (base va filter)
        const updateActiveCache = (old: any) => {
          if (!old) return old;
          const filtered =
            newStatus === 'IN_PROGRESS'
              ? old.inProgress.filter((w: BoardWorkItem) => w.id !== work.id)
              : old.finished.filter((w: BoardWorkItem) => w.id !== work.id);
            const newArray = [...filtered];
          const clampedIndex = Math.max(
            0,
            Math.min(insertIndex, newArray.length)
          );
          newArray.splice(clampedIndex, 0, updatedWork);
          return {
            ...old,
            [newStatus === 'IN_PROGRESS' ? 'inProgress' : 'finished']: newArray,
          };
        };

        queryClient.setQueryData(activeCacheKey, updateActiveCache);
        queryClient.setQueryData(activeBaseKey, updateActiveCache);
      } else {
        // Different status - remove from old, add to new
        const updateActiveCacheForStatusChange = (old: any) => {
          if (!old) return old;
          const newData = { ...old };

          // Remove from old status
          if (work.status === 'IN_PROGRESS') {
            newData.inProgress = old.inProgress.filter(
              (w: BoardWorkItem) => w.id !== work.id
            );
          } else if (work.status === 'FINISHED') {
            newData.finished = old.finished.filter(
              (w: BoardWorkItem) => w.id !== work.id
            );
          }

          // Add to new status
        if (newStatus === 'IN_PROGRESS') {
            if (insertIndex !== undefined && old.inProgress.length > 0) {
              const targetIndex = Math.max(
                0,
                Math.min(insertIndex, old.inProgress.length - 1)
              );
              const targetItem = old.inProgress[targetIndex];
              if (targetItem && typeof targetItem.order === 'number') {
                newOrderForOrders = targetItem.order;
                updatedWork = { ...updatedWork, order: newOrderForOrders };
              }
              const newArray = [...newData.inProgress];
              const clampedIndex = Math.max(
                0,
                Math.min(insertIndex, newArray.length)
              );
              newArray.splice(clampedIndex, 0, updatedWork);
              newData.inProgress = newArray;
          } else {
              newData.inProgress = [...newData.inProgress, updatedWork];
          }
        } else if (newStatus === 'FINISHED') {
            if (insertIndex !== undefined && old.finished.length > 0) {
              const targetIndex = Math.max(
                0,
                Math.min(insertIndex, old.finished.length - 1)
              );
              const targetItem = old.finished[targetIndex];
              if (targetItem && typeof targetItem.order === 'number') {
                newOrderForOrders = targetItem.order;
                updatedWork = { ...updatedWork, order: newOrderForOrders };
              }
              const newArray = [...newData.finished];
              const clampedIndex = Math.max(
                0,
                Math.min(insertIndex, newArray.length)
              );
              newArray.splice(clampedIndex, 0, updatedWork);
              newData.finished = newArray;
          } else {
              newData.finished = [...newData.finished, updatedWork];
          }
        }

          return newData;
        };

        queryClient.setQueryData(
          activeCacheKey,
          updateActiveCacheForStatusChange
        );
        queryClient.setQueryData(
          activeBaseKey,
          updateActiveCacheForStatusChange
        );
      }

      try {
        // Status o'zgarsa - statusni yangilaymiz (FOREMAN: Жараёнда → Якунланди = PATCH PENDING)
        if (work.status !== newStatus) {
          const apiStatus =
            newStatus === 'FINISHED'
              ? isForeman
                ? 'PENDING'
                : 'COMPLETED'
              : 'IN_PROGRESS';
          await updateWorkStatus(work.id, apiStatus);
        }

        // Order o'zgarsa - orderni ham backendga yuboramiz
        if (
          (newStatus === 'IN_PROGRESS' || newStatus === 'FINISHED') &&
          typeof newOrderForOrders === 'number'
        ) {
          updateOrdersOrder(work.id, newOrderForOrders).catch((err) => {
            console.error('updateOrdersOrder error:', err);
            // Backenddagi tartibni qayta yuklab olish
            queryRefetch(false).catch(() => {});
          });
        }

        // Background'da yangi ma'lumotlarni yuklaymiz (loading ko'rsatmasdan)
        queryRefetch(false).catch((err) => {
          console.error('Background refetch error:', err);
        });

        if (work.status !== newStatus) {
          toast.success('Muvaffaqiyatli', 'Статус янгиланди');
        }
      } catch (err: any) {
        // Xatolik bo'lsa, eski cache'ga qaytaramiz
        if (oldActiveData) {
          queryClient.setQueryData(activeCacheKey, oldActiveData);
        }
        if (oldActiveBaseData) {
          queryClient.setQueryData(activeBaseKey, oldActiveBaseData);
        }
        if (!oldActiveData && !oldActiveBaseData) {
          // Agar eski cache yo'q bo'lsa, refetch qilamiz
          queryRefetch(false).catch(() => {});
        }

        console.error('Status change error:', err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          'Статусни ўзгартиришда хатолик';
        toast.error('Xatolik', errorMessage);
      }
    },
    [toast, queryClient, filters, queryRefetch, isWarehouseman, isForeman]
  );

  const handleReorder = useCallback(
    (status: BoardStatus, workId: number, insertIndex: number) => {
      if (status === 'CREATED') {
        const createdCacheKey = boardDataKeys.created(filters, isWarehouseman);
        const createdBaseKey = boardDataKeys.createdBase(isWarehouseman);
        // Avval base cache'dan o'qiymiz, agar yo'q bo'lsa filter cache'dan
        const currentCreated =
          queryClient.getQueryData<BoardWorkItem[]>(createdBaseKey) ||
          queryClient.getQueryData<BoardWorkItem[]>(createdCacheKey) ||
          [];

        const work = currentCreated.find((w) => w.id === workId);
        if (!work) return;

        const fromIndex = currentCreated.findIndex((w) => w.id === workId);
        if (fromIndex === -1) return;

        // Target indexni eski massiv bo'yicha hisoblaymiz
        const targetIndex =
          insertIndex <= fromIndex ? insertIndex : Math.max(insertIndex - 1, 0);
        const targetItem = currentCreated[targetIndex];
        const targetOrder = targetItem?.order ?? 0;

        // Optimistic update: Cache'ni yangilaymiz (base va filter)
        const updateCreatedCache = (old: BoardWorkItem[] = []) => {
          const item = old.find((w) => w.id === workId);
          if (!item) return old;

          const filtered = old.filter((w) => w.id !== workId);
          const newArray = [...filtered];
          const clampedIndex = Math.max(
            0,
            Math.min(insertIndex, newArray.length)
          );

          newArray.splice(clampedIndex, 0, {
            ...item,
            order: targetOrder,
          });

          return newArray;
        };

        queryClient.setQueryData(createdCacheKey, updateCreatedCache);
        queryClient.setQueryData(createdBaseKey, updateCreatedCache);

        // Backend order'ni yangilaymiz; xatolik bo'lsa qayta yuklaymiz
        updateCreatedOrder(workId, targetOrder).catch((err) => {
          console.error('updateCreatedOrder error:', err);
          // Cache'ni backend holatiga qaytarish uchun refetch
          queryRefetch(false).catch(() => {});
        });
      } else if (status === 'IN_PROGRESS' || status === 'FINISHED') {
        const activeCacheKey = boardDataKeys.active(filters, isWarehouseman, isForeman);
        const activeBaseKey = boardDataKeys.activeBase(isWarehouseman, isForeman);
        // Avval base cache'dan o'qiymiz, agar yo'q bo'lsa filter cache'dan
        const currentActive = queryClient.getQueryData<{
          inProgress: BoardWorkItem[];
          finished: BoardWorkItem[];
        }>(activeBaseKey) ||
          queryClient.getQueryData<{
            inProgress: BoardWorkItem[];
            finished: BoardWorkItem[];
          }>(activeCacheKey) || { inProgress: [], finished: [] };

        const currentArray =
          status === 'IN_PROGRESS'
            ? currentActive.inProgress
            : currentActive.finished;

        const work = currentArray.find((w) => w.id === workId);
        if (!work) return;

        // Optimistic update: Cache'ni yangilaymiz (base va filter)
        const updateActiveCache = (old: any) => {
          if (!old) return old;
          const filtered = currentArray.filter((w) => w.id !== workId);
          const newArray = [...filtered];
          newArray.splice(insertIndex, 0, work);

          return {
            ...old,
            [status === 'IN_PROGRESS' ? 'inProgress' : 'finished']: newArray,
          };
        };

        queryClient.setQueryData(activeCacheKey, updateActiveCache);
        queryClient.setQueryData(activeBaseKey, updateActiveCache);
      }
    },
    [queryClient, filters, queryRefetch, isWarehouseman, isForeman]
  );

  const handleDeleteCreatedWork = useCallback(async (id: number) => {
    const res = await deleteCreatedOrder(id);
    if (res.success) {
      toast.success('Муваффақиятли', 'Ўчирилди');
    } else {
      toast.error('Хатолик', res.message);
    }
  }, []);

  const handleDeleteWorkOrder = useCallback(async (id: number) => {
    const res = await deleteWorkOrder(id);
    if (res.success) {
      toast.success('Муваффақиятли', 'Ўчирилди');
    } else {
      toast.error('Хатолик', res.message);
    }
  }, []);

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
    inProgressLoading: activeQuery?.isLoading ?? false,
    finishedLoading: activeQuery?.isLoading ?? false,
    archived,
    archivedLoading: archivedQuery?.isLoading ?? false,
    refetch,
    handleMoveToProgress,
    handleStatusChange,
    handleReorder,
    handleDeleteCreatedWork,
    handleDeleteWorkOrder,
    categories,
  };
};
