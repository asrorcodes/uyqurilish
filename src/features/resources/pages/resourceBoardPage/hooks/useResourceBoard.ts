import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getResourceRequisitions,
  getResourceRequisitionItems,
  getArchivedResourceRequisitions,
} from '../api/resourceBoardApi';
import type { ResourceRequisitionWithUI } from '../types';
import {
  RESOURCE_BOARD_ARCHIVED_KEY,
  RESOURCE_BOARD_ARCHIVED_PAGE,
  RESOURCE_BOARD_ARCHIVED_SIZE,
  RESOURCE_BOARD_CACHE_GC_TIME,
  RESOURCE_BOARD_CACHE_STALE_TIME,
  RESOURCE_BOARD_ITEMS_KEY,
  RESOURCE_BOARD_KEY,
  RESOURCE_BOARD_REQUISITIONS_KEY,
} from './constants';

export const useResourceBoard = (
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
  const queryClient = useQueryClient();
  const [loadingItemsMap, setLoadingItemsMap] = useState<Map<number, boolean>>(
    new Map()
  );

  const requisitionsQueryKey = useMemo(
    () => [
      RESOURCE_BOARD_KEY,
      RESOURCE_BOARD_REQUISITIONS_KEY,
      pageSize,
      debouncedSearch,
    ],
    [pageSize, debouncedSearch],
  );

  const archivedQueryKey = useMemo(
    () => [RESOURCE_BOARD_KEY, RESOURCE_BOARD_ARCHIVED_KEY, debouncedSearch],
    [debouncedSearch],
  );

  const requisitionsQuery = useInfiniteQuery({
    queryKey: requisitionsQueryKey,
    queryFn: ({ pageParam }) =>
      getResourceRequisitions(pageParam, pageSize, debouncedSearch),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage.metadata?.total ?? 0;
      const loaded = allPages.reduce((sum, p) => sum + (p.data?.length ?? 0), 0);
      return loaded < total ? allPages.length : undefined;
    },
    staleTime: RESOURCE_BOARD_CACHE_STALE_TIME,
    gcTime: RESOURCE_BOARD_CACHE_GC_TIME,
  });

  const archivedQuery = useQuery({
    queryKey: archivedQueryKey,
    queryFn: () =>
      getArchivedResourceRequisitions(
        RESOURCE_BOARD_ARCHIVED_PAGE,
        RESOURCE_BOARD_ARCHIVED_SIZE,
        debouncedSearch,
      ),
    enabled: false,
    staleTime: RESOURCE_BOARD_CACHE_STALE_TIME,
    gcTime: RESOURCE_BOARD_CACHE_GC_TIME,
  });

  useEffect(() => {
    const pages = requisitionsQuery.data?.pages;
    if (!pages?.length) return;
    const merged = pages.flatMap((p) => p.data || []);

    // Yangi ma'lumotlarni oldingi UI holati (isExpanded, groups) bilan birlashtiramiz
    setRequisitions((prev) => {
      const prevMap = new Map<number, ResourceRequisitionWithUI>(
        prev.map((r) => [r.id, r])
      );

      return merged.map((item) => {
        const before = prevMap.get(item.id);
        if (before) {
          return {
            ...item,
            isExpanded: before.isExpanded,
            groups: before.groups,
          };
        }
        return {
          ...item,
          isExpanded: false,
          groups: undefined,
        };
      });
    });
    const firstPage = pages[0];
    setTotalCount(firstPage?.metadata?.total || 0);

    // Extract summary counts from metadata.other
    if (setSummaryCounts) {
      if (firstPage?.metadata?.other) {
        const requests =
          firstPage.metadata.other.find((item) => item.type === 'REQUESTS')
            ?.count || 0;
        const inProgress =
          firstPage.metadata.other.find((item) => item.type === 'IN_PROGRESS')
            ?.count || 0;
        const send =
          firstPage.metadata.other.find((item) => item.type === 'SEND')?.count || 0;
        const done =
          firstPage.metadata.other.find((item) => item.type === 'DONE')?.count || 0;

        setSummaryCounts({ requests, inProgress, send, done });
      } else {
        // Agar metadata.other bo'lmasa, default qiymatlar bilan set qilamiz
        setSummaryCounts({ requests: 0, inProgress: 0, send: 0, done: 0 });
      }
    }
  }, [requisitionsQuery.data, setRequisitions, setSummaryCounts, setTotalCount]);

  useEffect(() => {
    if (!setArchivedRequisitions || !setTotalArchivedCount) return;
    const res = archivedQuery.data;
    if (!res) return;

    const fresh = res.data || [];
    setArchivedRequisitions(
      fresh.map((item) => ({ ...item, isExpanded: false, groups: undefined }))
    );
    setTotalArchivedCount(res.metadata?.total ?? 0);
  }, [archivedQuery.data, setArchivedRequisitions, setTotalArchivedCount]);

  const refreshRequisitions = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: [RESOURCE_BOARD_KEY, RESOURCE_BOARD_REQUISITIONS_KEY],
    });
  }, [queryClient]);

  const loadMoreRequisitions = useCallback(async () => {
    if (!requisitionsQuery.hasNextPage || requisitionsQuery.isFetchingNextPage) {
      return;
    }
    await requisitionsQuery.fetchNextPage();
  }, [requisitionsQuery]);

  const loadItems = useCallback(
    async (id: number, silent = false) => {
      if (!silent) setLoadingItemsMap((prev) => new Map(prev).set(id, true));

      try {
        const queryKey = [
          RESOURCE_BOARD_KEY,
          RESOURCE_BOARD_ITEMS_KEY,
          id,
          debouncedSearch,
        ] as const;

        if (silent) {
          await queryClient.invalidateQueries({ queryKey, exact: true });
        }

        const res = await queryClient.fetchQuery({
          queryKey,
          queryFn: () => getResourceRequisitionItems(id, debouncedSearch),
          staleTime: RESOURCE_BOARD_CACHE_STALE_TIME,
          gcTime: RESOURCE_BOARD_CACHE_GC_TIME,
        });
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
    [debouncedSearch, queryClient, setArchivedRequisitions]
  );

  const isLoadingItems = useCallback(
    (id: number) => loadingItemsMap.get(id) || false,
    [loadingItemsMap]
  );

  const archivedRefetchRef = useRef(archivedQuery.refetch);
  archivedRefetchRef.current = archivedQuery.refetch;

  const fetchArchivedRequisitions = useCallback(async () => {
      if (!setArchivedRequisitions || !setTotalArchivedCount) return;
      const res = await archivedRefetchRef.current();
      if (res.error) {
        console.error('Error loading archived resource requisitions:', res.error);
      }
    }, [setArchivedRequisitions, setTotalArchivedCount]);

  return {
    refreshRequisitions,
    loadMoreRequisitions,
    hasMoreRequisitions: Boolean(requisitionsQuery.hasNextPage),
    loadItems,
    isLoadingRequisitions:
      requisitionsQuery.isLoading ||
      (requisitionsQuery.isFetching && !requisitionsQuery.isFetchingNextPage),
    isLoadingMoreRequisitions: requisitionsQuery.isFetchingNextPage,
    isLoadingItems,
    fetchArchivedRequisitions,
    isLoadingArchived: archivedQuery.isLoading || archivedQuery.isFetching,
  };
};
