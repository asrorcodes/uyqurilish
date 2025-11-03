import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  getRequisitions,
  getRequisitionDetails,
  payRequisition,
} from "../api/counterpartiesPayApi";
import type {
  SourceRow,
  ContractorRow,
  Material,
} from "../types";

export const useCounterpartiesPay = () => {
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedSources, setExpandedSources] = useState<Record<number, boolean>>({});
  const [expandedContractors, setExpandedContractors] = useState<Record<number, boolean>>({});
  const [requestAmounts, setRequestAmounts] = useState<Record<string, number>>({});
  const [requestingPay, setRequestingPay] = useState<Record<string, boolean>>({});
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

            const contractors: ContractorRow[] = contractorGroups.map((group) => {
              const items = group.items || [];
              const totalAmount =
                group.total && group.total.length > 0
                  ? group.total[0].amount
                  : items.reduce((sum, it) => sum + it.unitPrice * it.requestAmount, 0);

              const totalGiven = items.reduce(
                (sum, it) => sum + it.unitPrice * it.madeAmount,
                0
              );

              const moneyTypeId =
                group.total && group.total.length > 0 ? group.total[0].moneyTypeId : 1;

              const restAmount = group.rest && group.rest.length > 0 ? group.rest[0].amount : 0;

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
                restAmount,
                materials,
                moneyTypeId,
                requestAmount: group.request?.amount || 0,
              };
            });

            return {
              id: req.requisitionId,
              sourceName: req.sourceToName || "-",
              requestedDate: req.createdDate || new Date().toISOString().split("T")[0],
              deliveryDate: req.deliveryDate,
              givenDate: req.deliveredDate,
              note: req.comment || undefined,
              contractors,
              total: req.total || [],
            } as SourceRow;
          } catch (e) {
            console.error(`Failed to load details for requisition ${req.requisitionId}`, e);
            return {
              id: req.requisitionId,
              sourceName: req.sourceToName || "-",
              requestedDate: req.createdDate || new Date().toISOString().split("T")[0],
              deliveryDate: req.deliveryDate,
              givenDate: req.deliveredDate,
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
      setError(e?.response?.data?.message || e.message || "Маълумотларни юклашда хатолик");
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async (
    requisitionId: number,
    sourceId: number,
    contractorKey: string,
    currentAmount: number
  ) => {
    const amount = requestAmounts[contractorKey] ?? currentAmount;

    try {
      setRequestingPay((prev) => ({ ...prev, [contractorKey]: true }));

      await payRequisition(requisitionId, amount, sourceId, []);

      toast({
        title: "Муваффақиятли",
        description: "Пул берилди",
      });

      setRequestAmounts((prev) => {
        const updated = { ...prev };
        delete updated[contractorKey];
        return updated;
      });
    } catch (e: any) {
      console.error("Failed to pay", e);
      toast({
        title: "Хатолик",
        description: e?.response?.data?.message || e.message || "Пул беришда хатолик",
        variant: "destructive",
      });
    } finally {
      setRequestingPay((prev) => ({ ...prev, [contractorKey]: false }));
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
    requestingPay,
    handlePay,
    refetch: loadData,
  };
};

