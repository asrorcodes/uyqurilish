import { memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import { X } from "lucide-react";
import type { WorkOrderResourceHistoryItem } from "../../api/boardApi";
import { formatNumber } from "../../utils/editWorkOrderModalUtils";

interface ReturnResourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedItem: WorkOrderResourceHistoryItem | null;
  returnAmount: number;
  onReturnAmountChange: (value: number) => void;
  onConfirm: () => void | Promise<void>;
  returning: boolean;
}

export const ReturnResourceDialog = memo(function ReturnResourceDialog({
  open,
  onOpenChange,
  selectedItem,
  returnAmount,
  onReturnAmountChange,
  onConfirm,
  returning,
}: ReturnResourceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-w-md">
        <DialogHeader>
          <DialogTitle>Қайтариш</DialogTitle>
        </DialogHeader>
        {selectedItem && (
          <div className="space-y-4 py-4">
            <div>
              <p className="text-sm text-gray-600 mb-1">Ресурс:</p>
              <p className="font-medium text-gray-900">
                {selectedItem.resourceTypeName}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Жами миқдор:</p>
              <p className="font-medium text-gray-900">
                {formatNumber(selectedItem.usedAmount)} {selectedItem.unit}
              </p>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-2">
                Қайтариш миқдори <span className="text-red-500">*</span>
              </label>
              <FormattedNumberInput
                value={returnAmount}
                onChange={(value) => {
                  const numValue = value ?? 0;
                  onReturnAmountChange(
                    numValue > selectedItem.usedAmount
                      ? selectedItem.usedAmount
                      : numValue,
                  );
                }}
                placeholder="0"
                className="w-full h-10"
                allowDecimals={true}
              />
              <p className="text-xs text-gray-500 mt-1">
                Максимум: {formatNumber(selectedItem.usedAmount)}{" "}
                {selectedItem.unit}
              </p>
            </div>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={returning}
          >
            <X size={16} className="mr-2" />
            Бекор қилиш
          </Button>
          <Button
            onClick={onConfirm}
            disabled={returning || returnAmount <= 0}
            className="bg-[#635bff] text-white"
          >
            {returning ? "Қайтарилмоқда..." : "Тасдиқлаш"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
});
