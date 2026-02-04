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
  setSummaryCounts?: (counts: {
    requests: number;
    inProgress: number;
    send: number;
    done: number;
  }) => void
) => {
  const fetchRequisitions = useCallback(async () => {
    try {
      const res = await getResourceRequisitions(page, pageSize, debouncedSearch);
      const fresh = res.data || [];

      // Yangi ma'lumotlarni oldingi UI holati (isExpanded, groups) bilan birlashtiramiz
      setRequisitions((prev) => {
        const prevMap = new Map<number, ResourceRequisitionWithUI>(
          prev.map((r) => [r.id, r])
        );

        return fresh.map((item) => {
          const before = prevMap.get(item.id);
          if (before) {
            return {
              ...item,
              isExpanded: before.isExpanded,
              groups: before.groups,
            };
          }
          return item;
        });
      });
      setTotalCount(res.metadata?.total || 0);
      
      // Extract summary counts from metadata.other
      if (setSummaryCounts) {
        if (res.metadata?.other) {
          const requests =
            res.metadata.other.find((item) => item.type === 'REQUESTS')?.count || 0;
          const inProgress =
            res.metadata.other.find((item) => item.type === 'IN_PROGRESS')?.count || 0;
          const send =
            res.metadata.other.find((item) => item.type === 'SEND')?.count || 0;
          const done =
            res.metadata.other.find((item) => item.type === 'DONE')?.count || 0;

          setSummaryCounts({ requests, inProgress, send, done });
        } else {
          // Agar metadata.other bo'lmasa, default qiymatlar bilan set qilamiz
          setSummaryCounts({ requests: 0, inProgress: 0, send: 0, done: 0 });
        }
      }
    } catch (error) {
      console.error('Error loading resource requisitions:', error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, debouncedSearch, setSummaryCounts]);

  const loadItems = useCallback(
    async (id: number) => {
      try {
        const res = await getResourceRequisitionItems(id, debouncedSearch);
        const raw = res.data || ({} as any);

        const groups = {
          request: raw.request || { items: [], permissions: null },
          inProgress: raw.inProgress || { items: [], permissions: null },
          send: raw.send || { items: [], permissions: null },
          done: raw.done || { items: [], permissions: null },
        };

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
    [debouncedSearch]
  );

  return {
    fetchRequisitions,
    loadItems,
  };
};
