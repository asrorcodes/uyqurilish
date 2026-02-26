import { memo, useCallback, useEffect, useMemo } from "react";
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
              <div className="text-xs text-gray-500">{code}</div>
            </td>
            <td className="px-1 py-1 text-center">{unit}</td>
            <td className="px-1 py-1 text-center">
              {totalPlan.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </td>
            <td className="px-1 py-1 text-center">
              {give.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </td>
            <td className="px-1 py-1 text-center">
              {restPlan.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </td>
            <td className="px-1 py-1 text-center tabular-nums">
              {available.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </td>
            <td className="px-1 py-1 text-center">
              <FormattedNumberInput
                value={currentQty}
                onChange={handleQtyChange(key)}
                placeholder="0 дан катта"
                className="h-9 w-32 mx-auto text-right"
                allowDecimals={true}
                emptyWhenZero={true}
                inputProps={{ "aria-required": true }}
              />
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
    ]);

    return (
      <AlertDialog open={open} onOpenChange={handleClose}>
        <AlertDialogContent className="max-w-3xl overflow-y-auto max-h-[80vh]">
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>

          <div className="flex items-center justify-between">
            {/* Source */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Манба</label>
              {hideSourceSelect ? (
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
                className="mt-2 w-60"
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
                  <th className="px-1 py-1 text-center">
                    Сўралаётган миқдор <span className="text-red-500">*</span>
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
              className="mt-2 w-full h-20 border rounded-md px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-gray-300"
            />
          </div>

          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
            <Button
              onClick={handleSubmit}
              disabled={!isFormValid || submitLoading}
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white"
            >
              {submitLoading ? "Юкланмоқда..." : "Юбориш"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  },
);

ResourceRequestDialog.displayName = "ResourceRequestDialog";
