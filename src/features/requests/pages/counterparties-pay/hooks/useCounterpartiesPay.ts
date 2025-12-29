import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  getRequisitions,
  getRequisitionDetails,
  payRequisition,
} from '../api/counterpartiesPayApi';
import type { SourceRow, ContractorRow, Material } from '../types';

interface UseCounterpartiesPayParams {
  page: number;
  size: number;
  status?: string;
  search: string;
}

export const useCounterpartiesPay = ({
  page,
  size,
  status,
  search,
}: UseCounterpartiesPayParams) => {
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
  const [requestingPay, setRequestingPay] = useState<Record<string, boolean>>(
    {}
  );
  const [loadingDetails, setLoadingDetails] = useState<Record<number, boolean>>(
    {}
  );
//   const [loadedDetails, setLoadedDetails] = useState<Record<number, boolean>>(
//     {}
//   );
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
        search,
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
            note: req.comment || undefined,
            contractors: [],
            total: req.total || [],
            status: getStatusLabel(req.requisitionStatus),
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

  const getStatusLabel = (
    status: string
  ): 'Tasdiqlandi' | 'Rad etildi' | 'Kutilmoqda' | 'Jo‘natildi' => {
    switch (status) {
      case 'PENDING':
        return 'Kutilmoqda';
      case 'SEND':
        return 'Jo‘natildi';

      case 'ACCEPTED':
        return 'Tasdiqlandi';

      case 'REJECTED':
        return 'Rad etildi';

      default:
        return 'Kutilmoqda';
    }
  };

  const handlePay = async (
    requisitionId: number,
    sourceId: number,
    contractorKey: string,
    currentAmount: number,
    contractor: ContractorRow
  ) => {
    const amount = requestAmounts[contractorKey] ?? currentAmount;

    try {
      setRequestingPay((prev) => ({ ...prev, [contractorKey]: true }));

      // lastRequest null bo'lmaganda, requestId ni yuboramiz
      const requestMoneyId = contractor.requestId;

      await payRequisition(requisitionId, amount, sourceId, [], requestMoneyId);

      toast({
        title: 'Муваффақиятли',
        description: 'Пул берилди',
      });

      setRequestAmounts((prev) => {
        const updated = { ...prev };
        delete updated[contractorKey];
        return updated;
      });

      // Ma'lumotlarni yangilash - source details ni qayta yuklash
    //   setLoadedDetails((prev) => {
    //     const updated = { ...prev };
    //     delete updated[sourceId]; // sourceId ni loadedDetails dan olib tashlaymiz
    //     return updated;
    //   });
      // Qayta yuklash
      await loadSourceDetails(requisitionId);
    } catch (e: any) {
      console.error('Failed to pay', e);
      toast({
        title: 'Хатолик',
        description:
          e?.response?.data?.message || e.message || 'Пул беришда хатолик',
        variant: 'destructive',
      });
    } finally {
      setRequestingPay((prev) => ({ ...prev, [contractorKey]: false }));
    }
  };

  const loadSourceDetails = async (sourceId: number) => {
    try {
      setLoadingDetails((prev) => ({ ...prev, [sourceId]: true }));

      const detailsRes = await getRequisitionDetails(sourceId);
      const contractorGroups = detailsRes.data || [];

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

          // Request ID - lastRequest -> id (pul berish uchun)
          // Faqat lastRequest mavjud bo'lsa va id bo'lsa, requestId ni olamiz
          const requestId =
            group.lastRequest && group.lastRequest.id
              ? group.lastRequest.id
              : undefined;

          // Status - lastRequest -> status (null bo'lsa ham saqlaymiz)
          const status =
            group.lastRequest && group.lastRequest.status !== undefined
              ? group.lastRequest.status
              : null;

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
            restAmount,
            materials,
            moneyTypeId,
            requestAmount,
            requestId, // Request ID for pay
            status, // Status - status
          };
        }
      );

      setSources((prev) =>
        prev.map((source) =>
          source.id === sourceId ? { ...source, contractors } : source
        )
      );

    //   setLoadedDetails((prev) => ({ ...prev, [sourceId]: true }));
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
    requestingPay,
    loadingDetails,
    handlePay,
    loadSourceDetails,
    refetch: loadData,
  };
};
