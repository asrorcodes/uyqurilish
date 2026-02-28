import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import {
  getMoneyRequisitions,
  updateMoneyRequisitionStatus,
} from "../api/moneyRequisitionsApi";
import type {
  MoneyRequisitionItem,
  MoneyRequisitionStatus,
  MoneyBoardFiltersType,
} from "../types";

const QUERY_KEY = ["money-requisitions"];

function getDateRangeFromPreset(preset: 7 | 15 | 30): {
  from: string;
  to: string;
} {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - preset);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function buildParams(
  status: MoneyRequisitionStatus,
  filters: MoneyBoardFiltersType,
  page: number,
  size: number,
) {
  let from: string | undefined;
  let to: string | undefined;
  if (
    filters.datePreset === 7 ||
    filters.datePreset === 15 ||
    filters.datePreset === 30
  ) {
    const range = getDateRangeFromPreset(filters.datePreset);
    from = range.from;
    to = range.to;
  } else {
    from = filters.from || undefined;
    to = filters.to || undefined;
  }
  return {
    status,
    from,
    to,
    buildingId: filters.buildingId ?? undefined,
    userId: filters.userId ?? undefined,
    search: filters.search || undefined,
    type: filters.type ?? undefined,
    page,
    size,
  };
}

export function useMoneyRequisitionsBoard(
  filters: MoneyBoardFiltersType,
  showArchived = false,
) {
  const queryClient = useQueryClient();
  const size = 100;
  const statusFilter = filters.statusFilter ?? "all";
  const fetchPending = statusFilter === "all" || statusFilter === "PENDING";
  const fetchAccepted = statusFilter === "all" || statusFilter === "ACCEPTED";
  const fetchArchived =
    showArchived && (statusFilter === "all" || statusFilter === "ARCHIVED");

  const pendingQuery = useQuery({
    queryKey: [...QUERY_KEY, "PENDING", filters, 0, size],
    queryFn: () =>
      getMoneyRequisitions(buildParams("PENDING", filters, 0, size)),
    staleTime: 60 * 1000,
    enabled: fetchPending,
  });

  const acceptedQuery = useQuery({
    queryKey: [...QUERY_KEY, "ACCEPTED", filters, 0, size],
    queryFn: () =>
      getMoneyRequisitions(buildParams("ACCEPTED", filters, 0, size)),
    staleTime: 60 * 1000,
    enabled: fetchAccepted,
  });

  const archivedQuery = useQuery({
    queryKey: [...QUERY_KEY, "ARCHIVED", filters, 0, size],
    queryFn: () =>
      getMoneyRequisitions(buildParams("ARCHIVED", filters, 0, size)),
    staleTime: 60 * 1000,
    enabled: fetchArchived,
  });

  const pending = pendingQuery.data?.data ?? [];
  const accepted = acceptedQuery.data?.data ?? [];
  const archived = archivedQuery.data?.data ?? [];

  const loading =
    pendingQuery.isLoading ||
    acceptedQuery.isLoading ||
    archivedQuery.isLoading;
  const isFetching =
    pendingQuery.isFetching ||
    acceptedQuery.isFetching ||
    archivedQuery.isFetching;
  const error =
    pendingQuery.error || acceptedQuery.error || archivedQuery.error;

  const refetch = useCallback(
    async (showLoading = true) => {
      if (!showLoading) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: [...QUERY_KEY, "PENDING"],
          }),
          queryClient.invalidateQueries({
            queryKey: [...QUERY_KEY, "ACCEPTED"],
          }),
          queryClient.invalidateQueries({
            queryKey: [...QUERY_KEY, "ARCHIVED"],
          }),
        ]);
        return;
      }
      await Promise.all([
        pendingQuery.refetch(),
        acceptedQuery.refetch(),
        archivedQuery.refetch(),
      ]);
    },
    [queryClient, pendingQuery, acceptedQuery, archivedQuery],
  );

  const handleStatusChange = useCallback(
    async (item: MoneyRequisitionItem, newStatus: MoneyRequisitionStatus) => {
      await updateMoneyRequisitionStatus(item.id, newStatus);
      await refetch(false);
    },
    [refetch],
  );

  return {
    pending,
    accepted,
    archived,
    loading,
    isFetching,
    pendingLoading: pendingQuery.isLoading,
    acceptedLoading: acceptedQuery.isLoading,
    archivedLoading: archivedQuery.isLoading,
    error: error ? String(error) : null,
    refetch,
    handleStatusChange,
  };
}
