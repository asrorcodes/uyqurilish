import { useQuery } from '@tanstack/react-query';
import { getMoneyRequisitions } from '../api/moneyRequisitionsApi';
import type {
  MoneyRequisitionStatus,
  MoneyBoardFiltersType,
} from '../types';

const QUERY_KEY = ['money-requisitions-table'];

export function useMoneyRequisitionsTable(
  filters: MoneyBoardFiltersType,
  page: number,
  size: number,
  statusFilter: MoneyRequisitionStatus | 'all' | null
) {
  const status =
    statusFilter && statusFilter !== 'all' ? statusFilter : undefined;

  const query = useQuery({
    queryKey: [...QUERY_KEY, filters, page, size, statusFilter],
    queryFn: () =>
      getMoneyRequisitions({
        from: filters.from ?? undefined,
        to: filters.to ?? undefined,
        buildingId: filters.buildingId ?? undefined,
        userId: filters.userId ?? undefined,
        search: filters.search ?? undefined,
        status,
        page,
        size,
      }),
    staleTime: 60 * 1000,
  });

  return {
    data: query.data?.data ?? [],
    metadata: query.data?.metadata ?? { page: 0, size: 20, total: 0 },
    loading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    refetch: query.refetch,
  };
}
