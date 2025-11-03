import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  getRequisitions,
  getRequisitionDetails,
  updateRequisitionStatus,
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
  const [savingStatus, setSavingStatus] = useState<Record<number, boolean>>({});
  const [requestAmounts, setRequestAmounts] = useState<Record<string, number>>({});
  const [requestingMoney, setRequestingMoney] = useState<Record<string, boolean>>({});
  const { toast } = useToast();

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const requisitionsRes = await getRequisitions({ page: 0, size: 100, type: "REQUEST_MATERIAL" });
      const requisitions = requisitionsRes.data || [];

      const sourcesWithData = await Promise.all(
        requisitions.map(async (req) => {
          try {
            const detailsRes = await getRequisitionDetails(req.requisitionId);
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
                : (items[0]?.moneyType ? 1 : 1); // Default to 1 if not found

              const materials: Material[] = items.map((item) => ({
                id: item.id,
                imageUrl: item.url || null,
                code: `RES-${item.resourceTypeId}`,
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
              };
            });

            return {
              id: req.requisitionId,
              sourceName: req.sourceToName || "-",
              requestedDate: req.createdDate || new Date().toISOString().split("T")[0],
              deliveryDate: req.deliveryDate,
              givenDate: req.deliveredDate,
              status: mapApiStatusToComponentStatus(
                req.requisitionStatus || "PENDING"
              ),
              note: req.comment || undefined,
              contractors,
              total: req.total || [],
            } as SourceRow;
          } catch (e) {
            console.error(
              `Failed to load details for requisition ${req.requisitionId}`,
              e
            );
            return {
              id: req.requisitionId,
              sourceName: req.sourceToName || "-",
              requestedDate: req.createdDate || new Date().toISOString().split("T")[0],
              deliveryDate: req.deliveryDate,
              givenDate: req.deliveredDate,
              status: mapApiStatusToComponentStatus(
                req.requisitionStatus || "PENDING"
              ),
              note: req.comment || undefined,
              contractors: [],
              total: req.total || [],
            } as SourceRow;
          }
        })
      );

      setSources(sourcesWithData);
      if (sourcesWithData.length > 0) {
        setExpandedSources({ [sourcesWithData[0].id]: true });
      }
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

  const handleStatusUpdate = async (
    sourceId: number,
    newStatus: SourceRow["status"]
  ) => {
    try {
      setSavingStatus((prev) => ({ ...prev, [sourceId]: true }));

      const apiStatusMap: Record<SourceRow["status"], string> = {
        Tasdiqlandi: "APPROVED",
        "Rad etildi": "REJECTED",
        Kutilmoqda: "PENDING",
      };

      await updateRequisitionStatus(sourceId, apiStatusMap[newStatus]);

      setSources((prev) =>
        prev.map((source) =>
          source.id === sourceId ? { ...source, status: newStatus } : source
        )
      );

      toast({
        title: "Муваффақиятли",
        description: "Статус янгиланди",
      });
    } catch (e: any) {
      console.error("Failed to update status", e);
      toast({
        title: "Хатолик",
        description:
          e?.response?.data?.message ||
          e.message ||
          "Статусни янгилашда хатолик",
        variant: "destructive",
      });
    } finally {
      setSavingStatus((prev) => ({ ...prev, [sourceId]: false }));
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
    savingStatus,
    requestAmounts,
    setRequestAmounts,
    requestingMoney,
    handleStatusUpdate,
    handleRequestMoney,
    refetch: loadData,
  };
};

