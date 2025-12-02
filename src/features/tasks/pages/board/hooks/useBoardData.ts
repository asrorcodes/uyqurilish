import { useState, useEffect, useCallback } from 'react';
import { getCreatedWorks, getActiveWorks, moveToProgress, updateWorkStatus } from '../api/boardApi';
import type { BoardWorkItem, BoardFilters, BoardStatus, MoveToProgressRequest } from '../types';
import { useAppToast } from '@/components/common/Toast';

export const useBoardData = (filters: BoardFilters) => {
  const [created, setCreated] = useState<BoardWorkItem[]>([]);
  const [inProgress, setInProgress] = useState<BoardWorkItem[]>([]);
  const [finished, setFinished] = useState<BoardWorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const toast = useAppToast();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Fetch CREATED items
        const createdData = await getCreatedWorks({
          buildingId: filters.buildingId || undefined,
          buildingSectionId: filters.buildingSectionId || undefined,
          workCategoryId: filters.workCategoryId || undefined,
          search: filters.search || undefined,
        });

        // Fetch IN_PROGRESS and FINISHED items
        const activeData = await getActiveWorks({
          buildingId: filters.buildingId || undefined,
          workCategoryId: filters.workCategoryId || undefined,
          search: filters.search || undefined,
        });

        setCreated(createdData);
        setInProgress(activeData.inProgress);
        setFinished(activeData.finished);
      } catch (err: any) {
        console.error('Board data fetch error:', err);
        const errorMessage =
          err?.response?.data?.message || err.message || 'Ma\'lumot yuklashda xatolik';
        setError(errorMessage);
        toast.error('Xatolik', errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filters.buildingId,
    filters.buildingSectionId,
    filters.workCategoryId,
    filters.search,
    filters.startDate,
    filters.endDate,
  ]);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch CREATED items
      const createdData = await getCreatedWorks({
        buildingId: filters.buildingId || undefined,
        buildingSectionId: filters.buildingSectionId || undefined,
        workCategoryId: filters.workCategoryId || undefined,
        search: filters.search || undefined,
      });

      // Fetch IN_PROGRESS and FINISHED items
      const activeData = await getActiveWorks({
        buildingId: filters.buildingId || undefined,
        workCategoryId: filters.workCategoryId || undefined,
        search: filters.search || undefined,
      });

      setCreated(createdData);
      setInProgress(activeData.inProgress);
      setFinished(activeData.finished);
    } catch (err: any) {
      console.error('Board data fetch error:', err);
      const errorMessage =
        err?.response?.data?.message || err.message || 'Ma\'lumot yuklashda xatolik';
      setError(errorMessage);
      toast.error('Xatolik', errorMessage);
    } finally {
      setLoading(false);
    }
  }, [
    filters.buildingId,
    filters.buildingSectionId,
    filters.workCategoryId,
    filters.search,
    toast,
  ]);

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
    async (work: BoardWorkItem, newStatus: BoardStatus) => {
      try {
        const updatedWork = await updateWorkStatus(
          work.id,
          newStatus === 'FINISHED' ? 'COMPLETED' : 'IN_PROGRESS'
        );

        // Remove from old status
        if (work.status === 'IN_PROGRESS') {
          setInProgress((prev) => prev.filter((w) => w.id !== work.id));
        } else if (work.status === 'FINISHED') {
          setFinished((prev) => prev.filter((w) => w.id !== work.id));
        }

        // Add to new status
        if (newStatus === 'IN_PROGRESS') {
          setInProgress((prev) => [...prev, updatedWork]);
        } else if (newStatus === 'FINISHED') {
          setFinished((prev) => [...prev, updatedWork]);
        }

        toast.success('Muvaffaqiyatli', 'Статус янгиланди');
      } catch (err: any) {
        console.error('Status change error:', err);
        const errorMessage =
          err?.response?.data?.message || err.message || 'Статусни ўзгартиришда хатолик';
        toast.error('Xatolik', errorMessage);
      }
    },
    [toast]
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
  };
};

