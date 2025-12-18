import { useQuery } from '@tanstack/react-query';
import { useMemo, useCallback } from 'react';
import {
  getCreatedWorks,
  getActiveWorks,
} from '../api/boardApi';
import type { BoardFilters, BoardWorkItem } from '../types';
import { workCategoriesGet } from '@/features/tasks/pages/work-categories/api/workCategoryApi';
import type { WorkCategoryItem } from '../../work-categories/types/workCategory';

// Query keys
export const boardDataKeys = {
  all: ['boardData'] as const,
  // Asosiy ma'lumotlar (filter yo'q) - bir marta yuklanadi va cache'lanadi
  createdBase: () => [...boardDataKeys.all, 'created', 'base'] as const,
  activeBase: () => [...boardDataKeys.all, 'active', 'base'] as const,
  // Filter bilan ma'lumotlar - filter o'zgarganda yangilanadi
  created: (filters: BoardFilters) => [...boardDataKeys.all, 'created', filters] as const,
  active: (filters: BoardFilters) => [...boardDataKeys.all, 'active', filters] as const,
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
export const useBoardDataQuery = (filters: BoardFilters) => {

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
  const createdBaseQuery = useQuery<BoardWorkItem[]>({
    queryKey: boardDataKeys.createdBase(),
    queryFn: async () => {
      const data = await getCreatedWorks({});
      return data;
    },
    staleTime: 2 * 60 * 1000, // 2 minut - asosiy ma'lumotlar kam o'zgaradi
    gcTime: 10 * 60 * 1000, // 10 minut cache
  });

  const activeBaseQuery = useQuery<{
    inProgress: BoardWorkItem[];
    finished: BoardWorkItem[];
  }>({
    queryKey: boardDataKeys.activeBase(),
    queryFn: async () => {
      const data = await getActiveWorks({
        page: 0,
        size: 1000, // Barcha ma'lumotlarni olish
      });
      return data;
    },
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

  // Filter bilan query'lar - har doim chaqiriladi, lekin enabled prop'i bilan boshqariladi
  // placeholderData: asosiy cache'dan ma'lumotni ko'rsatadi, background'da yangi so'rov yuboriladi
  const createdQuery = useQuery<BoardWorkItem[]>({
    queryKey: boardDataKeys.created(filters),
    queryFn: async () => {
      const data = await getCreatedWorks(apiParams);
      return data;
    },
    enabled: hasFilters, // Faqat filter bo'lsa so'rov yuboriladi
    placeholderData: (previousData) => {
      // Agar asosiy cache'da ma'lumot bo'lsa, frontend'da filter qilib ko'rsatamiz
      // Bu avval cache'dan ko'rsatadi, keyin background'da yangi so'rov yuboriladi
      if (createdBaseQuery.data) {
        return filterItems(createdBaseQuery.data, filters);
      }
      return previousData;
    },
    staleTime: 2 * 60 * 1000, // 2 minut - cache'dan tez ko'rsatish uchun
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    // refetchOnMount: false - bu filter o'zgarganda ham ishlaydi, lekin biz xohlaymizki background'da refetch bo'lsin
  });

  const activeQuery = useQuery<{
    inProgress: BoardWorkItem[];
    finished: BoardWorkItem[];
  }>({
    queryKey: boardDataKeys.active(filters),
    queryFn: async () => {
      const data = await getActiveWorks({
        ...apiParams,
        page: 0,
        size: 100,
      });
      return data;
    },
    enabled: hasFilters,
    placeholderData: (previousData) => {
      // Agar asosiy cache'da ma'lumot bo'lsa, frontend'da filter qilib ko'rsatamiz
      if (activeBaseQuery.data) {
        const filteredInProgress = filterItems(activeBaseQuery.data.inProgress, filters);
        const filteredFinished = filterItems(activeBaseQuery.data.finished, filters);
        return {
          inProgress: filteredInProgress,
          finished: filteredFinished,
        };
      }
      return previousData;
    },
    staleTime: 2 * 60 * 1000, // 2 minut - cache'dan tez ko'rsatish uchun
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  // Ma'lumotlarni tanlash: filter bo'lsa filter natijasini, aks holda asosiy ma'lumotlarni
  // useMemo Hook'lar har doim bir xil tartibda chaqirilishi kerak
  const created = useMemo(() => {
    if (hasFilters && createdQuery.data) {
      return createdQuery.data;
    }
    // Filter yo'q bo'lsa, asosiy ma'lumotlardan frontend'da filter qilamiz
    if (createdBaseQuery.data) {
      return filterItems(createdBaseQuery.data, filters);
    }
    return [];
  }, [hasFilters, createdQuery.data, createdBaseQuery.data, filters]);

  const active = useMemo(() => {
    if (hasFilters && activeQuery.data) {
      return activeQuery.data;
    }
    // Filter yo'q bo'lsa, asosiy ma'lumotlardan frontend'da filter qilamiz
    if (activeBaseQuery.data) {
      const filteredInProgress = filterItems(activeBaseQuery.data.inProgress, filters);
      const filteredFinished = filterItems(activeBaseQuery.data.finished, filters);
      return {
        inProgress: filteredInProgress,
        finished: filteredFinished,
      };
    }
    return { inProgress: [], finished: [] };
  }, [hasFilters, activeQuery.data, activeBaseQuery.data, filters]);

  // Loading state - asosiy yoki filter query loading bo'lsa
  const loading = useMemo(() => {
    return (
      createdBaseQuery.isLoading ||
      activeBaseQuery.isLoading ||
      (hasFilters && (createdQuery.isLoading || activeQuery.isLoading)) ||
      categoriesQuery.isLoading
    );
  }, [
    createdBaseQuery.isLoading,
    activeBaseQuery.isLoading,
    hasFilters,
    createdQuery.isLoading,
    activeQuery.isLoading,
    categoriesQuery.isLoading,
  ]);

  // Error state
  const error = useMemo(() => {
    return (
      createdBaseQuery.error ||
      activeBaseQuery.error ||
      (hasFilters && (createdQuery.error || activeQuery.error)) ||
      categoriesQuery.error
    )
      ? 'Ma\'lumot yuklashda xatolik'
      : null;
  }, [
    createdBaseQuery.error,
    activeBaseQuery.error,
    hasFilters,
    createdQuery.error,
    activeQuery.error,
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
      
      if (hasFilters) {
        promises.push(createdQuery.refetch());
        promises.push(activeQuery.refetch());
      }
      
      const results = await Promise.all(promises);
      return results;
    },
    [createdBaseQuery, activeBaseQuery, createdQuery, activeQuery, categoriesQuery, hasFilters]
  );

  return {
    // Backend filtered data (asosiy ma'lumot yoki filter natijasi)
    created,
    inProgress: active.inProgress,
    finished: active.finished,
    categories: categoriesQuery.data || [],
    // Frontend filtered data (optimistic UI) - hozircha ishlatilmaydi
    frontendFilteredCreated: created,
    frontendFilteredActive: active,
    // States
    loading,
    error: error ? String(error) : null,
    refetch,
    // Individual query states
    createdQuery: hasFilters ? createdQuery : createdBaseQuery,
    activeQuery: hasFilters ? activeQuery : activeBaseQuery,
  };
};

