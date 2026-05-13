import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { useMemo, useCallback } from "react";
import {
  getCreatedWorks,
  getArchivedWorks,
  getOrdersByStatus,
  getWorkOrderTags,
  type CreatedWorkStatus,
} from "../api/boardApi";
import type { BoardFilters, BoardWorkItem } from "../types";
import { getAllWorkCategories } from "@/components/common/work-categories";
import type { WorkCategoryItem } from "@/types/categories";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { boardFilterKeys } from "./useBoardFilters";

const BOARD_STALE_MS = 3 * 60 * 1000;
const BOARD_GC_MS = 15 * 60 * 1000;
const CATEGORIES_STALE_MS = 30 * 60 * 1000;
const CATEGORIES_GC_MS = 60 * 60 * 1000;
const MAX_INFINITE_PAGES = 50;

// Query keys (WAREHOUSEMAN / FOREMAN uchun alohida cache - status mapping boshqacha)
export const boardDataKeys = {
  all: ["boardData"] as const,
  createdBase: (isWarehouseman?: boolean) =>
    [
      ...boardDataKeys.all,
      "created",
      "base",
      ...(isWarehouseman ? ["warehouseman"] : []),
    ] as const,
  activeBase: (isWarehouseman?: boolean, isForeman?: boolean) =>
    [
      ...boardDataKeys.all,
      "active",
      "base",
      ...(isWarehouseman ? ["warehouseman"] : []),
      ...(isForeman ? ["foreman"] : []),
    ] as const,
  created: (filters: BoardFilters, isWarehouseman?: boolean) =>
    [
      ...boardDataKeys.all,
      "created",
      filters,
      ...(isWarehouseman ? ["warehouseman"] : []),
    ] as const,
  active: (
    filters: BoardFilters,
    isWarehouseman?: boolean,
    isForeman?: boolean,
  ) =>
    [
      ...boardDataKeys.all,
      "active",
      filters,
      ...(isWarehouseman ? ["warehouseman"] : []),
      ...(isForeman ? ["foreman"] : []),
    ] as const,
  archivedBase: () => [...boardDataKeys.all, "archived", "base"] as const,
  /** Server filtri — `apiParams` bilan (tartiblangan ID lar) barqaror cache kaliti */
  archivedFiltered: (params: unknown) =>
    [...boardDataKeys.all, "archived", "filtered", params] as const,
  categories: () => [...boardDataKeys.all, "categories"] as const,
};

// Frontend filter function - ma'lumotlarni frontend'da filter qilish
const filterItems = <T extends BoardWorkItem>(
  items: T[],
  filters: BoardFilters,
): T[] => {
  let filtered = [...items];

  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    filtered = filtered.filter(
      (item) =>
        item.workType?.toLowerCase().includes(searchLower) ||
        item.workCode?.toLowerCase().includes(searchLower) ||
        item.buildingName?.toLowerCase().includes(searchLower) ||
        item.categoryName?.toLowerCase().includes(searchLower),
    );
  }

  if (filters.buildingIds && filters.buildingIds.length > 0) {
    filtered = filtered.filter((item) =>
      filters.buildingIds!.includes(String(item.buildingId)),
    );
  }

  if (filters.startDate) {
    filtered = filtered.filter((item) => {
      const itemDate = item.start || item.createdAt;
      return itemDate && itemDate >= filters.startDate!;
    });
  }

  if (filters.endDate) {
    filtered = filtered.filter((item) => {
      const itemDate = item.end || item.createdAt;
      return itemDate && itemDate <= filters.endDate!;
    });
  }

  return filtered;
};

/** Bir xil filtr uchun barqaror React Query kaliti (massiv tartibi farqi alohida cache yaratmasin) */
const sortIds = (ids?: string[]) =>
  ids && ids.length > 0
    ? [...ids].sort((a, b) => String(a).localeCompare(String(b), "uz"))
    : undefined;

// Hook for board data with React Query
export const useBoardDataQuery = (
  filters: BoardFilters,
  showArchived = false,
  createdWorkStatus: CreatedWorkStatus | null = null,
) => {
  const { user } = useAuthStore();
  const isWarehouseman = user?.roles?.includes("WAREHOUSEMAN");
  const isForeman = user?.roles?.includes("FOREMAN");

  // Prepare API params (ID larni tartiblab — cache kaliti va API ikkalasi uchun barqaror)
  const apiParams = useMemo(() => {
    const buildingIds = sortIds(filters.buildingIds);
    const buildingSectionIds = sortIds(filters.buildingSectionIds);
    const workCategoryIds = sortIds(filters.workCategoryIds);
    const categoryIds = sortIds(filters.categoryIds);
    const bossIds = sortIds(filters.bossId);
    const mergedCategories = categoryIds || workCategoryIds;
    return {
      buildingIds,
      buildingSectionIds,
      workCategoryIds: mergedCategories,
      bossIds,
      search: filters.search?.trim() || undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
    };
  }, [filters]);

  const createdApiParams = useMemo(() => {
    if (isWarehouseman) {
      // WAREHOUSEMAN: "Яратилди" аслида `getOrdersByStatus` (IN_PROGRESS) — workStatus тегишли эмас.
      return apiParams;
    }
    return {
      ...apiParams,
      workCategoryIds: undefined,
      bossIds: undefined,
      workStatus: createdWorkStatus,
    };
  }, [apiParams, isWarehouseman, createdWorkStatus]);

  const PAGE_SIZE = 20;

  // CREATED ustuni: infinite scroll
  const createdInfiniteQuery = useInfiniteQuery({
    queryKey: [...boardDataKeys.createdBase(isWarehouseman), createdApiParams],
    queryFn: async ({ pageParam = 0 }) => {
      if (isWarehouseman) {
        const res = await getOrdersByStatus(
          { ...createdApiParams, page: pageParam, size: PAGE_SIZE },
          "IN_PROGRESS",
          "CREATED",
        );
        return { data: res.data, total: res.total };
      }
      const res = await getCreatedWorks({
        ...createdApiParams,
        page: pageParam,
        size: PAGE_SIZE,
      });
      return { data: res.data, total: res.total };
    },
    initialPageParam: 0,
    maxPages: MAX_INFINITE_PAGES,
    getNextPageParam: (lastPage, allPages) => {
      const n = lastPage.data.length;
      if (n === 0) return undefined;
      if (n < PAGE_SIZE) return undefined;
      const loaded = allPages.reduce((acc, p) => acc + p.data.length, 0);
      if (lastPage.total !== undefined && loaded >= lastPage.total) {
        return undefined;
      }
      return allPages.length;
    },
    staleTime: BOARD_STALE_MS,
    gcTime: BOARD_GC_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
    /**
     * `keepPreviousData` qo‘ymaymiz: filtr o‘zgarganda eski natija ko‘rinib qolardi
     * (noto‘g‘ri obyekt / qidiruv), `isLoading` ham ko‘pincha false bo‘lardi.
     */
  });

  /** Жараёнда — alohida so‘rov: tez yuklangan ustun darhol ko‘rinadi */
  const inProgressInfiniteQuery = useInfiniteQuery({
    queryKey: [
      ...boardDataKeys.activeBase(isWarehouseman, isForeman),
      "inProgress",
      apiParams,
    ],
    queryFn: async ({ pageParam = 0 }) => {
      if (isWarehouseman) {
        const r1 = await getOrdersByStatus(
          { ...apiParams, page: pageParam, size: PAGE_SIZE },
          "PENDING",
          "IN_PROGRESS",
        );
        return {
          inProgress: r1.data,
          inProgressTotal: r1.total,
        };
      }
      if (isForeman) {
        const r1 = await getOrdersByStatus(
          { ...apiParams, page: pageParam, size: PAGE_SIZE },
          "IN_PROGRESS",
          "IN_PROGRESS",
        );
        return {
          inProgress: r1.data,
          inProgressTotal: r1.total,
        };
      }
      const r1 = await getOrdersByStatus(
        { ...apiParams, page: pageParam, size: PAGE_SIZE },
        "IN_PROGRESS",
        "IN_PROGRESS",
      );
      return {
        inProgress: r1.data,
        inProgressTotal: r1.total,
      };
    },
    initialPageParam: 0,
    maxPages: MAX_INFINITE_PAGES,
    getNextPageParam: (lastPage, allPages) => {
      const n = lastPage.inProgress.length;
      if (n === 0) return undefined;
      if (n < PAGE_SIZE) return undefined;
      const loaded = allPages.reduce((s, p) => s + p.inProgress.length, 0);
      if (
        lastPage.inProgressTotal !== undefined &&
        loaded >= lastPage.inProgressTotal
      ) {
        return undefined;
      }
      return allPages.length;
    },
    staleTime: BOARD_STALE_MS,
    gcTime: BOARD_GC_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });

  /** Якунланди — alohida so‘rov */
  const finishedInfiniteQuery = useInfiniteQuery({
    queryKey: [
      ...boardDataKeys.activeBase(isWarehouseman, isForeman),
      "finished",
      apiParams,
    ],
    queryFn: async ({ pageParam = 0 }) => {
      if (isWarehouseman) {
        const r2 = await getOrdersByStatus(
          { ...apiParams, page: pageParam, size: PAGE_SIZE },
          "COMPLETED",
          "FINISHED",
        );
        return {
          finished: r2.data,
          finishedTotal: r2.total,
          completedCount: r2.data.length,
          completedTotal: r2.total,
        };
      }
      if (isForeman) {
        const [r2, r3] = await Promise.all([
          getOrdersByStatus(
            { ...apiParams, page: pageParam, size: PAGE_SIZE },
            "PENDING",
            "FINISHED",
          ),
          getOrdersByStatus(
            { ...apiParams, page: pageParam, size: PAGE_SIZE },
            "COMPLETED",
            "FINISHED",
          ),
        ]);
        return {
          finished: [...r2.data, ...r3.data],
          finishedTotal: (r2.total ?? 0) + (r3.total ?? 0),
          pendingCount: r2.data.length,
          pendingTotal: r2.total,
          completedCount: r3.data.length,
          completedTotal: r3.total,
        };
      }
      const [r2, r3] = await Promise.all([
        getOrdersByStatus(
          { ...apiParams, page: pageParam, size: PAGE_SIZE },
          "PENDING",
          "FINISHED",
        ),
        getOrdersByStatus(
          { ...apiParams, page: pageParam, size: PAGE_SIZE },
          "COMPLETED",
          "FINISHED",
        ),
      ]);
      return {
        finished: [...r2.data, ...r3.data],
        finishedTotal: (r2.total ?? 0) + (r3.total ?? 0),
        pendingCount: r2.data.length,
        pendingTotal: r2.total,
        completedCount: r3.data.length,
        completedTotal: r3.total,
      };
    },
    initialPageParam: 0,
    maxPages: MAX_INFINITE_PAGES,
    getNextPageParam: (lastPage, allPages) => {
      const n = lastPage.finished.length;
      if (n === 0) return undefined;
      const loaded = allPages.reduce((s, p) => s + p.finished.length, 0);
      if (
        lastPage.finishedTotal !== undefined &&
        loaded >= lastPage.finishedTotal
      ) {
        return undefined;
      }

      const loadedPending = allPages.reduce(
        (s, p) => s + (p.pendingCount ?? 0),
        0,
      );
      const loadedCompleted = allPages.reduce(
        (s, p) => s + (p.completedCount ?? 0),
        0,
      );
      const pendingTotal = lastPage.pendingTotal;
      const completedTotal = lastPage.completedTotal;

      const pendingHasMore =
        (lastPage.pendingCount ?? 0) >= PAGE_SIZE &&
        (pendingTotal === undefined || loadedPending < pendingTotal);
      const completedHasMore =
        (lastPage.completedCount ?? 0) >= PAGE_SIZE &&
        (completedTotal === undefined || loadedCompleted < completedTotal);

      if (!pendingHasMore && !completedHasMore) return undefined;
      return allPages.length;
    },
    staleTime: BOARD_STALE_MS,
    gcTime: BOARD_GC_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });

  // Archived base query
  const archivedBaseQuery = useQuery<BoardWorkItem[]>({
    queryKey: boardDataKeys.archivedBase(),
    queryFn: async () => {
      const data = await getArchivedWorks({
        page: 0,
        size: 1000,
      });
      return data;
    },
    enabled: showArchived,
    staleTime: BOARD_STALE_MS,
    gcTime: BOARD_GC_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });

  // Categories
  const categoriesQuery = useQuery<WorkCategoryItem[]>({
    queryKey: boardFilterKeys.categories(),
    queryFn: async () => {
      const res = await getAllWorkCategories();
      return res;
    },
    staleTime: CATEGORIES_STALE_MS,
    gcTime: CATEGORIES_GC_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });

  const hasFilters = useMemo(() => {
    return !!(
      apiParams.buildingIds ||
      apiParams.buildingSectionIds ||
      apiParams.workCategoryIds ||
      apiParams.bossIds ||
      apiParams.search ||
      apiParams.startDate ||
      apiParams.endDate
    );
  }, [apiParams]);

  const archivedQuery = useQuery<BoardWorkItem[]>({
    queryKey: boardDataKeys.archivedFiltered(apiParams),
    queryFn: async () => {
      const data = await getArchivedWorks({
        ...apiParams,
        page: 0,
        size: 100,
      });
      return data;
    },
    enabled: showArchived && hasFilters,
    staleTime: BOARD_STALE_MS,
    gcTime: BOARD_GC_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });

  // Infinite scroll: barcha yuklangan sahifalarni birlashtirish va takroriy IDlarni o'chirish
  const created = useMemo(() => {
    const all = createdInfiniteQuery.data?.pages.flatMap((p) => p.data) ?? [];
    const seen = new Set<string>();
    return all.filter((w) => {
      const idStr = String(w.id);
      if (!w.id || seen.has(idStr)) return false;
      seen.add(idStr);
      return true;
    });
  }, [createdInfiniteQuery.data]);

  const inProgress = useMemo(() => {
    const all = inProgressInfiniteQuery.data?.pages.flatMap((p) => p.inProgress) ?? [];
    const seen = new Set<string>();
    return all.filter((w) => {
      const idStr = String(w.id);
      if (!w.id || seen.has(idStr)) return false;
      seen.add(idStr);
      return true;
    });
  }, [inProgressInfiniteQuery.data]);

  const finished = useMemo(() => {
    const all = finishedInfiniteQuery.data?.pages.flatMap((p) => p.finished) ?? [];
    const seen = new Set<string>();
    return all.filter((w) => {
      const idStr = String(w.id);
      if (!w.id || seen.has(idStr)) return false;
      seen.add(idStr);
      return true;
    });
  }, [finishedInfiniteQuery.data]);

  const active = useMemo(
    () => ({ inProgress, finished }),
    [inProgress, finished],
  );

  const createdTotal = useMemo(
    () => createdInfiniteQuery.data?.pages[0]?.total ?? null,
    [createdInfiniteQuery.data],
  );
  const inProgressTotal = useMemo(
    () => inProgressInfiniteQuery.data?.pages[0]?.inProgressTotal ?? null,
    [inProgressInfiniteQuery.data],
  );
  const finishedTotal = useMemo(
    () => finishedInfiniteQuery.data?.pages[0]?.finishedTotal ?? null,
    [finishedInfiniteQuery.data],
  );

  const archived = useMemo(() => {
    if (showArchived) {
      if (hasFilters) {
        return archivedQuery.data ?? [];
      }
      if (archivedBaseQuery.data) {
        return filterItems(archivedBaseQuery.data, filters);
      }
    }
    return [];
  }, [
    showArchived,
    hasFilters,
    archivedQuery.data,
    archivedBaseQuery.data,
    filters,
  ]);

  /** Eski API: spinner — kategoriyalar alohida, sahifani bloklamaydi */
  const loading = useMemo(
    () =>
      createdInfiniteQuery.isLoading ||
      inProgressInfiniteQuery.isLoading ||
      finishedInfiniteQuery.isLoading,
    [
      createdInfiniteQuery.isLoading,
      inProgressInfiniteQuery.isLoading,
      finishedInfiniteQuery.isLoading,
    ],
  );

  /** Faqat uchala asosiy so‘rov ham muvaffaqiyatsiz — to‘liq xato */
  const error = useMemo(() => {
    if (
      createdInfiniteQuery.isError &&
      inProgressInfiniteQuery.isError &&
      finishedInfiniteQuery.isError
    ) {
      return "Маълумот юклашда хатолик";
    }
    return null;
  }, [
    createdInfiniteQuery.isError,
    inProgressInfiniteQuery.isError,
    finishedInfiniteQuery.isError,
  ]);

  const loadMoreActive = useCallback(async () => {
    await Promise.all([
      ...(inProgressInfiniteQuery.hasNextPage
        ? [inProgressInfiniteQuery.fetchNextPage()]
        : []),
      ...(finishedInfiniteQuery.hasNextPage
        ? [finishedInfiniteQuery.fetchNextPage()]
        : []),
    ]);
  }, [inProgressInfiniteQuery, finishedInfiniteQuery]);

  const refetch = useCallback(
    async (_showLoading = true) => {
      const results = await Promise.all([
        createdInfiniteQuery.refetch(),
        inProgressInfiniteQuery.refetch(),
        finishedInfiniteQuery.refetch(),
        ...(showArchived ? [archivedBaseQuery.refetch()] : []),
        ...(showArchived && hasFilters ? [archivedQuery.refetch()] : []),
      ]);
      return results;
    },
    [
      createdInfiniteQuery,
      inProgressInfiniteQuery,
      finishedInfiniteQuery,
      showArchived,
      hasFilters,
      archivedBaseQuery,
      archivedQuery,
    ],
  );

  const isFetching = useMemo(
    () =>
      createdInfiniteQuery.isFetching ||
      inProgressInfiniteQuery.isFetching ||
      finishedInfiniteQuery.isFetching ||
      categoriesQuery.isFetching ||
      (showArchived && archivedBaseQuery.isFetching) ||
      (showArchived && hasFilters && archivedQuery.isFetching),
    [
      createdInfiniteQuery.isFetching,
      inProgressInfiniteQuery.isFetching,
      finishedInfiniteQuery.isFetching,
      categoriesQuery.isFetching,
      showArchived,
      hasFilters,
      archivedBaseQuery.isFetching,
      archivedQuery.isFetching,
    ],
  );

  return {
    created,
    inProgress: active.inProgress,
    finished: active.finished,
    archived,
    categories: categoriesQuery.data || [],
    frontendFilteredCreated: created,
    frontendFilteredActive: active,
    createdTotal,
    inProgressTotal,
    finishedTotal,
    loading,
    isFetching,
    error: error ? String(error) : null,
    refetch,
    hasMoreCreated: createdInfiniteQuery.hasNextPage ?? false,
    loadMoreCreated: createdInfiniteQuery.fetchNextPage,
    loadingMoreCreated: createdInfiniteQuery.isFetchingNextPage,
    hasMoreActive:
      (inProgressInfiniteQuery.hasNextPage ?? false) ||
      (finishedInfiniteQuery.hasNextPage ?? false),
    loadMoreActive,
    loadingMoreActive:
      (inProgressInfiniteQuery.isFetchingNextPage ?? false) ||
      (finishedInfiniteQuery.isFetchingNextPage ?? false),
    createdQuery: createdInfiniteQuery,
    inProgressQuery: inProgressInfiniteQuery,
    finishedQuery: finishedInfiniteQuery,
    archivedQuery: showArchived
      ? hasFilters
        ? archivedQuery
        : archivedBaseQuery
      : null,
  };
};

/**
 * Ish buyurtmasi teglarini API dan oladi.
 * @param search — qidiruv qatori (backend ga uzatiladi)
 * @param options.enabled — `false` bo‘lsa so‘rov yuborilmaydi. Modallar yopiq bo‘lganda
 *   (masalan MoveToProgressModal `open === false`) keraksiz GET larni oldini olish uchun ishlatiladi.
 *   Berilmasa yoki `true` — standart React Query xatti-harakati (enabled).
 */
export const useWorkOrderTags = (
  search?: string,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ["workOrderTags", search],
    queryFn: () => getWorkOrderTags(search),
    enabled: options?.enabled !== false,
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};
