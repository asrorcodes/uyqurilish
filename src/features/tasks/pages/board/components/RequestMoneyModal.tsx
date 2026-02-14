import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import { getWorkOrder, type WorkOrderDetail } from "../api/boardApi";
import { requestMoneyForSelectedWorks } from "../api/boardApi";
import { useAppToast } from "@/components/common/Toast";
import { Loader2 } from "lucide-react";
import type { BoardWorkItem } from "../types";

interface RequestMoneyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedWorks: BoardWorkItem[];
  onSuccess?: () => void;
}

interface WorkOrderWithAmount extends WorkOrderDetail {
  requestedAmount: number;
}

export const RequestMoneyModal = ({
  open,
  onOpenChange,
  selectedWorks,
  onSuccess,
}: RequestMoneyModalProps) => {
  const toast = useAppToast();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [workOrders, setWorkOrders] = useState<WorkOrderWithAmount[]>([]);
  const [comment, setComment] = useState<string>("");

  // Create a stable reference for selected works IDs
  const selectedWorksIds = useMemo(
    () =>
      selectedWorks
        .map((w) => w.id)
        .sort()
        .join(","),
    [selectedWorks],
  );

  // Fetch work order details for selected works
  useEffect(() => {
    if (open && selectedWorks.length > 0) {
      const fetchWorkOrders = async () => {
        setLoading(true);
        try {
          const orders = await Promise.all(
            selectedWorks.map(async (work) => {
              // CREATED status uchun getWorkOrder ishlamaydi, shuning uchun faqat basic info qaytaramiz
              if (work.status === "CREATED") {
                const remainAmount = work.amount * work.unitPrice;
                return {
                  id: work.id,
                  buildingName: work.buildingName || "",
                  buildingSection: work.buildingSectionName || "",
                  workCategory: work.categoryName || "",
                  workType: work.workType,
                  workCode: work.workCode || "",
                  unit: work.unit,
                  amount: work.amount,
                  unitPrice: work.unitPrice,
                  bossName: work.bossName || "",
                  bossId: 0,
                  start: work.start || "",
                  end: work.end || "",
                  prePaymentAmount: 0,
                  remainAmount: remainAmount,
                  requiredWorkId: work.requiredWorkId,
                  requisitionId: undefined,
                  files: [],
                  requestedAmount: remainAmount,
                } as WorkOrderWithAmount;
              }

              // IN_PROGRESS va FINISHED uchun getWorkOrder chaqiramiz
              try {
                const detail = await getWorkOrder(work.id);
                return {
                  ...detail,
                  requestedAmount: detail.remainAmount || 0,
                };
              } catch (error) {
                console.error(`Error fetching work order ${work.id}:`, error);
                // Return basic info if API fails
                const remainAmount = work.amount * work.unitPrice;
                return {
                  id: work.id,
                  buildingName: work.buildingName || "",
                  buildingSection: work.buildingSectionName || "",
                  workCategory: work.categoryName || "",
                  workType: work.workType,
                  workCode: work.workCode || "",
                  unit: work.unit,
                  amount: work.amount,
                  unitPrice: work.unitPrice,
                  bossName: work.bossName || "",
                  bossId: 0,
                  start: work.start || "",
                  end: work.end || "",
                  prePaymentAmount: 0,
                  remainAmount: remainAmount,
                  requiredWorkId: work.requiredWorkId,
                  requisitionId: undefined,
                  files: [],
                  requestedAmount: remainAmount,
                } as WorkOrderWithAmount;
              }
            }),
          );
          // Faqat remainAmount > 0 bo'lgan ishlarni ko'rsatish (100% to'lanmaganlar)
          const filteredOrders = orders.filter(
            (order) => (order.remainAmount || 0) > 0,
          );
          setWorkOrders(filteredOrders);
        } catch (error) {
          console.error("Error fetching work orders:", error);
          toast.error("Xatolik", "Ишлар маълумотларини юклаб бўлмади");
        } finally {
          setLoading(false);
        }
      };

      fetchWorkOrders();
    } else {
      setWorkOrders([]);
      setComment("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectedWorksIds]);

  // Update requested amount for a work
  const updateRequestedAmount = (workId: number, amount: number) => {
    setWorkOrders((prev) =>
      prev.map((order) =>
        order.id === workId ? { ...order, requestedAmount: amount } : order,
      ),
    );
  };

  // Format number helper
  const formatNumber = (value: number | null | undefined): string => {
    if (value === null || value === undefined || isNaN(value)) {
      return "0";
    }
    const num = Number(value);
    return num.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  };

  // Handle submit
  const handleSubmit = async () => {
    // Validate: at least one work should have requested amount > 0
    const hasAnyRequest = workOrders.some((order) => order.requestedAmount > 0);
    if (!hasAnyRequest) {
      toast.error("Xatolik", "Кам деганда бир иш учун пул миқдорини киритинг");
      return;
    }

    setSubmitting(true);
    try {
      const requests = workOrders
        .filter((order) => order.requestedAmount > 0)
        .map((order) => ({
          id: order.id,
          amount: order.requestedAmount,
          comment: comment.trim() || undefined,
        }));

      await requestMoneyForSelectedWorks(requests);
      toast.success("Muvaffaqiyatli", "Пул сўрови муваффақиятли юборилди");
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      console.error("Error requesting money:", error);
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Пул сўровини юборишда хатолик",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Calculate total requested amount
  const totalRequested = useMemo(() => {
    return workOrders.reduce((sum, order) => sum + order.requestedAmount, 0);
  }, [workOrders]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl">Пул сўраш</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="py-12 text-center text-gray-500 text-lg">
            <Loader2 className="h-6 w-6 animate-spin inline-block mr-2" />
            Юкланмоқда...
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {/* Table */}
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                        Масъул шахс
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                        Иш номи
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">
                        Берилган пул
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">
                        Қолган пул
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">
                        Сўралаётган сумма
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {workOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {order.bossName || "-"}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {order.workType || "-"}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-gray-900">
                          {formatNumber(order.prePaymentAmount)} сўм
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-gray-900">
                          {formatNumber(order.remainAmount)} сўм
                        </td>
                        <td className="px-4 py-3 text-right">
                          <FormattedNumberInput
                            value={
                              order.requestedAmount != null
                                ? Number(
                                    order.requestedAmount
                                      .toLocaleString("en-US", {
                                        minimumFractionDigits: 0,
                                        maximumFractionDigits: 0,
                                      })
                                      .replace(/,/g, ""),
                                  )
                                : order.requestedAmount
                            }
                            onChange={(value) =>
                              updateRequestedAmount(order.id, value)
                            }
                            className="w-32 h-9 text-right border border-gray-300"
                            allowDecimals={false}
                            emptyWhenZero={true}
                            placeholder="0"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Comment section */}
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Изоҳ
              </label>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Изоҳ ёзинг..."
                className="min-h-[100px] text-sm"
              />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end items-center gap-3 pt-4 border-t mt-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting || loading}
          >
            Бекор қилиш
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || loading || totalRequested === 0}
            className="bg-[#635bff] hover:bg-[#5548d9] text-white"
          >
            {submitting ? "Юборилмоқда..." : "Юбориш"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
