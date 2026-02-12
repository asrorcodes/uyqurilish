import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { useMemo, useCallback } from 'react';
import {
  getCreatedWorks,
  getActiveWorks,
  getArchivedWorks,
  getOrdersByStatus,
} from '../api/boardApi';
import type { BoardFilters, BoardWorkItem } from '../types';
import { workCategoriesGet } from '@/features/tasks/pages/work-categories/api/workCategoryApi';
import type { WorkCategoryItem } from '../../work-categories/types/workCategory';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { boardFilterKeys } from './useBoardFilters';

// Query keys (WAREHOUSEMAN / FOREMAN uchun alohida cache - status mapping boshqacha)
export const boardDataKeys = {
  all: ['boardData'] as const,
  createdBase: (isWarehouseman?: boolean) =>
    [...boardDataKeys.all, 'created', 'base', ...(isWarehouseman ? ['warehouseman'] : [])] as const,
  activeBase: (isWarehouseman?: boolean, isForeman?: boolean) =>
    [...boardDataKeys.all, 'active', 'base', ...(isWarehouseman ? ['warehouseman'] : []), ...(isForeman ? ['foreman'] : [])] as const,
  created: (filters: BoardFilters, isWarehouseman?: boolean) =>
    [...boardDataKeys.all, 'created', filters, ...(isWarehouseman ? ['warehouseman'] : [])] as const,
  active: (filters: BoardFilters, isWarehouseman?: boolean, isForeman?: boolean) =>
    [...boardDataKeys.all, 'active', filters, ...(isWarehouseman ? ['warehouseman'] : []), ...(isForeman ? ['foreman'] : [])] as const,
  archivedBase: () => [...boardDataKeys.all, 'archived', 'base'] as const,
  archived: (filters: BoardFilters) =>
    [...boardDataKeys.all, 'archived', filters] as const,
  categories: () => [...boardDataKeys.all, 'categories'] as const,
};

// Frontend filter function - ma'lumotlarni frontend'da filter qilish
const filterItems = <T extends BoardWorkItem>(
  items: T[],
  filters: BoardFilters
): T[] => {
  let filtered = [...items];

  // Search filter
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    filtered = filtered.filter(
      (item) =>
        item.workType?.toLowerCase().includes(searchLower) ||
        item.workCode?.toLowerCase().includes(searchLower) ||
        item.buildingName?.toLowerCase().includes(searchLower) ||
        item.categoryName?.toLowerCase().includes(searchLower)
    );
  }

  // Building IDs filter
  if (filters.buildingIds && filters.buildingIds.length > 0) {
    filtered = filtered.filter((item) =>
      filters.buildingIds!.includes(String(item.buildingId))
    );
  }

  // Category IDs filter
  if (filters.workCategoryIds && filters.workCategoryIds.length > 0) {
    // Note: categoryName bilan solishtirish kerak, lekin bizda categoryId yo'q
    // Shu sababli bu filterni backend'ga yuboramiz
  }

  // Boss ID filter
  if (filters.bossId && filters.bossId.length > 0) {
    // Note: bossId bilan solishtirish kerak
  }

  // Date range filter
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

// Hook for board data with React Query
export const useBoardDataQuery = (filters: BoardFilters, showArchived = false) => {
  const { user } = useAuthStore();
  const isWarehouseman = user?.roles?.includes('WAREHOUSEMAN');
  const isForeman = user?.roles?.includes('FOREMAN');

  // Prepare API params
  const apiParams = useMemo(() => {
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
      filters.bossId && filters.bossId.length > 0 ? filters.bossId : undefined;

    return {
      buildingIds,
      buildingSectionIds,
      workCategoryIds: categoryIds || workCategoryIds,
      bossIds,
      search: filters.search || undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
    };
  }, [filters]);

  const PAGE_SIZE = 20;

  // CREATED ustuni: infinite scroll, har sahifada 20 ta
  // WAREHOUSEMAN: getOrdersByStatus IN_PROGRESS; boshqalar: getCreatedWorks
  const createdInfiniteQuery = useInfiniteQuery({
    queryKey: [...boardDataKeys.createdBase(isWarehouseman), apiParams],
    queryFn: async ({ pageParam = 0 }) => {
      if (isWarehouseman) {
        const res = await getOrdersByStatus(
          { ...apiParams, page: pageParam, size: PAGE_SIZE },
          'IN_PROGRESS',
          'CREATED'
        );
        return { data: res.data, total: res.total };
      }
      const res = await getCreatedWorks({
        ...apiParams,
        page: pageParam,
        size: PAGE_SIZE,
      });
      return { data: res.data, total: res.total };
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((acc, p) => acc + p.data.length, 0);
      if (lastPage.total !== undefined && loaded < lastPage.total) {
        return allPages.length;
      }
      if (lastPage.data.length === PAGE_SIZE) return allPages.length;
      return undefined;
    },
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // IN_PROGRESS va FINISHED ustunlari: infinite scroll
  const activeInfiniteQuery = useInfiniteQuery({
    queryKey: [...boardDataKeys.activeBase(isWarehouseman, isForeman), apiParams],
    queryFn: async ({ pageParam = 0 }) => {
      if (isWarehouseman) {
        const [r1, r2] = await Promise.all([
          getOrdersByStatus(
            { ...apiParams, page: pageParam, size: PAGE_SIZE },
            'PENDING',
            'IN_PROGRESS'
          ),
          getOrdersByStatus(
            { ...apiParams, page: pageParam, size: PAGE_SIZE },
            'COMPLETED',
            'FINISHED'
          ),
        ]);
        return {
          inProgress: r1.data,
          finished: r2.data,
          inProgressTotal: r1.total,
          finishedTotal: r2.total,
        };
      }
      if (isForeman) {
        const [r1, r2] = await Promise.all([
          getOrdersByStatus(
            { ...apiParams, page: pageParam, size: PAGE_SIZE },
            'IN_PROGRESS',
            'IN_PROGRESS'
          ),
          getOrdersByStatus(
            { ...apiParams, page: pageParam, size: PAGE_SIZE },
            'PENDING',
            'FINISHED'
          ),
        ]);
        return {
          inProgress: r1.data,
          finished: r2.data,
          inProgressTotal: r1.total,
          finishedTotal: r2.total,
        };
      }
      return getActiveWorks({
        ...apiParams,
        page: pageParam,
        size: PAGE_SIZE,
      });
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const loadedInProgress = allPages.reduce(
        (s, p) => s + p.inProgress.length,
        0
      );
      const loadedFinished = allPages.reduce(
        (s, p) => s + p.finished.length,
        0
      );
      const hasMoreInProgress =
        lastPage.inProgressTotal !== undefined
          ? loadedInProgress < lastPage.inProgressTotal
          : lastPage.inProgress.length === PAGE_SIZE;
      const hasMoreFinished =
        lastPage.finishedTotal !== undefined
          ? loadedFinished < lastPage.finishedTotal
          : lastPage.finished.length === PAGE_SIZE;
      if (hasMoreInProgress || hasMoreFinished) return allPages.length;
      return undefined;
    },
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // Archived base query - faqat showArchived true bo'lsa yuklanadi
  const archivedBaseQuery = useQuery<BoardWorkItem[]>({
    queryKey: boardDataKeys.archivedBase(),
    queryFn: async () => {
      const data = await getArchivedWorks({
        page: 0,
        size: 1000, // Barcha ma'lumotlarni olish
      });
      return data;
    },
    enabled: showArchived, // Faqat showArchived true bo'lsa yuklanadi
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // Categories – BoardFilters bilan bir xil cache (bitta so'rov)
  const categoriesQuery = useQuery<WorkCategoryItem[]>({
    queryKey: boardFilterKeys.categories(),
    queryFn: async () => {
      const res = await workCategoriesGet({ page: 0, size: 1000 });
      return res.data;
    },
    staleTime: 10 * 60 * 1000, // 10 minut - categories kam o'zgaradi
  });

  // Filter bilan ma'lumotlar - filter o'zgarganda background'da yangilanadi
  // hasFilters ni categoriesQuery dan keyin hisoblaymiz (Hook tartibini saqlash uchun)
  // hasFilters - barcha filterlar (building, category, boss, sana, search) mavjudligini tekshiradi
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

  // Archived query - faqat showArchived true bo'lsa va filterlar bo'lsa yuklanadi
  const archivedQuery = useQuery<BoardWorkItem[]>({
    queryKey: boardDataKeys.archived(filters),
    queryFn: async () => {
      const data = await getArchivedWorks({
        ...apiParams,
        page: 0,
        size: 100,
      });
      return data;
    },
    enabled: showArchived && hasFilters, // Faqat showArchived true bo'lsa va filterlar bo'lsa
    placeholderData: (previousData) => {
      // Optimistic rendering: Avval cache'dan ko'rsatamiz, keyin background'da yangilaymiz
      // Agar asosiy cache'da ma'lumot bo'lsa, frontend'da filter qilib ko'rsatamiz
      if (archivedBaseQuery.data) {
        return filterItems(archivedBaseQuery.data, filters);
      }
      // Agar oldingi filter natijasi bo'lsa, uni ko'rsatamiz (optimistic UI)
      return previousData;
    },
    staleTime: 30 * 1000, // 30 soniya - cache'dan tez ko'rsatish uchun
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false, // Mount bo'lganda avtomatik refetch qilmaslik
  });

  // Infinite scroll: barcha yuklangan sahifalarni birlashtirish
  const created = useMemo(
    () =>
      createdInfiniteQuery.data?.pages.flatMap((p) => p.data) ?? [],
    [createdInfiniteQuery.data]
  );

  const active = useMemo(() => {
    const pages = activeInfiniteQuery.data?.pages ?? [];
    return {
      inProgress: pages.flatMap((p) => p.inProgress),
      finished: pages.flatMap((p) => p.finished),
    };
  }, [activeInfiniteQuery.data]);

  // API metadata.total – jami kartochkalar soni (ustun sarlavhasida ko'rsatish uchun)
  const createdTotal = useMemo(
    () => createdInfiniteQuery.data?.pages[0]?.total ?? null,
    [createdInfiniteQuery.data]
  );
  const inProgressTotal = useMemo(
    () => activeInfiniteQuery.data?.pages[0]?.inProgressTotal ?? null,
    [activeInfiniteQuery.data]
  );
  const finishedTotal = useMemo(
    () => activeInfiniteQuery.data?.pages[0]?.finishedTotal ?? null,
    [activeInfiniteQuery.data]
  );

  // Archived data
  const archived = useMemo(() => {
    if (showArchived) {
      // Optimistic rendering: placeholderData orqali cache'dan ko'rsatamiz, keyin background'da yangilaymiz
      if (hasFilters) {
        // placeholderData orqali cache'dan ko'rsatiladi, keyin background'da yangilanadi
        return archivedQuery.data ?? [];
      }
      // Filter yo'q bo'lsa, asosiy ma'lumotlardan frontend'da filter qilamiz
      if (archivedBaseQuery.data) {
        return filterItems(archivedBaseQuery.data, filters);
      }
    }
    return [];
  }, [showArchived, hasFilters, archivedQuery.data, archivedBaseQuery.data, filters]);

  // Loading state - faqat asosiy (initial) yuklanish uchun
  const loading = useMemo(
    () =>
      createdInfiniteQuery.isLoading ||
      activeInfiniteQuery.isLoading ||
      categoriesQuery.isLoading,
    [
      createdInfiniteQuery.isLoading,
      activeInfiniteQuery.isLoading,
      categoriesQuery.isLoading,
    ]
  );

  // Error state
  const error = useMemo(() => {
    return createdInfiniteQuery.error ||
      activeInfiniteQuery.error ||
      (showArchived && archivedBaseQuery.error) ||
      (showArchived && hasFilters && archivedQuery.error) ||
      categoriesQuery.error
      ? "Ma'lumot yuklashda xatolik"
      : null;
  }, [
    createdInfiniteQuery.error,
    activeInfiniteQuery.error,
    showArchived,
    archivedBaseQuery.error,
    archivedQuery.error,
    hasFilters,
    categoriesQuery.error,
  ]);

  // Refetch - barcha infinite query'larni boshidan yuklash
  const refetch = useCallback(
    async (_showLoading = true) => {
      const results = await Promise.all([
        createdInfiniteQuery.refetch(),
        activeInfiniteQuery.refetch(),
        categoriesQuery.refetch(),
        ...(showArchived ? [archivedBaseQuery.refetch()] : []),
        ...(showArchived && hasFilters ? [archivedQuery.refetch()] : []),
      ]);
      return results;
    },
    [
      createdInfiniteQuery,
      activeInfiniteQuery,
      categoriesQuery,
      showArchived,
      hasFilters,
      archivedBaseQuery,
      archivedQuery,
    ]
  );

  // isFetching - background'da API so'rovi ketayotganini ko'rsatish uchun
  const isFetching = useMemo(
    () =>
      createdInfiniteQuery.isFetching ||
      activeInfiniteQuery.isFetching ||
      (showArchived && archivedBaseQuery.isFetching) ||
      (showArchived && hasFilters && archivedQuery.isFetching),
    [
      createdInfiniteQuery.isFetching,
      activeInfiniteQuery.isFetching,
      showArchived,
      hasFilters,
      archivedBaseQuery.isFetching,
      archivedQuery.isFetching,
    ]
  );

  return {
    created,
    inProgress: active.inProgress,
    finished: active.finished,
    archived,
    categories: categoriesQuery.data || [],
    frontendFilteredCreated: created,
    frontendFilteredActive: active,
    // API metadata.total – ustun sarlavhasida jami soni
    createdTotal,
    inProgressTotal,
    finishedTotal,
    loading,
    isFetching,
    error: error ? String(error) : null,
    refetch,
    // Infinite scroll: ustunlar uchun keyingi sahifani yuklash
    hasMoreCreated: createdInfiniteQuery.hasNextPage ?? false,
    loadMoreCreated: createdInfiniteQuery.fetchNextPage,
    loadingMoreCreated: createdInfiniteQuery.isFetchingNextPage,
    hasMoreActive: activeInfiniteQuery.hasNextPage ?? false,
    loadMoreActive: activeInfiniteQuery.fetchNextPage,
    loadingMoreActive: activeInfiniteQuery.isFetchingNextPage,
    // useBoardData uchun (createdLoading, inProgressLoading va boshqalar)
    createdQuery: createdInfiniteQuery,
    activeQuery: activeInfiniteQuery,
    archivedQuery: showArchived ? (hasFilters ? archivedQuery : archivedBaseQuery) : null,
  };
};
