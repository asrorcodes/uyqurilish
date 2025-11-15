import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  getRequisitions,
  getRequisitionDetails,
  requestMoney,
} from "../api/counterpartiesRequestApi";
import type {
  SourceRow,
  ContractorRow,
  Material,
} from "../types";

const mapApiStatusToComponentStatus = (
  apiStatus: string
): SourceRow["status"] => {
  const upper = apiStatus.toUpperCase();
  if (
    upper === "ACCEPTED" ||
    upper === "APPROVED" ||
    upper === "TASDIQLANDI" ||
    upper === "COMPLETED"
  ) {
    return "Tasdiqlandi";
  }
  if (upper === "REJECTED" || upper === "RAD ETILDI" || upper === "CANCELLED") {
    return "Rad etildi";
  }
  return "Kutilmoqda";
};

interface UseCounterpartiesRequestParams {
  page: number;
  size: number;
}

export const useCounterpartiesRequest = ({ page, size }: UseCounterpartiesRequestParams) => {
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({ total: 0, page: 0, size: 20 });
  const [expandedSources, setExpandedSources] = useState<Record<number, boolean>>({});
  const [expandedContractors, setExpandedContractors] = useState<Record<number, boolean>>({});
  const [requestAmounts, setRequestAmounts] = useState<Record<string, number>>({});
  const [requestingMoney, setRequestingMoney] = useState<Record<string, boolean>>({});
  const [loadingDetails, setLoadingDetails] = useState<Record<number, boolean>>({});
  const [loadedDetails, setLoadedDetails] = useState<Record<number, boolean>>({});
  const { toast } = useToast();

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const requisitionsRes = await getRequisitions({ page, size, type: "REQUEST_MATERIAL" });
      const requisitions = requisitionsRes.data || [];

      // Faqat asosiy ma'lumotlarni yuklash, contractors bo'sh
      const sourcesWithoutDetails = requisitions.map((req) => ({
              id: req.requisitionId,
              sourceName: req.sourceToName || "-",
              requestedDate: req.createdDate || new Date().toISOString().split("T")[0],
              deliveryDate: req.deliveryDate,
              givenDate: req.deliveredDate,
              status: mapApiStatusToComponentStatus(
                req.requisitionStatus || "PENDING"
              ),
        requisitionStatus: req.requisitionStatus || "PENDING",
              note: req.comment || undefined,
              contractors: [],
              total: req.total || [],
      } as SourceRow));

      setSources(sourcesWithoutDetails);
      setMetadata(requisitionsRes.metadata || { total: 0, page, size });
    } catch (e: any) {
      console.error("Failed to load requisitions", e);
      setError(
        e?.response?.data?.message ||
          e.message ||
          "Маълумотларни юклашда хатолик"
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
        title: "Хатолик",
        description: "Маблағни киритинг",
        variant: "destructive",
      });
      return;
    }

    try {
      setRequestingMoney((prev) => ({ ...prev, [contractorKey]: true }));

      await requestMoney(requisitionId, sourceId, amount, contractor.moneyTypeId);

      toast({
        title: "Муваффақиятли",
        description: "Пул сўрови юборилди",
      });

      // Clear the amount after successful request
      setRequestAmounts((prev) => {
        const updated = { ...prev };
        delete updated[contractorKey];
        return updated;
      });
    } catch (e: any) {
      console.error("Failed to request money", e);
      toast({
        title: "Хатолик",
        description:
          e?.response?.data?.message ||
          e.message ||
          "Пул сўровини юборишда хатолик",
        variant: "destructive",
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
      const contractors: ContractorRow[] = contractorGroups.map((group: any) => {
        const items = group.items || [];
        const finance = group.finance && group.finance.length > 0 ? group.finance[0] : null;
        
        // Umumiy summa - finance -> total
        const totalAmount = finance?.total || 0;
        
        // Berilgan summa - finance -> made
        const totalGiven = finance?.made || 0;
        
        // Qoldiq - finance -> rest
        const restAmount = finance?.rest || 0;

        const moneyTypeId = finance?.moneyTypeId || 1;

        // So'ralgan summa - lastRequest -> amount
        const requestAmount = group.lastRequest?.amount || 0;

        // Status - status (null bo'lsa ham saqlaymiz)
        const status = group.status !== undefined ? group.status : null;
        
        // Debug: statusni console'ga chiqaramiz
        console.log("Contractor status:", group.id, group.name, "status:", status, "group:", group);

        const materials: Material[] = items.map((item: any) => ({
          id: item.id,
          imageUrl: item.url || null,
          code: item.code || "",
          name: item.name,
          unit: item.unit || "-",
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
          status, // Status - status
        };
      });

      setSources((prev) =>
        prev.map((source) =>
          source.id === sourceId ? { ...source, contractors } : source
        )
      );

      setLoadedDetails((prev) => ({ ...prev, [sourceId]: true }));
    } catch (e: any) {
      console.error(`Failed to load details for requisition ${sourceId}`, e);
      toast({
        title: "Хатолик",
        description: e?.response?.data?.message || e.message || "Маълумотларни юклашда хатолик",
        variant: "destructive",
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
  }, [page, size]);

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
    refetch: loadData,
  };
};

