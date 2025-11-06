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

export const useCounterpartiesRequest = () => {
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
      const requisitionsRes = await getRequisitions({ page: 0, size: 100, type: "REQUEST_MATERIAL" });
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
      const contractors: ContractorRow[] = contractorGroups.map((group) => {
        const items = group.items || [];
        const totalAmount = group.total && group.total.length > 0 
          ? group.total[0].amount 
          : items.reduce((sum, it) => sum + it.unitPrice * it.requestAmount, 0);
        
        const totalGiven = items.reduce(
          (sum, it) => sum + it.unitPrice * it.madeAmount,
          0
        );

        const moneyTypeId = group.total && group.total.length > 0
          ? group.total[0].moneyTypeId
          : (items[0]?.moneyType ? 1 : 1);

        const materials: Material[] = items.map((item) => ({
          id: item.id,
          imageUrl: item.url || null,
          code: `${item.code}`,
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
          materials,
          moneyTypeId,
          requestAmount: group.request?.amount || 0,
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
  }, []);

  return {
    sources,
    loading,
    error,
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

