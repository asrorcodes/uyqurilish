import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAppToast } from "@/components/common/toast";
import {
  getRequestMoneyDetails,
  payRequestMoneyDetails,
  type RequestMoneyPayItem,
  type RequestMoneyDetailItem,
  type RequestMoneyDetailType,
  type RequestMoneyDetailItemWorkOrder,
} from "../api/requestMoneyApi";
import { formatPhoneDisplay } from "@/features/employees/utils/employeeUtils";
import { TruncatedTextWithTooltip } from "@/components/common/truncated-text-with-tooltip";
import FormattedNumberInput from "@/components/common/formatted-number-input";

/**
 * RequestMoneyDetailModal
 *
 * Бирта пул сўрови ичидаги барча позициялар (иш буйруқлари ёки контрагентлар)
 * бўйича деталлашган маълумотларни ва тўланадиган суммаларни бошқаради.
 *
 * Асосий вазифалар:
 * - бекенддан деталларини олиш (`getRequestMoneyDetails`);
 * - ҳар бир item учун "бериладиган сумма"ни киритиш;
 * - киритилган тўловларни бекендга сақлаш (`payRequestMoneyDetails`).
 */

function isWorkOrderItem(
  item: RequestMoneyDetailItem,
): item is RequestMoneyDetailItemWorkOrder {
  return "username" in item;
}

interface RequestMoneyDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestMoneyId: number | null;
  onSuccess?: () => void;
  disableSave?: boolean;
  /** Тасдиқланди/Архивланди: изоҳ майдони фақат кўриш */
  readOnlyComment?: boolean;
  /** FOREMAN: PENDING колонкасидан очилганда тўлов maydonlarini butunlay yashirish */
  hidePayments?: boolean;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-US").format(value);

export const RequestMoneyDetailModal = ({
  open,
  onOpenChange,
  requestMoneyId,
  onSuccess,
  disableSave = false,
  readOnlyComment = false,
  hidePayments = false,
}: RequestMoneyDetailModalProps) => {
  const toast = useAppToast();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<RequestMoneyDetailItem[]>([]);
  const [detailType, setDetailType] = useState<RequestMoneyDetailType | null>(
    null,
  );
  const [requestComment, setRequestComment] = useState<string | null>(null);
  const [payments, setPayments] = useState<Record<number, number>>({});
  const [payComment, setPayComment] = useState("");
  const [madeComment, setMadeComment] = useState("");
  const [saving, setSaving] = useState(false);

  // Модал очилганда – деталларини API орқали юклаб оламиз,
  // ёпилганда эса локал ҳолатни тозалаймиз.
  useEffect(() => {
    if (open && requestMoneyId) {
      const fetchDetails = async () => {
        setLoading(true);
        try {
          const response = await getRequestMoneyDetails(requestMoneyId);
          setMadeComment(response.data.madeComment || "");
          const loadedItems = response.data?.items ?? [];
          const type = response.data?.type ?? null;
          setItems(loadedItems);
          setDetailType(type);
          setRequestComment(response.data?.requestComment ?? null);
          const initialPayments: Record<number, number> = {};
          loadedItems.forEach((item) => {
            const req = item.requestAmount ?? 0;
            if (req > 0) {
              initialPayments[item.id] = req;
            }
          });
          setPayments(initialPayments);
        } catch (error: unknown) {
          const err = error as {
            response?: { data?: { message?: string } };
            message?: string;
          };
          console.error("Error fetching request money details:", error);
          toast.error(
            "Хатолик",
            err?.response?.data?.message || "Маълумот юклашда хатолик",
          );
          setItems([]);
          setDetailType(null);
        } finally {
          setLoading(false);
        }
      };
      fetchDetails();
    } else {
      setItems([]);
      setDetailType(null);
      setRequestComment(null);
      setPayments({});
      setPayComment("");
    }
  }, [open, requestMoneyId]);

  // Input'dan келган қийматни фақат рақамларга тозалаш ва state'га ёзиш
  const handlePaymentChange = (itemId: number, value: number) => {
    if (!value) {
      setPayments((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
      return;
    }
    setPayments((prev) => ({ ...prev, [itemId]: value }));
  };

  // "Сақлаш" тугмаси: тўланадиган позицияларни тайёрлаб, API'га юборади
  const handleSavePayments = async () => {
    if (!requestMoneyId) return;

    const commentTrimmed = payComment.trim();
    const payItems: RequestMoneyPayItem[] = items
      .map((item) => ({
        sourceId: item.id,
        amount: payments[item.id] ?? 0,
        ...(commentTrimmed ? { comment: commentTrimmed } : {}),
      }))
      .filter((item) => item.amount > 0);

    if (payItems.length === 0) {
      toast.error("Хатолик", "Тўлов суммаларини киритинг");
      return;
    }

    try {
      setSaving(true);
      await payRequestMoneyDetails(requestMoneyId, payItems);
      toast.success("Муваффақиятли", "Тўловлар сақланди");
      if (onSuccess) {
        onSuccess();
      }
      onOpenChange(false);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      console.error("Error paying request money details:", error);
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Тўловларни сақлашда хатолик",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Пул сўрови деталлари
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Юкланмоқда...</p>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex items-center justify-center py-20">
              <p className="text-gray-500">Маълумот топилмади</p>
            </div>
          ) : (
            <>
              <div className="border rounded-lg overflow-x-auto overflow-y-hidden">
                <table className="w-full min-w-[900px] table-fixed">
                  <thead className="bg-[#635bff] text-white">
                    <tr>
                      {detailType === "WORK_ORDER" ? (
                        <>
                          <th className="w-[150px] ps-2 py-1 text-left text-sm font-semibold">
                            МАСЪУЛ ШАХС
                          </th>
                          <th className="w-auto py-1 text-left text-sm font-semibold">
                            ИШ НОМИ
                          </th>
                        </>
                      ) : (
                        <th className="w-auto py-1 text-left text-sm font-semibold">
                          НОМИ
                        </th>
                      )}
                      <th className="w-[140px] py-1 text-center text-sm font-semibold">
                        УМУМИЙ СУММА
                      </th>
                      <th className="w-[130px] py-1 text-center text-sm font-semibold">
                        БЕРИЛГАН ПУЛ
                      </th>
                      <th className="w-[130px] py-1 text-center text-sm font-semibold">
                        ҚОЛГАН ПУЛ
                      </th>
                      <th className="w-[140px] py-1 text-center text-sm font-semibold">
                        СЎРАЛАЁТГАН СУММА
                      </th>
                      {!hidePayments && (
                        <th className="w-[160px] py-1 pe-2 text-center text-sm font-semibold">
                          БЕРИЛАДИГАН СУММА{" "}
                          <label className="text-red-500">*</label>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y bg-gray-50">
                    {items.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-100">
                        {detailType === "WORK_ORDER" &&
                        isWorkOrderItem(item) ? (
                          <>
                            <td className="ps-2 py-1">
                              <div>
                                <div className="font-medium text-gray-900">
                                  {item.username}
                                </div>
                                <div className="text-sm text-gray-500 mt-1">
                                  {formatPhoneDisplay(item.phoneNumber).replace(
                                    "+998 ",
                                    "",
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-1 text-gray-900 max-w-0">
                              {item.workType ? (
                                <TruncatedTextWithTooltip
                                  text={item.workType}
                                  className="block truncate w-full"
                                  side="top"
                                />
                              ) : (
                                "—"
                              )}
                            </td>
                          </>
                        ) : (
                          <td className="py-1 text-gray-900 max-w-0">
                            {"name" in item && item.name ? (
                              <TruncatedTextWithTooltip
                                text={item.name}
                                className="block truncate w-full"
                                side="top"
                              />
                            ) : (
                              "—"
                            )}
                          </td>
                        )}
                        <td className="py-1 text-center text-gray-900">
                          {formatCurrency(item.totalAmount)}
                        </td>
                        <td className="py-1 text-center text-gray-900">
                          {formatCurrency(item.madeAmount ?? 0)}
                        </td>
                        <td className="py-1 text-center text-red-600 font-semibold">
                          {formatCurrency(item.restAmount)}
                        </td>
                        <td className="py-1 text-center text-gray-900">
                          {formatCurrency(item.requestAmount)}
                        </td>
                        {!hidePayments && (
                          <td className="py-1 pe-2 text-right text-gray-900">
                            <FormattedNumberInput
                              disabled={disableSave}
                              className={`w-32 border rounded px-2 py-1 text-sm text-right ${
                                disableSave
                                  ? "bg-gray-100 text-gray-500 cursor-not-allowed"
                                  : ""
                              }`}
                              value={payments[item.id]}
                              onChange={(val) =>
                                handlePaymentChange(item.id, val)
                              }
                              allowDecimals={false}
                              emptyWhenZero={true}
                              allowNegative={false}
                            />
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {requestComment ? (
          <p className="text-sm text-gray-600">Изоҳ: {requestComment}</p>
        ) : null}

        {!loading &&
          items.length > 0 &&
          (() => {
            const withComment = items.filter(
              (item) =>
                item.madeComment != null &&
                String(item.madeComment).trim() !== "",
            );
            if (withComment.length === 0) return null;
            return (
              <div className="w-full pt-4 border-t mt-2">
                <div className="rounded-lg border border-amber-200 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/30 p-4">
                  <div className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-2">
                    Берилган пул изоҳи
                  </div>
                  <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                    <div className="flex flex-col gap-0.5">
                      <p className="whitespace-pre-wrap break-words">
                        {madeComment}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

        <div className="pt-4 border-t space-y-3">
          {!readOnlyComment && !hidePayments && (
            <div className="w-full">
              <label
                htmlFor="pay-comment"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                Тўлов изоҳи (ихтиёрий)
              </label>
              <textarea
                id="pay-comment"
                value={payComment}
                onChange={(e) => setPayComment(e.target.value)}
                placeholder="Пул бериш бўйича изоҳ..."
                rows={2}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#635bff] focus:border-transparent"
              />
            </div>
          )}
          {!readOnlyComment && !hidePayments && (
            <div className="flex justify-between items-center">
              <div className="text-xs text-gray-500 pl-1">
                Бериладиган сумма киритилган қаторлар бўйича тўлов амалга
                оширилади.
              </div>
              <Button
                variant="default"
                onClick={handleSavePayments}
                disabled={
                  saving ||
                  items.length === 0 ||
                  disableSave ||
                  Object.values(payments).every((v) => v === 0)
                }
                className="flex items-center text-white gap-2 bg-[#635bff] hover:bg-[#5548d9]"
              >
                Сақлаш
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
