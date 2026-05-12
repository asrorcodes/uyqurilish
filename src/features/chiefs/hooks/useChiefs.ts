import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  chiefsGet,
  chiefCreate,
  chiefUpdate,
  chiefDelete,
  getChiefJobs,
  chiefsSalariesGet,
  type ChiefsParams
} from "../api/chiefApi";
import type {
  ChiefCreateRequest,
  ChiefUpdateRequest,
  RoleItem,
  ChiefDisplayItem,
  ChiefsHeader,
  SalariesData,
} from "../types/index";
import { useRolesQuery } from "@/hooks/common/useRoles";
import { useMoneyTypesQuery } from "@/features/employees/hooks/useEmployees";
import {
  CHIEFS_CACHE_GC_TIME,
  CHIEFS_CACHE_STALE_TIME,
  chiefsKeys,
} from "./constants";

// Stabil query key
const chiefsQueryKey = (params: ChiefsParams) =>
  chiefsKeys.list(params);

const DEFAULT_HEADER: ChiefsHeader = {
  total: 0,
  prePayment: 0,
  rest: 0,
  instrumentsTotal: 0,
};

export const useChiefs = (params: ChiefsParams) => {
  const queryClient = useQueryClient();
  const queryKey = chiefsQueryKey(params);

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery({
    queryKey,
    queryFn: () => chiefsGet(params),
    staleTime: CHIEFS_CACHE_STALE_TIME,
    gcTime: CHIEFS_CACHE_GC_TIME,
  });

  const chiefs: ChiefDisplayItem[] = data?.data?.items ?? [];
  const header: ChiefsHeader = data?.data?.header ?? DEFAULT_HEADER;
  const error = queryError
    ? ((queryError as Error)?.message ?? "Маълумот юклашда хатолик юз берди")
    : null;

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: chiefsKeys.all });
  }, [queryClient]);

  const createChief = useCallback(
    async (data: ChiefCreateRequest) => {
      try {
        await chiefCreate(data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err?.message ||
          "Биргадор қўшишда хатолик";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
  );

  const updateChief = useCallback(
    async (id: number, data: ChiefUpdateRequest) => {
      try {
        await chiefUpdate(id, data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err?.message ||
          "Биргадор янгилашда хатолик";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
  );

  const deleteChief = useCallback(
    async (id: number) => {
      try {
        await chiefDelete(id);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err?.message ||
          "Биргадор ўчиришда хатолик";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
  );

  const refetch = useCallback(() => queryRefetch(), [queryRefetch]);

  return {
    chiefs,
    header,
    loading,
    error,
    createChief,
    updateChief,
    deleteChief,
    refetch,
  };
};

export const useMoneyTypes = () => {
  const {
    data: moneyTypes = [],
    isLoading: loading,
    error: queryError,
  } = useMoneyTypesQuery();
  return {
    moneyTypes,
    loading,
    error: queryError
      ? ((queryError as Error)?.message ?? "Пул бирликлари юклашда хатолик")
      : null,
  };
};

export const useRoles = () => {
  const {
    data: roles = [],
    isLoading: loading,
    error: queryError,
  } = useRolesQuery();
  const chiefRole = useMemo(
    () => roles.find((r) => r.name === "app_chief") ?? null,
    [roles],
  ) as RoleItem | null;
  return {
    roles,
    chiefRole,
    loading,
    error: queryError
      ? ((queryError as Error)?.message ?? "Ролларни юклашда хатолик")
      : null,
  };
};

export const useChiefJobs = () => {
  const { data: jobs = [], isLoading } = useQuery<string[]>({
    queryKey: chiefsKeys.jobs(),
    queryFn: getChiefJobs,
    staleTime: CHIEFS_CACHE_STALE_TIME,
    gcTime: CHIEFS_CACHE_GC_TIME,
  });
  return { jobs, isLoading };
};

const PAGE_SIZE = 20;

export const useChiefSalaries = (params: {
  buildingId: number | null;
  search?: string;
  year?: number;
}) => {
  const [page, setPage] = useState(0);
  const [allBodies, setAllBodies] = useState<SalariesData["bodies"]>([]);
  const [header, setHeader] = useState<SalariesData["header"]>([]);
  const [years, setYears] = useState<SalariesData["years"]>([]);
  const [totalCount, setTotalCount] = useState(0);

  // Reset accumulated data when filters change
  const filterKey = `${params.buildingId}-${params.search ?? ""}-${params.year ?? ""}`;
  const prevFilterKey = useRef(filterKey);

  if (prevFilterKey.current !== filterKey) {
    prevFilterKey.current = filterKey;
    setPage(0);
    setAllBodies([]);
    setHeader([]);
    setYears([]);
    setTotalCount(0);
  }

  const queryKey = chiefsKeys.salaries(
    params.buildingId ?? 0,
    params.search,
    params.year,
  );

  const {
    data,
    isLoading: loading,
    error: queryError,
    isFetching,
  } = useQuery({
    // include page in query key so each page is cached separately
    queryKey: [...queryKey, page],
    queryFn: () =>
      chiefsSalariesGet({
        buildingId: params.buildingId!,
        search: params.search,
        year: params.year,
        page,
        size: PAGE_SIZE,
      }),
    enabled: !!params.buildingId,
    staleTime: CHIEFS_CACHE_STALE_TIME,
    gcTime: CHIEFS_CACHE_GC_TIME,
  });

  // Accumulate bodies when new page data arrives
  useEffect(() => {
    if (!data?.data) return;
    const newBodies = data.data.bodies ?? [];
    setHeader(data.data.header ?? []);
    setYears(data.data.years ?? []);
    setTotalCount(data.metadata?.total ?? 0);

    setAllBodies((prev) => {
      if (page === 0) return newBodies;
      // Append new items, deduplicate by id
      const existingIds = new Set(prev.map((b) => b.id));
      const unique = newBodies.filter((b) => !existingIds.has(b.id));
      return [...prev, ...unique];
    });
  }, [data, page]);

  const hasMore = allBodies.length < totalCount;

  const loadMore = useCallback(() => {
    if (!isFetching && hasMore) {
      setPage((p) => p + 1);
    }
  }, [isFetching, hasMore]);

  const salariesData: SalariesData = useMemo(
    () => ({ header, bodies: allBodies, years }),
    [header, allBodies, years],
  );

  const error = queryError
    ? ((queryError as Error)?.message ?? "Маълумот юклашда хатолик юз берди")
    : null;

  return {
    salariesData,
    loading: loading && page === 0,
    loadingMore: isFetching && page > 0,
    error,
    hasMore,
    loadMore,
  };
};

