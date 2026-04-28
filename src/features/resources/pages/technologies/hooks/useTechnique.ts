import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  techniquesGet,
  techniqueCreate,
  techniqueUpdate,
  techniqueDelete,
  type TechniquesParams,
} from "../api/techniqueapi";
import type {
  TechniqueCreateRequest,
  TechniqueItem,
  TechniqueUpdateRequest,
} from "../types/techniqueTypes";

const TECHNIQUES_KEY = "techniques";
const CACHE_STALE_TIME = 5 * 60 * 1000;
const CACHE_GC_TIME = 10 * 60 * 1000;

export const useTechniques = (params: TechniquesParams) => {
  const queryClient = useQueryClient();
  const queryKey = useMemo(
    () => [
      TECHNIQUES_KEY,
      params.page,
      params.size,
      params.search,
      params.workCategoryId,
      params.buildingId,
      params.unitId,
      params.sorts,
    ],
    [
      params.page,
      params.size,
      params.search,
      params.workCategoryId,
      params.buildingId,
      params.unitId,
      params.sorts,
    ],
  );

  const query = useQuery({
    queryKey,
    queryFn: () => techniquesGet(params),
    staleTime: CACHE_STALE_TIME,
    gcTime: CACHE_GC_TIME,
  });

  const createMutation = useMutation({
    mutationFn: (data: TechniqueCreateRequest) => techniqueCreate(data),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: TechniqueUpdateRequest }) =>
      techniqueUpdate(id, data),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => techniqueDelete(id),
  });

  const refetchTechniques = async () => {
    await queryClient.invalidateQueries({ queryKey: [TECHNIQUES_KEY] });
  };

  const createTechnique = async (data: TechniqueCreateRequest) => {
    try {
      await createMutation.mutateAsync(data);
      await refetchTechniques();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const updateTechnique = async (id: number, data: TechniqueUpdateRequest) => {
    try {
      await updateMutation.mutateAsync({ id, data });
      await refetchTechniques();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const deleteTechnique = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      await refetchTechniques();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const techniques = ((query.data?.data as TechniqueItem[] | undefined) ?? []).map(
    (item) => ({
      ...item,
      id: item.resourceTypeId,
    }),
  );

  return {
    techniques,
    loading: query.isLoading,
    error:
      (query.error as any)?.response?.data?.message ||
      (query.error as Error | null)?.message ||
      null,
    metadata: query.data?.metadata ?? { page: 0, size: 10, total: 0 },
    createTechnique,
    updateTechnique,
    deleteTechnique,
    refetch: refetchTechniques,
  };
};
