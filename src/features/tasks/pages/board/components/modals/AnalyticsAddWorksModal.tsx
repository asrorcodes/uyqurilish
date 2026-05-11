import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { TablePagination } from "@/components/common/table-pagination/components/table-pagination";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";
import { useAppToast } from "@/components/common/toast";
import { TruncatedTextWithTooltip } from "@/components/common/truncated-text-with-tooltip";
import {
  getFloorWorkSelections,
  updateFloorAmounts,
  type FloorWorkSelectionItem,
} from "../../api/boardApi";

interface AnalyticsAddWorksModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void | Promise<void>;
}

const PAGE_SIZE = 20;

export const AnalyticsAddWorksModal = ({
  open,
  onOpenChange,
  onSuccess,
}: AnalyticsAddWorksModalProps) => {
  const toast = useAppToast();
  const [items, setItems] = useState<FloorWorkSelectionItem[]>([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [amounts, setAmounts] = useState<Record<number, number>>({});

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [open, search]);

  useEffect(() => {
    if (!open) {
      setItems([]);
      setPage(0);
      setSize(PAGE_SIZE);
      setTotal(0);
      setSearch("");
      setDebouncedSearch("");
      setError(null);
      setSelectedIds(new Set());
      setAmounts({});
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    void getFloorWorkSelections({
      page,
      size,
      search: debouncedSearch,
    })
      .then((res) => {
        if (cancelled) return;
        setItems(res.data ?? []);
        setTotal(res.metadata?.total ?? res.data?.length ?? 0);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const err = e as { response?: { data?: { message?: string } } };
        const msg = err?.response?.data?.message || "Ишлар рўйхатини олишда хатолик";
        setError(msg);
        setItems([]);
        setTotal(0);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, page, size, debouncedSearch]);

  const selectedCount = selectedIds.size;

  const allOnPageSelected = useMemo(
    () => items.length > 0 && items.every((item) => selectedIds.has(item.id)),
    [items, selectedIds],
  );

  const toggleSelect = useCallback((item: FloorWorkSelectionItem) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) {
        next.delete(item.id);
        setAmounts((amountMap) => {
          const updated = { ...amountMap };
          delete updated[item.id];
          return updated;
        });
      } else {
        next.add(item.id);
        setAmounts((amountMap) =>
          amountMap[item.id] !== undefined
            ? amountMap
            : { ...amountMap, [item.id]: 0 },
        );
      }
      return next;
    });
  }, []);

  const toggleSelectAllOnPage = useCallback(() => {
    if (allOnPageSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        items.forEach((item) => next.delete(item.id));
        return next;
      });
      setAmounts((amountMap) => {
        const updated = { ...amountMap };
        items.forEach((item) => {
          delete updated[item.id];
        });
        return updated;
      });
      return;
    }

    setSelectedIds((prev) => {
      const next = new Set(prev);
      items.forEach((item) => next.add(item.id));
      return next;
    });
    setAmounts((amountMap) => {
      const updated = { ...amountMap };
      items.forEach((item) => {
        if (updated[item.id] === undefined) updated[item.id] = 0;
      });
      return updated;
    });
  }, [allOnPageSelected, items]);

  const handleSubmit = useCallback(async () => {
    if (selectedIds.size === 0) {
      toast.error("Хатолик", "Камида битта ишни танланг");
      return;
    }

    const payload = Array.from(selectedIds).map((id) => ({
      id,
      amount: amounts[id] ?? 0,
    }));

    if (payload.some((item) => item.amount <= 0)) {
      toast.error("Хатолик", "Танланган ишлар учун миқдор киритинг");
      return;
    }

    setSubmitting(true);
    try {
      await updateFloorAmounts(payload);
      toast.success("Муваффақиятли", "Ишлар қўшилди");
      onOpenChange(false);
      await onSuccess?.();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Ишларни қўшишда хатолик",
      );
    } finally {
      setSubmitting(false);
    }
  }, [amounts, onOpenChange, onSuccess, selectedIds, toast]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[95vw] !max-w-[1100px] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-gray-100 px-5 py-4 text-left">
          <DialogTitle className="text-base font-semibold text-gray-900">
            Ишлар қўшиш
          </DialogTitle>
          <p className="text-sm text-gray-500">
            Аналитика жадвалига қўшиш учун ишларни танланг
          </p>
        </DialogHeader>

        <div className="border-b border-gray-100 px-5 py-3">
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Қидириш..."
            className="h-9"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-auto px-5 py-3">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-500">
              <Loader2 className="mr-2 size-5 animate-spin" />
              Юкланмоқда…
            </div>
          ) : error ? (
            <div className="rounded-md border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500">
              Ишлар топилмади
            </div>
          ) : (
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="sticky top-0 z-10 w-10 bg-white pb-2">
                    <Checkbox
                      checked={allOnPageSelected}
                      onCheckedChange={toggleSelectAllOnPage}
                      aria-label="Жорий саҳифадаги барча ишларни танлаш"
                    />
                  </th>
                  <th className="sticky top-0 z-10 bg-white pb-2">Иш коди</th>
                  <th className="sticky top-0 z-10 bg-white pb-2">Иш номи</th>
                  <th className="sticky top-0 z-10 bg-white pb-2">Бирлик</th>
                  <th className="sticky top-0 z-10 bg-white pb-2 text-right">
                    Миқдор
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isSelected = selectedIds.has(item.id);
                  return (
                    <tr
                      key={item.id}
                      className="border-t border-gray-100 align-middle"
                    >
                      <td className="py-2.5">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleSelect(item)}
                          aria-label={`${item.workCode} ишини танлаш`}
                        />
                      </td>
                      <td className="max-w-[180px] py-2.5 pr-3">
                        <TruncatedTextWithTooltip
                          text={item.workCode}
                          className="block max-w-[160px] font-mono text-xs text-[#1e3a8a]"
                          side="top"
                        />
                      </td>
                      <td className="max-w-[320px] py-2.5 pr-3 text-gray-800">
                        <TruncatedTextWithTooltip
                          text={item.workType}
                          className="block max-w-[300px]"
                          side="top"
                        />
                      </td>
                      <td className="py-2.5 pr-3 text-gray-600">{item.unit}</td>
                      <td className="py-2.5 text-right">
                        <FormattedNumberInput
                          value={amounts[item.id] ?? 0}
                          onChange={(value) =>
                            setAmounts((prev) => ({
                              ...prev,
                              [item.id]: value,
                            }))
                          }
                          className="ml-auto h-9 w-full max-w-[140px] text-right"
                          allowDecimals
                          emptyWhenZero
                          allowNegative={false}
                          placeholder="0"
                          disabled={!isSelected || submitting}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="border-t border-gray-100 px-5 py-3">
          <TablePagination
            page={page}
            size={size}
            total={total}
            onPageChange={setPage}
            onSizeChange={setSize}
            sizeOptions={[10, 20, 50]}
          />
        </div>

        <DialogFooter className="border-t border-gray-100 px-5 py-4 sm:justify-between">
          <span className="text-sm text-gray-500">
            {selectedCount > 0 ? `${selectedCount} та иш танланди` : "Иш танланмади"}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Бекор қилиш
            </Button>
            <Button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={submitting || selectedCount === 0}
              className="bg-[#1e3a8a] hover:bg-[#1d3380] text-white"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Қўшилмоқда…
                </>
              ) : (
                "Қўшиш"
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AnalyticsAddWorksModal;
