import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  materialsGet,
  materialCreate,
  materialUpdate,
  materialDelete,
  type MaterialsParams,
  type MaterialCreateRequest,
  type MaterialUpdateRequest,
} from "../api/materialApi";
import type { MaterialItem } from "../types/material";

const MATERIALS_KEY = "materials";
const CACHE_STALE_TIME = 5 * 60 * 1000;
const CACHE_GC_TIME = 10 * 60 * 1000;

// ======================================
// MATERIALS HOOK
// ======================================

export const useMaterials = (params: MaterialsParams) => {
  const queryClient = useQueryClient();
  const queryKey = useMemo(
    () => [
      MATERIALS_KEY,
      params.page,
      params.size,
      params.search,
      params.workCategoryId,
      params.sourceId,
      params.unitId,
      params.sorts,
    ],
    [
      params.page,
      params.size,
      params.search,
      params.workCategoryId,
      params.sourceId,
      params.unitId,
      params.sorts,
    ],
  );

  const query = useQuery({
    queryKey,
    queryFn: () => materialsGet(params),
    staleTime: CACHE_STALE_TIME,
    gcTime: CACHE_GC_TIME,
  });

  const createMutation = useMutation({
    mutationFn: (data: MaterialCreateRequest) => materialCreate(data),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: MaterialUpdateRequest }) =>
      materialUpdate(id, data),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => materialDelete(id),
  });

  const refetchMaterials = async () => {
    await queryClient.invalidateQueries({ queryKey: [MATERIALS_KEY] });
  };

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createMaterial = async (data: MaterialCreateRequest) => {
    try {
      await createMutation.mutateAsync(data);
      await refetchMaterials();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateMaterial = async (id: number, data: MaterialUpdateRequest) => {
    try {
      await updateMutation.mutateAsync({ id, data });
      await refetchMaterials();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteMaterial = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      await refetchMaterials();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  const materials = ((query.data?.data as MaterialItem[] | undefined) ?? []).map(
    (item) => ({
      ...item,
      id: item.resourceTypeId,
    }),
  );

  return {
    materials,
    loading: query.isLoading,
    error:
      (query.error as any)?.response?.data?.message ||
      (query.error as Error | null)?.message ||
      null,
    metadata: query.data?.metadata ?? {
      page: 0,
      size: 100,
      total: 0,
    },
    // CRUD
    createMaterial,
    updateMaterial,
    deleteMaterial,
    refetch: refetchMaterials,
  };
};