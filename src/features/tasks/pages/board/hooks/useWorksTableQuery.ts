import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import {
  getWorksTable,
  type WorksTableItem,
  type WorksTableParams,
} from '../api/boardApi';

// Query keys
export const worksTableKeys = {
  all: ['worksTable'] as const,
  // Base query key (without search)
  base: (size: number) => [...worksTableKeys.all, 'base', size] as const,
  // Query with search
  search: (params: WorksTableParams) =>
    [...worksTableKeys.all, 'search', params] as const,
  // Infinite query key
  infinite: (params: Omit<WorksTableParams, 'page'>) =>
    [...worksTableKeys.all, 'infinite', params] as const,
};

// Hook for works table data with React Query
export const useWorksTableQuery = (
  params: WorksTableParams,
  options?: {
    enabled?: boolean;
  }
) => {
  const { page = 0, size = 20, search } = params;
  const enabled = options?.enabled !== false;

  // Base query (without search) - cached for reuse
  const baseQuery = useQuery<{
    data: WorksTableItem[];
    metadata: { total: number };
  }>({
    queryKey: worksTableKeys.base(size),
    queryFn: async () => {
      const response = await getWorksTable({ page: 0, size });
      return {
        data: response.data || [],
        metadata: response.metadata || { total: 0 },
      };
    },
    enabled: enabled && !search, // Only fetch base when no search
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes cache
    refetchOnWindowFocus: false,
    refetchOnMount: false, // Don't refetch on mount if cached
  });

  // Search query - only when search is provided
  const searchQuery = useQuery<{
    data: WorksTableItem[];
    metadata: { total: number };
  }>({
    queryKey: worksTableKeys.search(params),
    queryFn: async () => {
      const response = await getWorksTable({ page, size, search });
      return {
        data: response.data || [],
        metadata: response.metadata || { total: 0 },
      };
    },
    enabled: enabled && !!search && search.trim().length > 0,
    staleTime: 30 * 1000, // 30 seconds for search results
    gcTime: 5 * 60 * 1000, // 5 minutes cache
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    placeholderData: (previousData) => {
      // If we have base data and search is being typed, show filtered base data optimistically
      if (baseQuery.data && search && search.trim().length > 0) {
        const searchLower = search.toLowerCase();
        const filtered = baseQuery.data.data.filter((item) =>
          item.workType?.toLowerCase().includes(searchLower)
        );
        return {
          data: filtered,
          metadata: { total: filtered.length },
        };
      }
      return previousData;
    },
  });

  // Determine which query to use
  const activeQuery = search ? searchQuery : baseQuery;

  // Loading state - only show loading if we don't have cached data
  const loading = useMemo(() => {
    // If we have cached data, don't show loading
    if (activeQuery.data) {
      return false;
    }
    // Only show loading on initial fetch
    return activeQuery.isLoading && !activeQuery.data;
  }, [activeQuery.isLoading, activeQuery.data]);

  // isFetching - background fetch indicator
  const isFetching = useMemo(() => {
    return activeQuery.isFetching;
  }, [activeQuery.isFetching]);

  return {
    data: activeQuery.data?.data || [],
    total: activeQuery.data?.metadata?.total || 0,
    loading,
    isFetching,
    error: activeQuery.error,
    isError: activeQuery.isError,
    refetch: activeQuery.refetch,
    // Expose queries for advanced usage
    baseQuery,
    searchQuery,
    activeQuery,
  };
};

// Infinite query hook for pagination
export const useWorksTableInfiniteQuery = (
  params: Omit<WorksTableParams, 'page'>,
  options?: {
    enabled?: boolean;
  }
) => {
  const { size = 20, search } = params;
  const enabled = options?.enabled !== false;

  const query = useInfiniteQuery({
    queryKey: worksTableKeys.infinite(params),
    queryFn: async ({ pageParam = 0 }) => {
      const response = await getWorksTable({ page: pageParam, size, search });
      const total = response.metadata?.total || 0;
      const loadedCount = (pageParam + 1) * size;
      return {
        data: response.data || [],
        metadata: response.metadata || { total: 0 },
        nextPage: loadedCount < total ? pageParam + 1 : undefined,
      };
    },
    enabled,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 0,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes cache
    refetchOnWindowFocus: false,
    refetchOnMount: false, // Don't refetch on mount if cached
  });

  // Flatten pages
  const allData = useMemo(() => {
    return query.data?.pages.flatMap((page) => page.data) || [];
  }, [query.data]);

  const total = useMemo(() => {
    return query.data?.pages[0]?.metadata?.total || 0;
  }, [query.data]);

  // Loading state - only show loading if we don't have cached data
  const loading = useMemo(() => {
    if (allData.length > 0) {
      return false;
    }
    return query.isLoading && allData.length === 0;
  }, [query.isLoading, allData.length]);

  const isError = useMemo(() => {
    // Agar cached data bor bo'lsa, error ko'rsatma
    if (allData.length > 0) {
      return false;
    }
    return query.isError;
  }, [query.isError, allData.length]);

  return {
    data: allData,
    total,
    loading,
    isFetching: query.isFetching,
    isError,
    error: query.error,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    refetch: query.refetch,
  };
};
