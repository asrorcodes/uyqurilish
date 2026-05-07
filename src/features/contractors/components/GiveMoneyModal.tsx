import { useState, useEffect, useRef } from "react";
import { Loader2, Wallet } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";
import { useAppToast } from "@/components/common/toast";
import {
  getCounterPartyRequisitionsSelections,
  postCounterPartyRequisitionsPay,
} from "../api/contractorsApi";
import type { CounterPartyRequisitionItem } from "../api/contractorsApi";

function formatUzs(value: number | null | undefined) {
  const n = value ?? 0;
  return `${Number(n).toLocaleString("en-US")}`;
}

export interface GiveMoneyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Kontragent ID (GET .../counterparties/:id/requisitions/selections uchun) */
  contractorId: number;
  contractorName: string;
  /** Tanlangan requisition ID lari (checkbox bilan belgilangan) */
  selectedRequisitionIds: number[];
  onSuccess?: () => void;
}

export const GiveMoneyModal = ({
  open,
  onOpenChange,
  contractorId,
  contractorName,
  selectedRequisitionIds,
  onSuccess,
}: GiveMoneyModalProps) => {
  const toast = useAppToast();
  const [items, setItems] = useState<CounterPartyRequisitionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [amounts, setAmounts] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [counterPartyIdFromApi, setCounterPartyIdFromApi] = useState<
    number | null
  >(null);
  const lastFetchedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open || selectedRequisitionIds.length === 0) {
      setItems([]);
      setAmounts({});
      setCounterPartyIdFromApi(null);
      lastFetchedRef.current = null;
      return;
    }
    const idsKey = selectedRequisitionIds
      .slice()
      .sort((a, b) => a - b)
      .join(",");
    const cacheKey = `${contractorId}-${idsKey}`;
    if (lastFetchedRef.current === cacheKey) {
      return;
    }
    lastFetchedRef.current = cacheKey;
    setLoading(true);
    getCounterPartyRequisitionsSelections(
      contractorId,
      selectedRequisitionIds,
      { page: 0, size: 100 },
    )
      .then((res) => {
        const list = res.data || [];
        setItems(list);
        const otherId = res.metadata?.other?.id;
        if (otherId != null) setCounterPartyIdFromApi(Number(otherId));
        const initial: Record<number, number> = {};
        list.forEach((row) => {
          const rest = row.rest ?? 0;
          initial[row.id] = rest > 0 ? rest : 0;
        });
        setAmounts(initial);
      })
      .catch((err) => {
        console.error(err);
        toast.error("Хатолик", "Маълумотларни юклашда хатолик");
        setItems([]);
        setAmounts({});
        lastFetchedRef.current = null;
      })
      .finally(() => setLoading(false));
  }, [open, contractorId, selectedRequisitionIds]);

  const updateAmount = (requisitionId: number, value: number) => {
    setAmounts((prev) => ({ ...prev, [requisitionId]: value }));
  };

  const totalAmount = Object.values(amounts).reduce((s, a) => s + (a || 0), 0);

  const handleSubmit = async () => {
    const withAmount = items.filter((r) => (amounts[r.id] ?? 0) > 0);
    if (withAmount.length === 0) {
      toast.error(
        "Хатолик",
        "Кам деганда бир қатор учун берилаётган миқдорни киритинг",
      );
      return;
    }
    const payCounterPartyId = counterPartyIdFromApi ?? contractorId;
    if (!payCounterPartyId) {
      toast.error("Хатолик", "Контрагент ID топилмади");
      return;
    }
    setSubmitting(true);
    try {
      await postCounterPartyRequisitionsPay({
        counterPartyId: payCounterPartyId,
        items: withAmount.map((r) => ({
          id: r.id,
          madeAmount: amounts[r.id] ?? 0,
        })),
      });
      toast.success("Муваффақиятли", "Пул тақсимланди");
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      const message =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { message?: string } } })?.response
              ?.data?.message
          : undefined;
      toast.error("Хатолик", (message as string) || "Пул беришда хатолик");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      setAmounts({});
      setItems([]);
      setCounterPartyIdFromApi(null);
      lastFetchedRef.current = null;
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0 gap-0 sm:rounded-xl">
        <DialogHeader className="px-6 pr-12 pt-6 pb-4 border-b bg-gradient-to-r from-emerald-500/5 to-transparent">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold text-gray-900">
                Pul berish — {contractorName}
              </DialogTitle>
              <p className="text-sm text-gray-500 mt-0.5">
                Tanlangan buyurtmalar bo‘yicha to‘lov miqdorini kiriting
              </p>
            </div>
          </div>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-1 items-center justify-center py-16 px-6">
            <div className="flex flex-col items-center gap-4 rounded-xl border border-gray-200 bg-gray-50/80 px-8 py-10">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
              <span className="text-gray-600 font-medium">
                Маълумотлар юкланмоқда...
              </span>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <div className="rounded-xl border border-gray-200 overflow-hidden shadow-sm">
              <table className="w-full">
                <thead className="sticky top-0 z-10 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider w-12">
                      Nº
                    </th>
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Sana
                    </th>
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Obyekt
                    </th>
                    <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Jami
                    </th>
                    <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      To&apos;langan
                    </th>
                    <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Qoldiq
                    </th>
                    <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[160px]">
                      Berilayotgan miqdor
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {items.map((row, index) => (
                    <tr
                      key={row.id}
                      className="hover:bg-gray-50/80 transition-colors"
                    >
                      <td className="px-4 py-3.5 text-sm font-medium text-gray-900 tabular-nums">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-gray-700">
                        {row.deliveryDate || "-"}
                      </td>
                      <td
                        className="px-4 py-3.5 text-sm text-gray-700 truncate max-w-[180px]"
                        title={row.source}
                      >
                        {row.source || "-"}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-right text-gray-700 tabular-nums">
                        {formatUzs(row.total)}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-right text-gray-700 tabular-nums">
                        {formatUzs(row.madeTotal)}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-right tabular-nums">
                        <span
                          className={
                            row.rest > 0
                              ? "text-red-600 font-medium"
                              : "text-gray-700"
                          }
                        >
                          {formatUzs(row.rest)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <FormattedNumberInput
                          value={amounts[row.id] ?? 0}
                          onChange={(value) => updateAmount(row.id, value)}
                          className="w-full min-w-[120px] max-w-[180px] h-9 ml-auto text-right rounded-lg border border-gray-300 bg-white px-3 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                          allowDecimals={true}
                          emptyWhenZero={true}
                          allowNegative={false}
                          placeholder="0"
                          disabled={row.rest === 0}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-t bg-gray-50/50">
          <div className="text-sm text-gray-600">
            Jami berilayotgan:{" "}
            <span className="font-semibold text-gray-900 tabular-nums">
              {totalAmount.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => handleClose(false)}
              disabled={submitting}
              className="min-w-[100px]"
            >
              Bekor qilish
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting || totalAmount === 0}
              className="min-w-[120px] bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Yuborilmoqda...
                </>
              ) : (
                "Pul berish"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
