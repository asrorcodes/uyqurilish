import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { X, RotateCcw } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";

interface FilterOption {
  id: number;
  name: string;
  value: string;
}

interface RequestItem {
  id?: number;
  resourceTypeId?: number;
  resourceId?: number;
  materialType?: string;
  name?: string;
  resourceTypeName?: string;
  code?: string;
  resourceCode?: string;
  unit?: string;
  unitCode?: string;
  available?: number;
  amount?: number;
  planAmount?: number;
  usedAmount?: number;
  progressAmount?: number;
  pendingAmount?: number;
  planRestAmount?: number;
}

interface ResourceRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  itemLabel: string; // "Материал" or "Инструмент"

  // Source
  requestSource: string;
  onSourceChange: (value: string) => void;
  buildingOptions: FilterOption[];
  /** Manba avtomatik tanlangan bo'lsa (masalan, kartochkadan) — tanlash yashiriladi */
  hideSourceSelect?: boolean;
  sourceLabel?: string;

  // Request data
  requestItems: RequestItem[];
  requestQty: Record<number, number>;
  onQtyChange: (key: number, value: number) => void;
  requestLoading: boolean;
  requestError: string | null;

  // Form fields
  requestNote: string;
  onNoteChange: (value: string) => void;
  requestDate: string;
  onDateChange: (value: string) => void;

  // Submit
  onSubmit: () => Promise<void>;
  submitLoading: boolean;
  selectedCount: number;
}

export const ResourceRequestDialog = memo(
  ({
    open,
    onOpenChange,
    title,
    description,
    itemLabel,
    requestSource,
    onSourceChange,
    buildingOptions,
    hideSourceSelect = false,
    sourceLabel,
    requestItems,
    requestQty,
    onQtyChange,
    requestLoading,
    requestError,
    requestNote,
    onNoteChange,
    requestDate,
    onDateChange,
    onSubmit,
    submitLoading,
    selectedCount: _selectedCount,
  }: ResourceRequestDialogProps) => {
    const [step, setStep] = useState<1 | 2>(1);

    useEffect(() => {
      if (open) {
        setStep(1);
      }
    }, [open]);

    useEffect(() => {
      if (open && requestItems.length > 0) {
        requestItems.forEach((item) => {
          const key = Number(
            item.id ?? item.resourceTypeId ?? item.resourceId ?? 0,
          );

          if (requestQty[key] === undefined) {
            const defaultQty = Math.max(0, item.planRestAmount ?? 0);
            onQtyChange(key, defaultQty);
          }
        });
      }
    }, [open, requestItems]);

    const handleQtyChange = useCallback(
      (key: number) => (value: number) => {
        onQtyChange(key, Math.max(0, value));
      },
      [onQtyChange],
    );

    const handleClearAll = useCallback(() => {
      requestItems.forEach((item) => {
        const key = Number(
          item.id ?? item.resourceTypeId ?? item.resourceId ?? 0,
        );
        onQtyChange(key, 0);
      });
    }, [requestItems, onQtyChange]);

    const handleSubmit = useCallback(async () => {
      await onSubmit();
    }, [onSubmit]);

    const handleClose = useCallback(
      (open: boolean) => {
        onOpenChange(open);
      },
      [onOpenChange],
    );

    // Get today's date in YYYY-MM-DD format
    const getTodayDate = useCallback(() => {
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, "0");
      const day = String(today.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }, []);

    // Validation: Check if all required fields are filled
    const isFormValid = useMemo(() => {
      // Check if source is selected
      if (!requestSource) return false;

      // Check if there are any items
      if (requestItems.length === 0) return false;

      // Сўралаётган миқдор: kamida bitta qator uchun 0 dan katta son bo'lishi shart
      const someItemHasQuantity = requestItems.some((item) => {
        const key = Number(
          item.id ?? item.resourceTypeId ?? item.resourceId ?? 0,
        );
        const qty = requestQty[key] ?? 0;
        return typeof qty === "number" && qty > 0;
      });
      if (!someItemHasQuantity) return false;

      return true;
    }, [requestSource, requestItems, requestQty]);

    const renderTableRows = useMemo(() => {
      if (requestLoading) {
        return (
          <tr>
            <td className="px-4 py-6 text-center text-gray-500" colSpan={4}>
              Юкланмоқда...
            </td>
          </tr>
        );
      }

      if (requestError && !requestLoading) {
        return (
          <tr>
            <td className="px-4 py-6 text-center text-red-600" colSpan={4}>
              {requestError}
            </td>
          </tr>
        );
      }

      if (requestItems.length === 0) {
        return (
          <tr>
            <td className="px-4 py-6 text-center text-gray-500" colSpan={4}>
              {itemLabel} танланмаган
            </td>
          </tr>
        );
      }

      return requestItems.map((item) => {
        const key = Number(
          item.id ?? item.resourceTypeId ?? item.resourceId ?? 0,
        );
        const name =
          item.materialType || item.name || item.resourceTypeName || "—";
        const unit = item.unit || item.unitCode || "";
        const code = item.code || item.resourceCode || "";
        const give = item.usedAmount || 0;
        const totalPlan = item.planAmount || 0;
        const restPlan = item.planRestAmount ?? 0;
        const available = item.available ?? item.amount ?? 0;
        const rawQty =
          requestQty[key] !== undefined ? requestQty[key] : item.planRestAmount;
        const currentQty = Math.max(0, rawQty ?? 0);

        if (step === 2 && currentQty === 0) {
          return null;
        }

        // Slice name if too long (max 40 characters)
        const displayName = name.length > 40 ? `${name.slice(0, 40)}...` : name;

        return (
          <tr key={`${key}-${code}`} className="border-t">
            <td className="px-1 py-1">
              <div
                className={`font-medium ${currentQty == 0 && "text-red-500"}`}
                title={name}
              >
                {displayName}
              </div>
              <div
                className={`text-xs text-gray-500 ${currentQty == 0 && "text-red-500"}`}
              >
                {code}
              </div>
            </td>
            <td
              className={`px-1 py-1 text-center ${currentQty == 0 && "text-red-500"}`}
            >
              {unit}
            </td>
            <td
              className={`px-1 py-1 text-center ${currentQty == 0 && "text-red-500"}`}
            >
              {totalPlan.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </td>
            <td
              className={`px-1 py-1 text-center ${currentQty == 0 && "text-red-500"}`}
            >
              {give.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </td>
            <td
              className={`px-1 py-1 text-center ${currentQty == 0 && "text-red-500"}`}
            >
              {restPlan.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </td>
            <td
              className={`px-1 py-1 text-center tabular-nums ${currentQty == 0 && "text-red-500"}`}
            >
              {available.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </td>
            <td className="px-1 py-1 text-center">
              {step === 1 ? (
                <div className="flex items-center justify-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-4 w-4 text-gray-400 hover:text-red-600 hover:bg-yellow-500 hover:border-yellow-500 rounded-full border border-gray-400 shrink-0"
                    onClick={() => {
                      if (currentQty > 0) {
                        onQtyChange(key, 0);
                      } else {
                        onQtyChange(key, Math.max(0, restPlan));
                      }
                    }}
                    title={currentQty > 0 ? "0 га тушириш" : "Қайта тиклаш"}
                  >
                    {currentQty > 0 ? (
                      <X className="h-3 w-3" />
                    ) : (
                      <RotateCcw className="h-4 w-4" />
                    )}
                  </Button>
                  <FormattedNumberInput
                    value={currentQty}
                    onChange={handleQtyChange(key)}
                    placeholder="0"
                    className="h-9 w-32 text-right"
                    allowDecimals={true}
                    emptyWhenZero={true}
                    inputProps={{ "aria-required": true }}
                  />
                </div>
              ) : (
                <span className="font-bold text-base">{currentQty}</span>
              )}
            </td>
          </tr>
        );
      });
    }, [
      requestLoading,
      requestError,
      requestItems,
      requestQty,
      itemLabel,
      handleQtyChange,
      step,
    ]);

    return (
      <AlertDialog open={open} onOpenChange={handleClose}>
        <AlertDialogContent className="max-w-4xl overflow-y-auto max-h-[80vh]">
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>

          <div className="flex items-center justify-between">
            {/* Source */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Манба</label>
              {hideSourceSelect || step === 2 ? (
                <div className="w-60 h-10 px-3 flex items-center rounded-md border bg-gray-50 text-gray-700 text-sm">
                  {sourceLabel ||
                    buildingOptions.find((b) => b.value === requestSource)
                      ?.name ||
                    requestSource ||
                    "—"}
                </div>
              ) : (
                <Select value={requestSource} onValueChange={onSourceChange}>
                  <SelectTrigger className="w-60">
                    <SelectValue placeholder="Манба танланг" />
                  </SelectTrigger>
                  <SelectContent>
                    {buildingOptions.map((item) => (
                      <SelectItem key={item.id} value={item.value}>
                        {item.name || String(item.id)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Expected date */}
            <div className="">
              <label className="text-sm font-medium">
                Кутилаётган етказиб бериш санаси
              </label>
              <Input
                type="date"
                value={requestDate}
                onChange={(e) => onDateChange(e.target.value)}
                min={getTodayDate()}
                className="mt-2 w-60 disabled:opacity-100"
                disabled={step === 2}
              />
            </div>
          </div>

          {/* Table */}
          <div className="mt-4 rounded-lg border overflow-hidden">
            <table className="min-w-full table-auto text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-1 py-1 text-left">{itemLabel}</th>
                  <th className="px-1 py-1 text-center">Бирлик</th>
                  <th className="px-1 py-1 text-center">Режада жами</th>
                  <th className="px-1 py-1 text-center">Ишлатилган</th>
                  <th className="px-1 py-1 text-center">Режада қолди</th>
                  <th className="px-1 py-1 text-center">Омборда мавжуд</th>
                  <th className="px-1 py-1">
                    <div className="flex items-center justify-center gap-2">
                      <span>
                        Сўралаётган миқдор{" "}
                        <span className="text-red-500">*</span>
                      </span>
                      {step === 1 && requestItems.length > 0 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-gray-400 hover:text-red-600 hover:bg-yellow-500 hover:border-yellow-500 shrink-0 rounded-full border border-gray-400"
                          onClick={handleClearAll}
                          title="Барчасини 0 га тушириш"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>{renderTableRows}</tbody>
            </table>
          </div>

          {/* Note */}
          <div className="mt-4">
            <label className="text-sm font-medium">Изоҳ</label>
            <textarea
              value={requestNote}
              onChange={(e) => onNoteChange(e.target.value)}
              placeholder="Сўров учун қўшимча маълумот киритинг..."
              className="mt-2 w-full h-20 border rounded-md px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-gray-300 "
              disabled={step === 2}
            />
          </div>

          <AlertDialogFooter className="mt-4">
            {step === 1 ? (
              <>
                <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
                <Button
                  onClick={() => setStep(2)}
                  disabled={!isFormValid}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Кейинги
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => setStep(1)}
                  disabled={submitLoading}
                >
                  Орқага
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={submitLoading}
                  className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white"
                >
                  {submitLoading ? "Юкланмоқда..." : "Тасдиқлаш ва юбориш"}
                </Button>
              </>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  },
);

ResourceRequestDialog.displayName = "ResourceRequestDialog";
