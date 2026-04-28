import { useCallback, useMemo, useEffect, useState } from "react";
import {
  useQuery,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  worksRequiredGet,
  worksRequiredCreate,
  worksRequiredUpdate,
  worksRequiredDelete,
  getWorkTypeUnits,
  getMoneyTypes,
  getRequiredResources,
  createResource,
  updateResource,
  deleteResource,
  type WorksRequiredParams,
  type WorkCreateRequest,
  type WorkUpdateRequest,
  type ResourceCreateRequest,
  type ResourceUpdateRequest,
  getBrigadirsPage,
  getWorkRequiredById,
  getResourceTypes,
  type ResourceType,
} from "../api/workplanApi";
import type {
  WorkItem,
  UnitItem,
  MoneyTypeItem,
  ResourceItem,
  WorkPlanData,
  WorkResponse,
} from "../types/workPlan";

/** React Query — ish reja ro‘yxati (board `boardDataKeys` ga o‘xshash) */
export const workPlanQueryKeys = {
  all: ["workPlan", "worksRequired"] as const,
  infinite: (filterKey: string, pageSize: number) =>
    [...workPlanQueryKeys.all, "infinite", filterKey, pageSize] as const,
  paged: (filterKey: string, pageSize: number) =>
    [...workPlanQueryKeys.all, "paged", filterKey, pageSize] as const,
};

/** Filtrlar uchun barqaror cache/so‘rov kaliti (massiv tartibi farqi — ortiqcha refetch yo‘q) */
function sortNumIds(ids?: number[]) {
  if (!ids?.length) return undefined;
  return [...ids].sort((a, b) => a - b);
}

function worksRequiredFiltersStableKey(
  rest: Partial<WorksRequiredParams>,
  infiniteScroll: boolean,
  page?: number,
): string {
  const base = {
    buildingId: sortNumIds(rest.buildingId),
    buildingSectionId: sortNumIds(rest.buildingSectionId),
    workCategoryId: sortNumIds(rest.workCategoryId),
    status: rest.status?.length ? [...rest.status].sort() : undefined,
    search: rest.search?.trim() || undefined,
    dateFrom: rest.dateFrom || undefined,
    dateTo: rest.dateTo || undefined,
  };
  if (!infiniteScroll) {
    return JSON.stringify({ ...base, page: page ?? 0 });
  }
  return JSON.stringify(base);
}

// ======================================
// WORKS REQUIRED HOOK
// ======================================

export const useWorksRequired = (
  params: WorksRequiredParams & { infiniteScroll?: boolean },
) => {
  const {
    infiniteScroll = false,
    size: paramSize = 10,
    ...restParams
  } = params;
  const size = infiniteScroll ? (params.size ?? 20) : paramSize;

  const queryClient = useQueryClient();

  const listFiltersKey = useMemo(
    () =>
      worksRequiredFiltersStableKey(
        restParams,
        infiniteScroll,
        params.page,
      ),
    [restParams, infiniteScroll, params.page],
  );

  const { data: resources } = useQuery<ResourceType[]>({
    queryKey: ["workPlan", "resourceTypes"] as const,
    queryFn: () => getResourceTypes({ page: 0, size: 100 }),
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const invalidateWorksList = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: workPlanQueryKeys.all });
  }, [queryClient]);

  const infiniteQuery = useInfiniteQuery({
    queryKey: workPlanQueryKeys.infinite(listFiltersKey, size),
    queryFn: async ({ pageParam }): Promise<WorkResponse> => {
      return worksRequiredGet({
        ...restParams,
        page: pageParam as number,
        size,
      });
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce(
        (acc, p) => acc + (p.data?.length ?? 0),
        0,
      );
      const total = lastPage.metadata?.total ?? 0;
      if (total > 0 && loaded < total) {
        return allPages.length;
      }
      if (lastPage.data.length === size) return allPages.length;
      return undefined;
    },
    enabled: infiniteScroll,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const pageQuery = useQuery({
    queryKey: workPlanQueryKeys.paged(listFiltersKey, size),
    queryFn: () =>
      worksRequiredGet({
        ...restParams,
        page: params.page ?? 0,
        size,
      }),
    enabled: !infiniteScroll,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const works = useMemo(() => {
    if (infiniteScroll) {
      return (
        infiniteQuery.data?.pages.flatMap((p) => p.data ?? []) ?? []
      );
    }
    return pageQuery.data?.data ?? [];
  }, [infiniteScroll, infiniteQuery.data, pageQuery.data]);

  const loading = infiniteScroll ? infiniteQuery.isLoading : pageQuery.isLoading;

  const loadingMore = infiniteScroll
    ? infiniteQuery.isFetchingNextPage
    : false;

  const hasMore = infiniteScroll
    ? (infiniteQuery.hasNextPage ?? false)
    : false;

  const loadMore = infiniteScroll
    ? () => infiniteQuery.fetchNextPage()
    : undefined;

  const error = useMemo(() => {
    const err = infiniteScroll ? infiniteQuery.error : pageQuery.error;
    return err ? String((err as Error).message ?? err) : null;
  }, [infiniteScroll, infiniteQuery.error, pageQuery.error]);

  const metadata = useMemo(() => {
    if (infiniteScroll) {
      return (
        infiniteQuery.data?.pages[0]?.metadata ?? {
          page: 0,
          size,
          total: 0,
        }
      );
    }
    return (
      pageQuery.data?.metadata ?? {
        page: params.page ?? 0,
        size,
        total: 0,
      }
    );
  }, [infiniteScroll, infiniteQuery.data, pageQuery.data, size, params.page]);

  const refetch = useCallback(async () => {
    await invalidateWorksList();
  }, [invalidateWorksList]);

  // ======================================
  // PARENT WORKS CRUD
  // ======================================

  const createWork = async (data: WorkCreateRequest) => {
    try {
      await worksRequiredCreate(data);
      await invalidateWorksList();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateWork = async (id: number, data: WorkUpdateRequest) => {
    try {
      await worksRequiredUpdate(id, data);
      await invalidateWorksList();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const fetchWorkById = useCallback(
    async (
      id: number,
    ): Promise<
      { success: true; data: WorkPlanData } | { success: false; error: string }
    > => {
      try {
        const data = await getWorkRequiredById(id);
        return { success: true, data: data as WorkPlanData };
      } catch (err: any) {
        console.error("Fetch Work Error:", err);
        return { success: false, error: err.message };
      }
    },
    [],
  );

  const deleteWork = async (id: number) => {
    try {
      await worksRequiredDelete(id);
      await invalidateWorksList();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  // ======================================
  // RESOURCES (CHILDREN) CRUD
  // ======================================

  const getResources = useCallback(
    async (requiredWorkId: number, start?: string, end?: string) => {
      try {
        const res = await getRequiredResources(
          requiredWorkId,
          0,
          100,
          start,
          end,
        );
        return ((res.data as ResourceItem[]) || []).map(
          (resource: ResourceItem) =>
            ({
              id: resource.id,
              categoryName: resource.type,
              workCode: resource.resourceCode,
              workTypeName: resource.resourceName,
              workTypeUnit: resource.unit || "",
              amount: resource.amount,
              moneyType: resource.moneyType,
              moneyTypeId: resource.moneyTypeId,
              unitPrice: resource.unitPrice,
              total: resource.amount * resource.unitPrice,
              status: "",
              buildingSectionName: "",
              buildingSectionId: 0,
              start: "",
              end: "",
              comment: null,
              isResource: true,
              requiredWorkId: resource.requiredWorkId,
              usedAmount: resource.usedAmount,
              totalUsedPrice: resource.totalUsedPrice,
              diffTotalPrice: resource.diffTotalPrice,
            }) as WorkItem,
        );
      } catch (err: any) {
        console.error("Resources Error:", err);
        return [];
      }
    },
    [],
  );

  const createResourceItem = async (data: ResourceCreateRequest) => {
    try {
      await createResource(data);
      await invalidateWorksList();
      return { success: true };
    } catch (err: any) {
      console.error("Create Resource Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateResourceItem = async (
    id: number,
    data: ResourceUpdateRequest,
  ) => {
    try {
      await updateResource(id, data);
      await invalidateWorksList();
      return { success: true };
    } catch (err: any) {
      console.error("Update Resource Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteResourceItem = async (id: number) => {
    try {
      await deleteResource(id);
      await invalidateWorksList();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Resource Error:", err);
      return { success: false, error: err.message };
    }
  };

  return {
    works,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    error,
    metadata,
    createWork,
    updateWork,
    deleteWork,
    getResources,
    createResourceItem,
    updateResourceItem,
    deleteResourceItem,
    refetch,
    fetchWorkById,
    resources: resources ?? [],
  };
};

// ======================================
// WORK TYPE UNITS HOOK
// ======================================

export const useWorkTypeUnits = () => {
  const query = useQuery({
    queryKey: ["workPlan", "workTypeUnits"] as const,
    queryFn: async () => {
      const res = await getWorkTypeUnits();
      return (res.data || []) as UnitItem[];
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  return {
    units: query.data ?? [],
    loading: query.isLoading,
    error: query.error
      ? String((query.error as Error)?.message ?? query.error)
      : null,
  };
};

// ======================================
// MONEY TYPES HOOK
// ======================================

export const useMoneyTypes = () => {
  const [moneyTypes, setMoneyTypes] = useState<MoneyTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMoneyTypes = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getMoneyTypes();
        setMoneyTypes(res.data || []);
      } catch (err: any) {
        console.error("Money Types API Error:", err);
        setError(err.message || "Пул бирликлари юклашда хатолик");
        setMoneyTypes([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMoneyTypes();
  }, []);

  return { moneyTypes, loading, error };
};

export const useBrigadirs = (requiredWorkId?: number, search?: string) => {
  const PAGE_SIZE = 30;
  const query = useInfiniteQuery({
    queryKey: ["workPlan", "brigadirs", requiredWorkId, search?.trim() || ""],
    queryFn: ({ pageParam }) =>
      getBrigadirsPage({
        page: pageParam as number,
        size: PAGE_SIZE,
        search: search?.trim() || undefined,
        requiredWorkId,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage.metadata?.total ?? 0;
      const loaded = allPages.reduce((sum, p) => sum + (p.data?.length ?? 0), 0);
      return loaded < total ? allPages.length : undefined;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const brigadirs = useMemo(() => {
    const merged = query.data?.pages.flatMap((p) => p.data ?? []) ?? [];
    const out: any[] = [];
    const seenIds = new Set<number>();
    for (const row of merged) {
      if (row && typeof row === "object" && typeof (row as { id?: unknown }).id === "number") {
        const id = (row as { id: number }).id;
        if (seenIds.has(id)) continue;
        seenIds.add(id);
      }
      out.push(row);
    }
    return out;
  }, [query.data]);

  return {
    brigadirs,
    loading: query.isLoading,
    loadingMore: query.isFetchingNextPage,
    hasMore: Boolean(query.hasNextPage),
    loadMore: () => {
      if (!query.isFetchingNextPage && query.hasNextPage) {
        void query.fetchNextPage();
      }
    },
    error: query.error ? (query.error as Error).message : null,
    refetch: query.refetch,
  };
};
