import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  buildingsGet,
  buildingCreate,
  buildingUpdate,
  buildingDelete,
  type BuildingsParams,
} from "../api/buildingApi";
import {
  type BuildingCreateRequest,
  type BuildingUpdateRequest,
} from "../types/building";
import type { BuildingResponse } from "../types/building";

const OBJECTS_BUILDINGS_KEY = "objects-buildings";

const buildingsQueryKey = (params: BuildingsParams) =>
  [
    OBJECTS_BUILDINGS_KEY,
    params.page ?? 0,
    params.size ?? 10,
    params.search ?? "",
    params.status ?? "",
    JSON.stringify(params.sorts ?? []),
  ] as const;

// ======================================
// BUILDINGS HOOK (React Query – bitta so'rov, cache)
// ======================================

export const useBuildings = (params: BuildingsParams) => {
  const queryClient = useQueryClient();
  const queryKey = buildingsQueryKey(params);

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery<BuildingResponse>({
    queryKey,
    queryFn: () => buildingsGet(params),
    staleTime: 60 * 1000,
  });

  const buildings = data?.data ?? [];
  const metadata = data?.metadata ?? { page: 0, size: 10, total: 0 };
  const error = queryError
    ? (queryError as Error)?.message ?? "Ma'lumot yuklashda xatolik yuz berdi"
    : null;

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: [OBJECTS_BUILDINGS_KEY] });
  }, [queryClient]);

  const createBuilding = useCallback(
    async (data: BuildingCreateRequest) => {
      try {
        await buildingCreate(data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    },
    [invalidate, queryRefetch]
  );

  const updateBuilding = useCallback(
    async (id: number, data: BuildingUpdateRequest) => {
      try {
        await buildingUpdate(id, data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    },
    [invalidate, queryRefetch]
  );

  const deleteBuilding = useCallback(
    async (id: number) => {
      try {
        await buildingDelete(id);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    },
    [invalidate, queryRefetch]
  );

  const refetch = useCallback(() => queryRefetch(), [queryRefetch]);

  return {
    buildings,
    loading,
    error,
    metadata,
    createBuilding,
    updateBuilding,
    deleteBuilding,
    refetch,
  };
};