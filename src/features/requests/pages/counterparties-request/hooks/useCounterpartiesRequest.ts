import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  getRequisitions,
  getRequisitionDetails,
  requestMoney,
  updateRequestStatus,
} from '../api/counterpartiesRequestApi';
import type { SourceRow, ContractorRow, Material } from '../types';

const mapApiStatusToComponentStatus = (
  apiStatus: string
): SourceRow['status'] => {
  const upper = apiStatus.toUpperCase();
  if (
    upper === 'ACCEPTED' ||
    upper === 'TASDIQLANDI' ||
    upper === 'COMPLETED'
  ) {
    return 'Tasdiqlandi';
  }
  if (upper === 'REJECTED' || upper === 'RAD ETILDI' || upper === 'CANCELLED') {
    return 'Rad etildi';
  }
  return 'Kutilmoqda';
};

interface UseCounterpartiesRequestParams {
  page: number;
  size: number;
  status?: string;
  search: string;
}

export const useCounterpartiesRequest = ({
  page,
  size,
  status,
  search
}: UseCounterpartiesRequestParams) => {
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({ total: 0, page: 0, size: 20 });
  const [expandedSources, setExpandedSources] = useState<
    Record<number, boolean>
  >({});
  const [expandedContractors, setExpandedContractors] = useState<
    Record<number, boolean>
  >({});
  const [requestAmounts, setRequestAmounts] = useState<Record<string, number>>(
    {}
  );
  const [requestingMoney, setRequestingMoney] = useState<
    Record<string, boolean>
  >({});
  const [loadingDetails, setLoadingDetails] = useState<Record<number, boolean>>(
    {}
  );
  const [loadedDetails, setLoadedDetails] = useState<Record<number, boolean>>(
    {}
  );
  const [updatingStatus, setUpdatingStatus] = useState<Record<string, boolean>>(
    {}
  );
  const { toast } = useToast();

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const requisitionsRes = await getRequisitions({
        page,
        size,
        type: 'REQUEST_MATERIAL',
        status,
        search
      });
      const requisitions = requisitionsRes.data || [];

      // Faqat asosiy ma'lumotlarni yuklash, contractors bo'sh
      const sourcesWithoutDetails = requisitions.map(
        (req) =>
          ({
            id: req.requisitionId,
            sourceName: req.sourceToName || '-',
            requestedDate:
              req.createdDate || new Date().toISOString().split('T')[0],
            deliveryDate: req.deliveryDate,
            givenDate: req.deliveredDate,
            status: mapApiStatusToComponentStatus(
              req.requisitionStatus || 'PENDING'
            ),
            requisitionStatus: req.requisitionStatus || 'PENDING',
            note: req.comment || undefined,
            contractors: [],
            total: req.total || [],
          } as SourceRow)
      );

      setSources(sourcesWithoutDetails);
      setMetadata(requisitionsRes.metadata || { total: 0, page, size });
    } catch (e: any) {
      console.error('Failed to load requisitions', e);
      setError(
        e?.response?.data?.message ||
          e.message ||
          'Маълумотларни юклашда хатолик'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRequestMoney = async (
    requisitionId: number,
    sourceId: number,
    contractorKey: string,
    contractor: ContractorRow,
    currentAmount: number
  ) => {
    const amount = requestAmounts[contractorKey] ?? currentAmount;

    if (!amount || amount <= 0) {
      toast({
        title: 'Хатолик',
        description: 'Маблағни киритинг',
        variant: 'destructive',
      });
      return;
    }

    try {
      setRequestingMoney((prev) => ({ ...prev, [contractorKey]: true }));

      await requestMoney(
        requisitionId,
        sourceId,
        amount,
        contractor.moneyTypeId
      );

      toast({
        title: 'Муваффақиятли',
        description: 'Пул сўрови юборилди',
      });

      // Clear the amount after successful request
      setRequestAmounts((prev) => {
        const updated = { ...prev };
        delete updated[contractorKey];
        return updated;
      });

      // Ma'lumotlarni yangilash - source details ni qayta yuklash
      setLoadedDetails((prev) => {
        const updated = { ...prev };
        delete updated[sourceId]; // sourceId ni loadedDetails dan olib tashlaymiz
        return updated;
      });
      // Qayta yuklash
      await loadSourceDetails(sourceId);
    } catch (e: any) {
      console.error('Failed to request money', e);
      toast({
        title: 'Хатолик',
        description:
          e?.response?.data?.message ||
          e.message ||
          'Пул сўровини юборишда хатолик',
        variant: 'destructive',
      });
    } finally {
      setRequestingMoney((prev) => ({ ...prev, [contractorKey]: false }));
    }
  };

  const loadSourceDetails = async (sourceId: number) => {
    // Agar allaqachon yuklangan bo'lsa, qayta yuklamaslik
    if (loadedDetails[sourceId]) {
      return;
    }

    try {
      setLoadingDetails((prev) => ({ ...prev, [sourceId]: true }));

      const detailsRes = await getRequisitionDetails(sourceId);
      const contractorGroups = detailsRes.data || [];

      // Convert to ContractorRow[]
      // New API response structure: finance array, lastRequest, status
      const contractors: ContractorRow[] = contractorGroups.map(
        (group: any) => {
          const items = group.items || [];
          const finance =
            group.finance && group.finance.length > 0 ? group.finance[0] : null;

          // Umumiy summa - finance -> total
          const totalAmount = finance?.total || 0;

          // Berilgan summa - finance -> made
          const totalGiven = finance?.made || 0;

          // Qoldiq - finance -> rest
          const restAmount = finance?.rest || 0;

          const moneyTypeId = finance?.moneyTypeId || 1;

          // So'ralgan summa - lastRequest -> amount
          const requestAmount = group.lastRequest?.amount || 0;

          // Request ID - lastRequest -> id (status o'zgartirish uchun)
          // Faqat lastRequest mavjud bo'lsa va id bo'lsa, requestId ni olamiz
          const requestId =
            group.lastRequest && group.lastRequest.id
              ? group.lastRequest.id
              : undefined;

          // Status - lastRequest.status (faqat lastRequest mavjud bo'lsa)
          // Agar lastRequest null bo'lsa, status ham undefined bo'ladi
          const status =
            group.lastRequest && group.lastRequest.status !== undefined
              ? group.lastRequest.status
              : undefined;

          const materials: Material[] = items.map((item: any) => ({
            id: item.id,
            imageUrl: item.url || null,
            code: item.code || '',
            name: item.name,
            unit: item.unit || '-',
            requestedQty: item.requestAmount || 0,
            givenQty: item.madeAmount || 0,
            price: item.unitPrice || 0,
            note: undefined,
          }));

          return {
            id: group.id,
            contractorId: group.id,
            contractorName: group.name,
            totalAmount,
            totalGiven,
            restAmount, // Qoldiq - finance -> rest
            materials,
            moneyTypeId,
            requestAmount,
            requestId, // Request ID for status update
            status, // Status - status
          };
        }
      );

      setSources((prev) =>
        prev.map((source) =>
          source.id === sourceId ? { ...source, contractors } : source
        )
      );

      setLoadedDetails((prev) => ({ ...prev, [sourceId]: true }));
    } catch (e: any) {
      console.error(`Failed to load details for requisition ${sourceId}`, e);
      toast({
        title: 'Хатолик',
        description:
          e?.response?.data?.message ||
          e.message ||
          'Маълумотларни юклашда хатолик',
        variant: 'destructive',
      });
    } finally {
      setLoadingDetails((prev) => {
        const updated = { ...prev };
        delete updated[sourceId];
        return updated;
      });
    }
  };

  const handleUpdateStatus = async (
    requestId: number,
    status: 'ACCEPTED' | 'REJECTED',
    sourceId: number,
    contractorId: number
  ) => {
    try {
      const contractorKey = `${sourceId}-${contractorId}`;
      setUpdatingStatus((prev) => ({ ...prev, [contractorKey]: true }));

      await updateRequestStatus(requestId, status);

      // Update contractor status in state
      setSources((prev) =>
        prev.map((source) =>
          source.id === sourceId
            ? {
                ...source,
                contractors: source.contractors.map((contractor) =>
                  contractor.id === contractorId
                    ? {
                        ...contractor,
                        status: status,
                      }
                    : contractor
                ),
              }
            : source
        )
      );

      toast({
        title: 'Муваффақиятли',
        description: 'Статус янгиланди',
      });
    } catch (e: any) {
      console.error('Failed to update status', e);
      toast({
        title: 'Хатолик',
        description:
          e?.response?.data?.message ||
          e.message ||
          'Статусни янгилашда хатолик',
        variant: 'destructive',
      });
    } finally {
      const contractorKey = `${sourceId}-${contractorId}`;
      setUpdatingStatus((prev) => {
        const updated = { ...prev };
        delete updated[contractorKey];
        return updated;
      });
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, size, status, search]);

  return {
    sources,
    loading,
    error,
    metadata,
    expandedSources,
    setExpandedSources,
    expandedContractors,
    setExpandedContractors,
    requestAmounts,
    setRequestAmounts,
    requestingMoney,
    loadingDetails,
    handleRequestMoney,
    loadSourceDetails,
    handleUpdateStatus,
    updatingStatus,
    refetch: loadData,
  };
};
