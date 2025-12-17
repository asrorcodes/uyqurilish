import { useState, useEffect, useCallback, useRef } from 'react';
import {
  getCreatedWorks,
  getActiveWorks,
  moveToProgress,
  updateWorkStatus,
  updateCreatedOrder,
  updateOrdersOrder,
} from '../api/boardApi';
import type {
  BoardWorkItem,
  BoardFilters,
  BoardStatus,
  MoveToProgressRequest,
} from '../types';
import { useAppToast } from '@/components/common/Toast';
import { workCategoriesGet } from '@/features/tasks/pages/work-categories/api/workCategoryApi';
import type { WorkCategoryItem } from '../../work-categories/types/workCategory';

export const useBoardData = (filters: BoardFilters) => {
  const [created, setCreated] = useState<BoardWorkItem[]>([]);
  const [inProgress, setInProgress] = useState<BoardWorkItem[]>([]);
  const [finished, setFinished] = useState<BoardWorkItem[]>([]);
  const [categories, setCategories] = useState<WorkCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const toast = useAppToast();
  const isInitialMount = useRef(true);

  useEffect(() => {
    const fetchData = async () => {
      if (isInitialMount.current) {
        setLoading(true);
        isInitialMount.current = false;
      }
      setError(null);

      try {
        // Multi-select filterlar: backend бир неча buildingId, sectionId, categoryId, bossId ни қабул қилади
        const buildingIds =
          filters.buildingIds && filters.buildingIds.length > 0
            ? filters.buildingIds
            : undefined;
        const buildingSectionIds =
          filters.buildingSectionIds && filters.buildingSectionIds.length > 0
            ? filters.buildingSectionIds
            : undefined;
        const workCategoryIds =
          filters.workCategoryIds && filters.workCategoryIds.length > 0
            ? filters.workCategoryIds
            : undefined;
        const categoryIds =
          filters.categoryIds && filters.categoryIds.length > 0
            ? filters.categoryIds
            : undefined;
        const bossIds =
          filters.bossId && filters.bossId.length > 0
            ? filters.bossId
            : undefined;

        // Fetch CREATED items (requires API)
        const createdData = await getCreatedWorks({
          buildingIds,
          buildingSectionIds,
          workCategoryIds: categoryIds,
          bossIds,
          search: filters.search || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
        });

        // Fetch IN_PROGRESS and FINISHED items (orders API)
        const activeData = await getActiveWorks({
          buildingIds,
          buildingSectionIds,
          workCategoryIds,
          bossIds,
          search: filters.search || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          page: 0,
          size: 20,
        });

        const categories = await workCategoriesGet({});

        setCreated(createdData);
        setInProgress(activeData.inProgress);
        setFinished(activeData.finished);
        setCategories(categories.data);
      } catch (err: any) {
        console.error('Board data fetch error:', err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          "Ma'lumot yuklashda xatolik";
        setError(errorMessage);
        toast.error('Xatolik', errorMessage);
      } finally {
        setLoading(false);
      }
    };

    const timeoutId = setTimeout(() => {
      fetchData();
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [
    filters.buildingIds,
    filters.buildingSectionIds,
    filters.workCategoryIds,
    filters.categoryIds,
    filters.bossId,
    filters.search,
    filters.startDate,
    filters.endDate,
  ]);

  const refetch = useCallback(
    async (showLoading = true) => {
      if (showLoading) {
        setLoading(true);
      }
      setError(null);

      try {
        const buildingIds =
          filters.buildingIds && filters.buildingIds.length > 0
            ? filters.buildingIds
            : undefined;
        const buildingSectionIds =
          filters.buildingSectionIds && filters.buildingSectionIds.length > 0
            ? filters.buildingSectionIds
            : undefined;
        const workCategoryIds =
          filters.workCategoryIds && filters.workCategoryIds.length > 0
            ? filters.workCategoryIds
            : undefined;
        const bossIds =
          filters.bossId && filters.bossId.length > 0
            ? filters.bossId
            : undefined;

        // Fetch CREATED items
        const createdData = await getCreatedWorks({
          buildingIds,
          buildingSectionIds,
          workCategoryIds,
          bossIds,
          search: filters.search || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
        });

        // Fetch IN_PROGRESS and FINISHED items
        const activeData = await getActiveWorks({
          buildingIds,
          buildingSectionIds,
          workCategoryIds,
          bossIds,
          search: filters.search || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          page: 0,
          size: 20,
        });

        const categories = await workCategoriesGet({});

        setCreated(createdData);
        setInProgress(activeData.inProgress);
        setFinished(activeData.finished);
        setCategories(categories.data);
      } catch (err: any) {
        console.error('Board data fetch error:', err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          "Ma'lumot yuklashda xatolik";
        setError(errorMessage);
        if (showLoading) {
          toast.error('Xatolik', errorMessage);
        }
      } finally {
        if (showLoading) {
          setLoading(false);
        }
      }
    },
    [
      filters.buildingIds,
      filters.buildingSectionIds,
      filters.workCategoryIds,
      filters.bossId,
      filters.search,
      filters.startDate,
      filters.endDate,
      toast,
    ]
  );

  const handleMoveToProgress = useCallback(
    async (data: MoveToProgressRequest) => {
      try {
        const newWork = await moveToProgress(data);
        // Remove from created and add to inProgress
        setCreated((prev) => prev.filter((w) => w.id !== data.requiredWorkId));
        setInProgress((prev) => [...prev, newWork]);
        toast.success('Muvaffaqiyatli', 'Иш жараёнга олиб келди');
        return newWork;
      } catch (err: any) {
        console.error('Move to progress error:', err);
        const errorMessage =
          err?.response?.data?.message || err.message || 'Олиб келишда хатолик';
        toast.error('Xatolik', errorMessage);
        throw err;
      }
    },
    [toast]
  );

  const handleStatusChange = useCallback(
    async (
      work: BoardWorkItem,
      newStatus: BoardStatus,
      insertIndex?: number
    ) => {
      // Optimistic update - avval UI'ni yangilaymiz
      const oldInProgress = [...inProgress];
      const oldFinished = [...finished];

      // Remove from old status
      if (work.status === 'IN_PROGRESS') {
        setInProgress((prev) => prev.filter((w) => w.id !== work.id));
      } else if (work.status === 'FINISHED') {
        setFinished((prev) => prev.filter((w) => w.id !== work.id));
      }

      // Add to new status with updated status
      let updatedWork: BoardWorkItem = { ...work, status: newStatus };

      // Agar IN_PROGRESS yoki FINISHED ichida reorder bo'layotgan bo'lsa,
      // backend order qiymatini ham yangilaymiz.
      let newOrderForOrders: number | undefined;

      // If same status (reordering within column), use insertIndex
      if (work.status === newStatus && insertIndex !== undefined) {
        if (newStatus === 'IN_PROGRESS') {
          // Eski massiv bo'yicha target index va orderni hisoblaymiz
          const fromIndex = inProgress.findIndex((w) => w.id === work.id);
          if (fromIndex !== -1) {
            const targetIndex =
              insertIndex <= fromIndex
                ? insertIndex
                : Math.max(insertIndex - 1, 0);
            const targetItem = inProgress[targetIndex];
            if (targetItem && typeof targetItem.order === 'number') {
              newOrderForOrders = targetItem.order;
              updatedWork = { ...updatedWork, order: newOrderForOrders };
            }
          }

          setInProgress((prev) => {
            const filtered = prev.filter((w) => w.id !== work.id);
            const newArray = [...filtered];
            const clampedIndex = Math.max(
              0,
              Math.min(insertIndex, newArray.length)
            );
            newArray.splice(clampedIndex, 0, updatedWork);
            return newArray;
          });
        } else if (newStatus === 'FINISHED') {
          const fromIndex = finished.findIndex((w) => w.id === work.id);
          if (fromIndex !== -1) {
            const targetIndex =
              insertIndex <= fromIndex
                ? insertIndex
                : Math.max(insertIndex - 1, 0);
            const targetItem = finished[targetIndex];
            if (targetItem && typeof targetItem.order === 'number') {
              newOrderForOrders = targetItem.order;
              updatedWork = { ...updatedWork, order: newOrderForOrders };
            }
          }

          setFinished((prev) => {
            const filtered = prev.filter((w) => w.id !== work.id);
            const newArray = [...filtered];
            const clampedIndex = Math.max(
              0,
              Math.min(insertIndex, newArray.length)
            );
            newArray.splice(clampedIndex, 0, updatedWork);
            return newArray;
          });
        }
      } else {
        // Different status - add to end or at specific index
        if (newStatus === 'IN_PROGRESS') {
          if (insertIndex !== undefined) {
            // Yangi IN_PROGRESS kolonkasida target orderni topamiz
            if (inProgress.length > 0) {
              const targetIndex = Math.max(
                0,
                Math.min(insertIndex, inProgress.length - 1)
              );
              const targetItem = inProgress[targetIndex];
              if (targetItem && typeof targetItem.order === 'number') {
                newOrderForOrders = targetItem.order;
                updatedWork = { ...updatedWork, order: newOrderForOrders };
              }
            }

            setInProgress((prev) => {
              const newArray = [...prev];
              const clampedIndex = Math.max(
                0,
                Math.min(insertIndex, newArray.length)
              );
              newArray.splice(clampedIndex, 0, updatedWork);
              return newArray;
            });
          } else {
            setInProgress((prev) => [...prev, updatedWork]);
          }
        } else if (newStatus === 'FINISHED') {
          if (insertIndex !== undefined) {
            if (finished.length > 0) {
              const targetIndex = Math.max(
                0,
                Math.min(insertIndex, finished.length - 1)
              );
              const targetItem = finished[targetIndex];
              if (targetItem && typeof targetItem.order === 'number') {
                newOrderForOrders = targetItem.order;
                updatedWork = { ...updatedWork, order: newOrderForOrders };
              }
            }

            setFinished((prev) => {
              const newArray = [...prev];
              const clampedIndex = Math.max(
                0,
                Math.min(insertIndex, newArray.length)
              );
              newArray.splice(clampedIndex, 0, updatedWork);
              return newArray;
            });
          } else {
            setFinished((prev) => [...prev, updatedWork]);
          }
        }
      }

      try {
        // Status o'zgarsa - statusni yangilaymiz
        if (work.status !== newStatus) {
          await updateWorkStatus(
            work.id,
            newStatus === 'FINISHED' ? 'COMPLETED' : 'IN_PROGRESS'
          );
        }

        // Order o'zgarsa - orderni ham backendga yuboramiz
        if (
          (newStatus === 'IN_PROGRESS' || newStatus === 'FINISHED') &&
          typeof newOrderForOrders === 'number'
        ) {
          updateOrdersOrder(work.id, newOrderForOrders).catch((err) => {
            console.error('updateOrdersOrder error:', err);
            // Backenddagi tartibni qayta yuklab olish
            refetch(false);
          });
        }

        // Background'da yangi ma'lumotlarni yuklaymiz (loading ko'rsatmasdan)
        refetch(false).catch((err) => {
          console.error('Background refetch error:', err);
        });

        if (work.status !== newStatus) {
          toast.success('Muvaffaqiyatli', 'Статус янгиланди');
        }
      } catch (err: any) {
        // Xatolik bo'lsa, eski holatga qaytaramiz
        setInProgress(oldInProgress);
        setFinished(oldFinished);

        console.error('Status change error:', err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          'Статусни ўзгартиришда хатолик';
        toast.error('Xatolik', errorMessage);
      }
    },
    [toast, refetch, inProgress, finished]
  );

  const handleReorder = useCallback(
    (status: BoardStatus, workId: number, insertIndex: number) => {
      if (status === 'CREATED') {
        const prev = created;
        const work = prev.find((w) => w.id === workId);
        if (!work) return;

        const fromIndex = prev.findIndex((w) => w.id === workId);
        if (fromIndex === -1) return;

        // Target indexni eski massiv bo'yicha hisoblaymiz
        const targetIndex =
          insertIndex <= fromIndex ? insertIndex : Math.max(insertIndex - 1, 0);
        const targetItem = prev[targetIndex];
        const targetOrder = targetItem?.order ?? 0;

        // Optimistic UI: lokal massivni qayta tartiblaymiz
        setCreated((prevArr) => {
          const current = prevArr;
          const item = current.find((w) => w.id === workId);
          if (!item) return current;

          const filtered = current.filter((w) => w.id !== workId);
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
        });

        // Backend order'ni yangilaymiz; xatolik bo'lsa qayta yuklaymiz
        updateCreatedOrder(workId, targetOrder).catch((err) => {
          console.error('updateCreatedOrder error:', err);
          // UI ni backend holatiga qaytarish uchun refetch (loading ko'rsatmasdan)
          refetch(false);
        });
      } else if (status === 'IN_PROGRESS') {
        setInProgress((prev) => {
          const work = prev.find((w) => w.id === workId);
          if (!work) return prev;
          const filtered = prev.filter((w) => w.id !== workId);
          const newArray = [...filtered];
          newArray.splice(insertIndex, 0, work);
          return newArray;
        });
      } else if (status === 'FINISHED') {
        setFinished((prev) => {
          const work = prev.find((w) => w.id === workId);
          if (!work) return prev;
          const filtered = prev.filter((w) => w.id !== workId);
          const newArray = [...filtered];
          newArray.splice(insertIndex, 0, work);
          return newArray;
        });
      }
    },
    [created, refetch]
  );

  return {
    created,
    inProgress,
    finished,
    loading,
    error,
    refetch,
    handleMoveToProgress,
    handleStatusChange,
    handleReorder,
    categories,
  };
};
