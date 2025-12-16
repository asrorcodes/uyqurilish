import { useState, useEffect, useCallback } from 'react';
import {
  getCreatedWorks,
  getActiveWorks,
  moveToProgress,
  updateWorkStatus,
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

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Backend бирта ID кутади, MultiSelect эса массив беради.
        // Шунинг учун биринчи танланган ID ни юборяпмиз.
        const buildingId =
          filters.buildingIds && filters.buildingIds.length > 0
            ? filters.buildingIds[0]
            : undefined;
        const buildingSectionId =
          filters.buildingSectionIds && filters.buildingSectionIds.length > 0
            ? filters.buildingSectionIds[0]
            : undefined;
        const workCategoryId =
          filters.workCategoryIds && filters.workCategoryIds.length > 0
            ? filters.workCategoryIds[0]
            : undefined;
        const bossId =
          filters.bossId && filters.bossId.length > 0
            ? filters.bossId[0]
            : undefined;

        // Fetch CREATED items (requires API)
        const createdData = await getCreatedWorks({
          buildingId,
          buildingSectionId,
          workCategoryId,
          bossId,
          search: filters.search || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
        });

        // Fetch IN_PROGRESS and FINISHED items (orders API)
        const activeData = await getActiveWorks({
          buildingId,
          buildingSectionId,
          workCategoryId,
          bossId,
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

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filters.buildingIds,
    filters.buildingSectionIds,
    filters.workCategoryIds,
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
        const buildingId =
          filters.buildingIds && filters.buildingIds.length > 0
            ? filters.buildingIds[0]
            : undefined;
        const buildingSectionId =
          filters.buildingSectionIds && filters.buildingSectionIds.length > 0
            ? filters.buildingSectionIds[0]
            : undefined;
        const workCategoryId =
          filters.workCategoryIds && filters.workCategoryIds.length > 0
            ? filters.workCategoryIds[0]
            : undefined;
        const bossId =
          filters.bossId && filters.bossId.length > 0
            ? filters.bossId[0]
            : undefined;

        // Fetch CREATED items
        const createdData = await getCreatedWorks({
          buildingId,
          buildingSectionId,
          workCategoryId,
          bossId,
          search: filters.search || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
        });

        // Fetch IN_PROGRESS and FINISHED items
        const activeData = await getActiveWorks({
          buildingId,
          buildingSectionId,
          workCategoryId,
          bossId,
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
      const updatedWork = { ...work, status: newStatus };

      // If same status (reordering within column), use insertIndex
      if (work.status === newStatus && insertIndex !== undefined) {
        if (newStatus === 'IN_PROGRESS') {
          setInProgress((prev) => {
            const filtered = prev.filter((w) => w.id !== work.id);
            const newArray = [...filtered];
            newArray.splice(insertIndex, 0, updatedWork);
            return newArray;
          });
        } else if (newStatus === 'FINISHED') {
          setFinished((prev) => {
            const filtered = prev.filter((w) => w.id !== work.id);
            const newArray = [...filtered];
            newArray.splice(insertIndex, 0, updatedWork);
            return newArray;
          });
        }
      } else {
        // Different status - add to end or at specific index
        if (newStatus === 'IN_PROGRESS') {
          if (insertIndex !== undefined) {
            setInProgress((prev) => {
              const newArray = [...prev];
              newArray.splice(insertIndex, 0, updatedWork);
              return newArray;
            });
          } else {
            setInProgress((prev) => [...prev, updatedWork]);
          }
        } else if (newStatus === 'FINISHED') {
          if (insertIndex !== undefined) {
            setFinished((prev) => {
              const newArray = [...prev];
              newArray.splice(insertIndex, 0, updatedWork);
              return newArray;
            });
          } else {
            setFinished((prev) => [...prev, updatedWork]);
          }
        }
      }

      try {
        // API chaqiramiz (faqat status o'zgarganda)
        if (work.status !== newStatus) {
          await updateWorkStatus(
            work.id,
            newStatus === 'FINISHED' ? 'COMPLETED' : 'IN_PROGRESS'
          );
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
        setCreated((prev) => {
          const work = prev.find((w) => w.id === workId);
          if (!work) return prev;
          const filtered = prev.filter((w) => w.id !== workId);
          const newArray = [...filtered];
          newArray.splice(insertIndex, 0, work);
          return newArray;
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
    []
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
