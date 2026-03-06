import { useCallback, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
  getResourceRequisitions,
  getResourceRequisitionItems,
  getArchivedResourceRequisitions,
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
  }) => void,
  setArchivedRequisitions?: Dispatch<SetStateAction<ResourceRequisitionWithUI[]>>,
  setTotalArchivedCount?: (count: number) => void
) => {
  const [isLoadingRequisitions, setIsLoadingRequisitions] = useState(false);
  const [isLoadingArchived, setIsLoadingArchived] = useState(false);
  const [loadingItemsMap, setLoadingItemsMap] = useState<Map<number, boolean>>(
    new Map()
  );

  const fetchRequisitions = useCallback(async (silent = false) => {
    if (!silent) setIsLoadingRequisitions(true);
    try {
      const res = await getResourceRequisitions(
        page,
        pageSize,
        debouncedSearch
      );
      const fresh = res.data || [];

      // Yangi ma'lumotlarni oldingi UI holati (isExpanded, groups) bilan birlashtiramiz
      setRequisitions((prev) => {
        // Birinchi sahifa: mavjud ro'yxatni yangilab chiqamiz
        if (page === 0) {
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
        }

        // Keyingi sahifalar: faqat yangi (oldin bo'lmagan) elementlarni qo'shamiz
        const existingIds = new Set(prev.map((r) => r.id));
        const newItems: ResourceRequisitionWithUI[] = fresh
          .filter((item) => !existingIds.has(item.id))
          .map((item) => ({
            ...item,
            isExpanded: false,
            groups: undefined,
          }));

        return [...prev, ...newItems];
      });
      setTotalCount(res.metadata?.total || 0);

      // Extract summary counts from metadata.other
      if (setSummaryCounts) {
        if (res.metadata?.other) {
          const requests =
            res.metadata.other.find((item) => item.type === 'REQUESTS')
              ?.count || 0;
          const inProgress =
            res.metadata.other.find((item) => item.type === 'IN_PROGRESS')
              ?.count || 0;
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
    } finally {
      if (!silent) setIsLoadingRequisitions(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, debouncedSearch, setSummaryCounts]);

  const loadItems = useCallback(
    async (id: number, silent = false) => {
      if (!silent) setLoadingItemsMap((prev) => new Map(prev).set(id, true));

      try {
        const res = await getResourceRequisitionItems(id, debouncedSearch);
        const raw = res.data || ({} as any);

        const groups = {
          request: raw.request || { items: [], permissions: null },
          inProgress: raw.inProgress || { items: [], permissions: null },
          send: raw.send || { items: [], permissions: null },
          done: raw.done || { items: [], permissions: null },
        };

        // Asosiy ro'yxatdagi requisition uchun groups ni yangilaymiz
        setRequisitions((prev: ResourceRequisitionWithUI[]) =>
          prev.map((req: ResourceRequisitionWithUI) =>
            req.id === id ? { ...req, groups } : req
          )
        );

        // Agar arxiv ro'yxati ham bo'lsa, u yerda ham shu id bo'lsa groups qo'shamiz
        if (setArchivedRequisitions) {
          setArchivedRequisitions((prev: ResourceRequisitionWithUI[]) =>
            prev.map((req: ResourceRequisitionWithUI) =>
              req.id === id ? { ...req, groups } : req
            )
          );
        }
      } catch (error) {
        console.error('Error loading requisition items:', error);
      } finally {
        if (!silent) {
          setLoadingItemsMap((prev) => {
            const newMap = new Map(prev);
            newMap.delete(id);
            return newMap;
          });
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [debouncedSearch, setArchivedRequisitions]
  );

  const isLoadingItems = useCallback(
    (id: number) => loadingItemsMap.get(id) || false,
    [loadingItemsMap]
  );

  const fetchArchivedRequisitions = useCallback(
    async (silent = false) => {
      if (!setArchivedRequisitions || !setTotalArchivedCount) return;
      if (!silent) setIsLoadingArchived(true);
      try {
        const res = await getArchivedResourceRequisitions(
          0,
          100,
          debouncedSearch
        );
        const fresh = res.data || [];
        setArchivedRequisitions(
          fresh.map((item) => ({ ...item, isExpanded: false, groups: undefined }))
        );
        setTotalArchivedCount(res.metadata?.total ?? 0);
      } catch (error) {
        console.error('Error loading archived resource requisitions:', error);
      } finally {
        if (!silent) setIsLoadingArchived(false);
      }
    },
    [debouncedSearch, setArchivedRequisitions, setTotalArchivedCount]
  );

  return {
    fetchRequisitions,
    loadItems,
    isLoadingRequisitions,
    isLoadingItems,
    fetchArchivedRequisitions,
    isLoadingArchived,
  };
};
