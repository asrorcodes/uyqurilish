import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  instrumentCreate,
  instrumentDelete,
  instrumentsGet,
  instrumentUpdate,
  type InstrumentsParams,
} from "../api/instrumentapi";
import type {
  InstrumentCreateRequest,
  InstrumentItem,
  InstrumentUpdateRequest,
} from "../types/instrumentTypes";

const INSTRUMENTS_KEY = "instruments";
const CACHE_STALE_TIME = 5 * 60 * 1000;
const CACHE_GC_TIME = 10 * 60 * 1000;

// ======================================
// INSTRUMENTS HOOK
// ======================================

export const useInstruments = (params: InstrumentsParams) => {
  const queryClient = useQueryClient();
  const queryKey = useMemo(
    () => [
      INSTRUMENTS_KEY,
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
    queryFn: () => instrumentsGet(params),
    staleTime: CACHE_STALE_TIME,
    gcTime: CACHE_GC_TIME,
  });

  const createMutation = useMutation({
    mutationFn: (data: InstrumentCreateRequest) => instrumentCreate(data),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: InstrumentUpdateRequest }) =>
      instrumentUpdate(id, data),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => instrumentDelete(id),
  });

  const refetchInstruments = async () => {
    await queryClient.invalidateQueries({ queryKey: [INSTRUMENTS_KEY] });
  };

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createInstrument = async (data: InstrumentCreateRequest) => {
    try {
      await createMutation.mutateAsync(data);
      await refetchInstruments();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateInstrument = async (
    id: number,
    data: InstrumentUpdateRequest,
  ) => {
    try {
      await updateMutation.mutateAsync({ id, data });
      await refetchInstruments();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteInstrument = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      await refetchInstruments();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  const instruments = ((query.data?.data as InstrumentItem[] | undefined) ?? []).map(
    (item) => ({
      ...item,
      id: item.resourceTypeId,
    }),
  );

  return {
    instruments,
    loading: query.isLoading,
    error:
      (query.error as any)?.response?.data?.message ||
      (query.error as Error | null)?.message ||
      null,
    metadata: query.data?.metadata ?? {
      page: 0,
      size: 10,
      total: 0,
    },
    // CRUD
    createInstrument,
    updateInstrument,
    deleteInstrument,
    refetch: refetchInstruments,
  };
};
