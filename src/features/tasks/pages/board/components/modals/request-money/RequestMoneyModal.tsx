/**
 * Танланган ишлар учун пул сўраш модали.
 * Modal ochilganda GET /works/boards/orders/selections/requests?ids=... чақирилади.
 * Jadval: БЕРИЛГАН ПУЛ (made), ҚОЛГАН СУММА (rest), Жами (amount), СЎРАЛАЁТГАН СУММА (editable).
 */
import { useState, useCallback, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAppToast } from "@/components/common/Toast";
import {
  requestMoneyForSelectedWorks,
  getSelectionsRequests,
  type SelectionRequestItem,
} from "./api";
import type { BoardWorkItem } from "./types";
import { TruncatedTextWithTooltip } from "@/components/common/TruncatedTextWithTooltip";

export interface RequestMoneyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedWorks: BoardWorkItem[];
  onSuccess?: () => void;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-US").format(value);

export const RequestMoneyModal = ({
  open,
  onOpenChange,
  selectedWorks,
  onSuccess,
}: RequestMoneyModalProps) => {
  const toast = useAppToast();
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [details, setDetails] = useState<SelectionRequestItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [requestAmounts, setRequestAmounts] = useState<Record<number, number>>(
    {},
  );

  // Modal ochilganda GET /works/boards/orders/selections/requests?ids=...
  const idsKey =
    open && selectedWorks.length > 0
      ? selectedWorks.map((w) => w.id).join(",")
      : "";
  useEffect(() => {
    if (!idsKey) {
      setDetails([]);
      return;
    }
    let cancelled = false;
    const ids = idsKey.split(",").map(Number).filter(Boolean);
    setLoading(true);
    setDetails([]);
    setRequestAmounts({});
    getSelectionsRequests(ids)
      .then((list) => {
        if (cancelled) return;
        setDetails(list);
        const amounts: Record<number, number> = {};
        list.forEach((item) => {
          if (item.id != null) {
            amounts[item.id] = item.rest ?? 0;
          }
        });
        setRequestAmounts(amounts);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const e = err as { response?: { data?: { message?: string } } };
          toast.error(
            "Хатолик",
            e?.response?.data?.message ?? "Маълумот юклашда хатолик",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // idsKey ga bog'liq — toast dependency da qo'yilmasa loop bo'lmaydi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  const handleSubmit = useCallback(async () => {
    if (details.length === 0) return;

    const payload = details
      .map((d) => {
        const amount = requestAmounts[d.id] ?? 0;
        return {
          id: d.id,
          amount,
          comment: comment.trim() || undefined,
        };
      })
      .filter((item) => item.amount > 0);

    if (payload.length === 0) {
      toast.error("Хатолик", "Камida бирта иш учун сумма киритинг");
      return;
    }

    setSubmitting(true);
    try {
      await requestMoneyForSelectedWorks(payload);
      toast.success("Муваффақиятли", "Пул сўрови юборилди");
      onOpenChange(false);
      setComment("");
      setRequestAmounts({});
      onSuccess?.();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(
        "Хатолик",
        e?.response?.data?.message ?? "Пул сўрови юборишда хатолик",
      );
    } finally {
      setSubmitting(false);
    }
  }, [details, requestAmounts, comment, toast, onOpenChange, onSuccess]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col"
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Пул сўраш
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          {selectedWorks.length === 0 ? (
            <div className="flex items-center justify-center py-20">
              <p className="text-gray-500">Танланган ишлар йўқ</p>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#635bff] mx-auto mb-4" />
                <p className="text-gray-600">Юкланмоқда...</p>
              </div>
            </div>
          ) : (
            <>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold">
                        МАСУЛ ШАХС
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">
                        ИШ НОМИ
                      </th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">
                        БЕРИЛГАН ПУЛ
                      </th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">
                        ҚОЛГАН СУММА(сўм)
                      </th>
                     
                      <th className="px-4 py-3 text-right text-sm font-semibold">
                        СЎРАЛАЁТГАН СУММА(сўм)
                      </th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">
                        Жами
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y bg-gray-50">
                    {details.map((d) => (
                      <tr key={d.id} className="hover:bg-gray-100">
                        <td className="px-4 py-3 font-medium text-gray-900">
                          {d.fullName || "—"}
                        </td>
                        <td className="px-4 py-3 text-gray-900">
                          {d.workType ? (
                            <TruncatedTextWithTooltip
                              text={d.workType}
                              maxLength={10}
                              className="block max-w-xs"
                              side="top"
                            />
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-900">
                          {formatCurrency(d.made ?? 0)}
                        </td>
                        <td className="px-4 py-3 text-right text-red-600 font-semibold">
                          {formatCurrency(d.rest ?? 0)}
                        </td>
                      
                        <td className="px-4 py-3 text-right">
                          <input
                            type="text"
                            inputMode="numeric"
                            className="w-full max-w-[160px] rounded-md border border-gray-300 px-2 py-1 text-sm text-right focus:outline-none focus:ring-2 focus:ring-[#635bff]"
                            value={
                              requestAmounts[d.id] != null &&
                              requestAmounts[d.id] !== 0
                                ? formatCurrency(requestAmounts[d.id])
                                : ""
                            }
                            onChange={(e) => {
                              const digitsOnly = e.target.value.replace(
                                /\D/g,
                                "",
                              );
                              if (!digitsOnly) {
                                setRequestAmounts((prev) => ({
                                  ...prev,
                                  [d.id]: 0,
                                }));
                                return;
                              }
                              const parsed = Number(digitsOnly);
                              if (Number.isNaN(parsed)) return;
                              const max = d.rest ?? undefined;
                              const nextValue =
                                max != null ? Math.min(parsed, max) : parsed;
                              setRequestAmounts((prev) => ({
                                ...prev,
                                [d.id]: nextValue,
                              }));
                            }}
                            placeholder="0"
                          />
                        </td>
                        <td className="px-4 py-3 text-right text-gray-900">
                          {formatCurrency(d.amount ?? 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Изоҳ
                </label>
                <textarea
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm min-h-[80px]"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Изоҳ ёзинг..."
                />
              </div>
            </>
          )}
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-xs text-gray-500 pl-1">
            Танланган ишлар бўйича пул сўрови юборилади. Изоҳ ихтиёрий.
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Бекор қилиш
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || loading || details.length === 0}
              className="bg-[#635bff] hover:bg-[#5548d9] text-white"
            >
              {submitting ? "Юборилмоқда..." : "Юбориш"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
