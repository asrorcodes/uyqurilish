import { useQuery } from '@tanstack/react-query';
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

  // Asosiy ma'lumotlar (filter yo'q) - bir marta yuklanadi va uzoq vaqt cache'da saqlanadi
  // WAREHOUSEMAN: birinchi ustun (Жараёнда) = API IN_PROGRESS, ikkinchi (Кутилмоқда) = PENDING, uchinchi = COMPLETED
  const createdBaseQuery = useQuery<BoardWorkItem[]>({
    queryKey: boardDataKeys.createdBase(isWarehouseman),
    queryFn: async () => {
      if (isWarehouseman) {
        return getOrdersByStatus(
          { page: 0, size: 1000 },
          'IN_PROGRESS',
          'CREATED'
        );
      }
      return getCreatedWorks({});
    },
    staleTime: 2 * 60 * 1000, // 2 minut - asosiy ma'lumotlar kam o'zgaradi
    gcTime: 10 * 60 * 1000, // 10 minut cache
  });

  // FOREMAN: uchinchi ustun (Якунланди → "Кутилмоқда") = GET PENDING
  const activeBaseQuery = useQuery<{
    inProgress: BoardWorkItem[];
    finished: BoardWorkItem[];
  }>({
    queryKey: boardDataKeys.activeBase(isWarehouseman, isForeman),
    queryFn: async () => {
      if (isWarehouseman) {
        const [inProgress, finished] = await Promise.all([
          getOrdersByStatus(
            { page: 0, size: 1000 },
            'PENDING',
            'IN_PROGRESS'
          ),
          getOrdersByStatus(
            { page: 0, size: 1000 },
            'COMPLETED',
            'FINISHED'
          ),
        ]);
        return { inProgress, finished };
      }
      if (isForeman) {
        // Кутилмоқда ustuni = PENDING (COMPLETED emas)
        const [inProgress, finished] = await Promise.all([
          getOrdersByStatus(
            { page: 0, size: 1000 },
            'IN_PROGRESS',
            'IN_PROGRESS'
          ),
          getOrdersByStatus(
            { page: 0, size: 1000 },
            'PENDING',
            'FINISHED'
          ),
        ]);
        return { inProgress, finished };
      }
      return getActiveWorks({
        page: 0,
        size: 1000, // Barcha ma'lumotlarni olish
      });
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

  // Categories query - har doim bir xil tartibda chaqirilishi kerak
  const categoriesQuery = useQuery<WorkCategoryItem[]>({
    queryKey: boardDataKeys.categories(),
    queryFn: async () => {
      const res = await workCategoriesGet({});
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

  // hasBuildingFilter - faqat buildingIds yoki buildingSectionIds bo'lsa true
  // Agar building filter bo'lsa, barcha API'larga so'rov yuboriladi:
  // - CREATED: /works/boards/requires?status=CREATED
  // - IN_PROGRESS: /works/boards/orders?status=IN_PROGRESS
  // - COMPLETED: /works/boards/orders?status=COMPLETED
  const hasBuildingFilter = useMemo(() => {
    return !!(apiParams.buildingIds || apiParams.buildingSectionIds || apiParams.search);
  }, [apiParams]);

  // Filter bilan query'lar - har doim chaqiriladi, lekin enabled prop'i bilan boshqariladi
  // placeholderData: asosiy cache'dan ma'lumotni ko'rsatadi, background'da yangi so'rov yuboriladi
  // CREATED query - faqat buildingIds bo'lsa so'rov yuboriladi (WAREHOUSEMAN: orders IN_PROGRESS)
  const createdQuery = useQuery<BoardWorkItem[]>({
    queryKey: boardDataKeys.created(filters, isWarehouseman),
    queryFn: async () => {
      if (isWarehouseman) {
        return getOrdersByStatus(
          { ...apiParams, page: 0, size: 100 },
          'IN_PROGRESS',
          'CREATED'
        );
      }
      return getCreatedWorks(apiParams);
    },
    enabled: hasBuildingFilter, // Faqat buildingIds bo'lsa so'rov yuboriladi
    placeholderData: (previousData) => {
      // Optimistic rendering: Avval cache'dan ko'rsatamiz, keyin background'da yangilaymiz
      // Agar asosiy cache'da ma'lumot bo'lsa, faqat buildingIds filterini qo'llaymiz
      // Sana, category, boss filterlari CREATED ustuniga ta'sir qilmaydi
      if (createdBaseQuery.data) {
        if (filters.buildingIds && filters.buildingIds.length > 0) {
          return createdBaseQuery.data.filter((item) =>
            filters.buildingIds!.includes(String(item.buildingId))
          );
        }
        return createdBaseQuery.data;
      }
      // Agar oldingi filter natijasi bo'lsa, uni ko'rsatamiz (optimistic UI)
      return previousData;
    },
    staleTime: 30 * 1000, // 30 soniya - cache'dan tez ko'rsatish uchun
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false, // Mount bo'lganda avtomatik refetch qilmaslik
  });

  // ACTIVE query - barcha filterlar bo'lsa so'rov yuboriladi
  // enabled: hasFilters - bu quyidagilarni anglatadi:
  // 1. Agar faqat category, boss, sana, search bo'lsa (hasOtherFilters) → faqat orders API'ga so'rov
  // 2. Agar buildingIds bo'lsa (hasBuildingFilter) → orders API'ga ham so'rov
  // 3. Agar buildingIds + boshqa filterlar bo'lsa → orders API'ga ham so'rov
  const activeQuery = useQuery<{
    inProgress: BoardWorkItem[];
    finished: BoardWorkItem[];
  }>({
    queryKey: boardDataKeys.active(filters, isWarehouseman, isForeman),
    queryFn: async () => {
      if (isWarehouseman) {
        const [inProgress, finished] = await Promise.all([
          getOrdersByStatus(
            { ...apiParams, page: 0, size: 100 },
            'PENDING',
            'IN_PROGRESS'
          ),
          getOrdersByStatus(
            { ...apiParams, page: 0, size: 100 },
            'COMPLETED',
            'FINISHED'
          ),
        ]);
        return { inProgress, finished };
      }
      if (isForeman) {
        // Кутилмоқда ustuni = PENDING (COMPLETED emas)
        const [inProgress, finished] = await Promise.all([
          getOrdersByStatus(
            { ...apiParams, page: 0, size: 100 },
            'IN_PROGRESS',
            'IN_PROGRESS'
          ),
          getOrdersByStatus(
            { ...apiParams, page: 0, size: 100 },
            'PENDING',
            'FINISHED'
          ),
        ]);
        return { inProgress, finished };
      }
      return getActiveWorks({
        ...apiParams,
        page: 0,
        size: 100,
      });
    },
    enabled: hasFilters, // Barcha filterlar bo'lsa so'rov yuboriladi (building yoki boshqa filterlar)
    placeholderData: (previousData) => {
      // Optimistic rendering: Avval cache'dan ko'rsatamiz, keyin background'da yangilaymiz
      // Agar asosiy cache'da ma'lumot bo'lsa, frontend'da filter qilib ko'rsatamiz
      if (activeBaseQuery.data) {
        const filteredInProgress = filterItems(
          activeBaseQuery.data.inProgress,
          filters
        );
        const filteredFinished = filterItems(
          activeBaseQuery.data.finished,
          filters
        );
        return {
          inProgress: filteredInProgress,
          finished: filteredFinished,
        };
      }
      // Agar oldingi filter natijasi bo'lsa, uni ko'rsatamiz (optimistic UI)
      return previousData;
    },
    staleTime: 30 * 1000, // 30 soniya - cache'dan tez ko'rsatish uchun
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false, // Mount bo'lganda avtomatik refetch qilmaslik
  });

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

  // Ma'lumotlarni tanlash: filter bo'lsa filter natijasini, aks holda asosiy ma'lumotlarni
  // useMemo Hook'lar har doim bir xil tartibda chaqirilishi kerak
  // Optimistic rendering: placeholderData orqali cache'dan ko'rsatamiz, keyin background'da yangilaymiz
  const created = useMemo(() => {
    // Agar building filter bo'lsa, createdQuery'dan foydalanamiz (placeholderData bilan cache'dan ko'rsatadi)
    if (hasBuildingFilter) {
      // placeholderData orqali cache'dan ko'rsatiladi, keyin background'da yangilanadi
      return createdQuery.data ?? [];
    }
    // Agar building filter bo'lmasa, asosiy ma'lumotlarni qaytaramiz (sana, category, boss filterlari CREATED ustuniga ta'sir qilmaydi)
    if (createdBaseQuery.data) {
      // Faqat buildingIds filterini qo'llaymiz (agar mavjud bo'lsa)
      if (filters.buildingIds && filters.buildingIds.length > 0) {
        return createdBaseQuery.data.filter((item) =>
          filters.buildingIds!.includes(String(item.buildingId))
        );
      }
      return createdBaseQuery.data;
    }
    return [];
  }, [
    hasBuildingFilter,
    createdQuery.data,
    createdBaseQuery.data,
    filters.buildingIds,
  ]);

  const active = useMemo(() => {
    // Optimistic rendering: placeholderData orqali cache'dan ko'rsatamiz, keyin background'da yangilaymiz
    if (hasFilters) {
      // placeholderData orqali cache'dan ko'rsatiladi, keyin background'da yangilanadi
      return activeQuery.data ?? { inProgress: [], finished: [] };
    }
    // Filter yo'q bo'lsa, asosiy ma'lumotlardan frontend'da filter qilamiz
    if (activeBaseQuery.data) {
      const filteredInProgress = filterItems(
        activeBaseQuery.data.inProgress,
        filters
      );
      const filteredFinished = filterItems(
        activeBaseQuery.data.finished,
        filters
      );
      return {
        inProgress: filteredInProgress,
        finished: filteredFinished,
      };
    }
    return { inProgress: [], finished: [] };
  }, [hasFilters, activeQuery.data, activeBaseQuery.data, filters]);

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

  // Loading state - faqat asosiy (initial) yuklanish uchun; arxiv faqat o'z ustunida loader ko'rsatadi
  const loading = useMemo(() => {
    return (
      createdBaseQuery.isLoading ||
      activeBaseQuery.isLoading ||
      categoriesQuery.isLoading
    );
  }, [
    createdBaseQuery.isLoading,
    activeBaseQuery.isLoading,
    categoriesQuery.isLoading,
  ]);

  // Error state
  const error = useMemo(() => {
    return createdBaseQuery.error ||
      activeBaseQuery.error ||
      (hasBuildingFilter && createdQuery.error) ||
      (hasFilters && activeQuery.error) ||
      (showArchived && archivedBaseQuery.error) ||
      (showArchived && hasFilters && archivedQuery.error) ||
      categoriesQuery.error
      ? "Ma'lumot yuklashda xatolik"
      : null;
  }, [
    createdBaseQuery.error,
    activeBaseQuery.error,
    hasBuildingFilter,
    createdQuery.error,
    hasFilters,
    activeQuery.error,
    showArchived,
    archivedBaseQuery.error,
    archivedQuery.error,
    categoriesQuery.error,
  ]);

  // Refetch function - barcha query'larni refetch qilish
  const refetch = useCallback(
    async (_showLoading = true) => {
      const promises = [
        createdBaseQuery.refetch(),
        activeBaseQuery.refetch(),
        categoriesQuery.refetch(),
      ];

      // Building filter bo'lsa, createdQuery ni ham refetch qilamiz
      if (hasBuildingFilter) {
        promises.push(createdQuery.refetch());
      }

      // Barcha filterlar bo'lsa, activeQuery ni ham refetch qilamiz
      if (hasFilters) {
        promises.push(activeQuery.refetch());
      }

      // Archived query'larini ham refetch qilamiz (agar showArchived true bo'lsa)
      if (showArchived) {
        promises.push(archivedBaseQuery.refetch());
        if (hasFilters) {
          promises.push(archivedQuery.refetch());
        }
      }

      const results = await Promise.all(promises);
      return results;
    },
    [
      createdBaseQuery,
      activeBaseQuery,
      createdQuery,
      activeQuery,
      categoriesQuery,
      hasBuildingFilter,
      hasFilters,
      showArchived,
      archivedBaseQuery,
      archivedQuery,
    ]
  );

  // isFetching - background'da API so'rovi ketayotganini ko'rsatish uchun
  const isFetching = useMemo(() => {
    return (
      createdBaseQuery.isFetching ||
      activeBaseQuery.isFetching ||
      (hasBuildingFilter && createdQuery.isFetching) ||
      (hasFilters && activeQuery.isFetching) ||
      (showArchived && archivedBaseQuery.isFetching) ||
      (showArchived && hasFilters && archivedQuery.isFetching)
    );
  }, [
    createdBaseQuery.isFetching,
    activeBaseQuery.isFetching,
    hasBuildingFilter,
    createdQuery.isFetching,
    hasFilters,
    activeQuery.isFetching,
    showArchived,
    archivedBaseQuery.isFetching,
    archivedQuery.isFetching,
  ]);

  return {
    // Backend filtered data (asosiy ma'lumot yoki filter natijasi)
    created,
    inProgress: active.inProgress,
    finished: active.finished,
    archived,
    categories: categoriesQuery.data || [],
    // Frontend filtered data (optimistic UI) - hozircha ishlatilmaydi
    frontendFilteredCreated: created,
    frontendFilteredActive: active,
    // States
    loading,
    isFetching, // Background fetch indicator
    error: error ? String(error) : null,
    refetch,
    // Individual query states
    createdQuery: hasBuildingFilter ? createdQuery : createdBaseQuery,
    activeQuery: hasFilters ? activeQuery : activeBaseQuery,
    archivedQuery: showArchived ? (hasFilters ? archivedQuery : archivedBaseQuery) : null,
  };
};
