import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
  getResourceRequisitions,
  getResourceRequisitionItems,
} from '../api/resourceBoardApi';
import type { ResourceRequisitionWithUI } from '../types';

export const useResourceBoard = (
  page: number,
  pageSize: number,
  debouncedSearch: string,
  setRequisitions: Dispatch<SetStateAction<ResourceRequisitionWithUI[]>>,
  setTotalCount: (count: number) => void,
  setSummaryCounts?: (counts: { requests: number; assigned: number; done: number }) => void
) => {
  const fetchRequisitions = useCallback(async () => {
    try {
      const res = await getResourceRequisitions(page, pageSize, debouncedSearch);
      setRequisitions(res.data || []);
      setTotalCount(res.metadata?.total || 0);
      
      // Extract summary counts from metadata.other
      if (setSummaryCounts && res.metadata?.other) {
        const requests = res.metadata.other.find((item) => item.type === 'REQUESTS')?.count || 0;
        const assigned = res.metadata.other.find((item) => item.type === 'ASSIGNED')?.count || 0;
        const done = res.metadata.other.find((item) => item.type === 'DONE')?.count || 0;
        
        setSummaryCounts({ requests, assigned, done });
      }
    } catch (error) {
      console.error('Error loading resource requisitions:', error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, debouncedSearch, setSummaryCounts]);

  const loadItems = useCallback(
    async (id: number) => {
      try {
        const res = await getResourceRequisitionItems(id);
        const groups = res.data;

        setRequisitions((prev: ResourceRequisitionWithUI[]) =>
          prev.map((req: ResourceRequisitionWithUI) =>
            req.id === id ? { ...req, groups } : req
          )
        );
      } catch (error) {
        console.error('Error loading requisition items:', error);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    []
  );

  return {
    fetchRequisitions,
    loadItems,
  };
};
