/**
 * EditWorkOrderModal — Ёпиш ва Саклаш тугмалари.
 */
import { memo } from "react";
import { Button } from "@/components/ui/button";

export interface EditWorkOrderModalFooterProps {
  onClose: () => void;
  onSubmit: () => void;
  loading: boolean;
  disabled: boolean;
}

export const EditWorkOrderModalFooter = memo(
  function EditWorkOrderModalFooter({
    onClose,
    onSubmit,
    loading,
    disabled,
  }: EditWorkOrderModalFooterProps) {
    return (
      <div className="flex justify-end gap-2 pt-4 border-t">
        <Button
          variant="outline"
          onClick={onClose}
          disabled={loading}
        >
          Ёпиш
        </Button>
        <Button
          onClick={onSubmit}
          disabled={disabled}
          className="bg-[#635bff] text-white hover:bg-[#5548e6]"
        >
          {loading ? "Сакланилмоқда..." : "Саклаш"}
        </Button>
      </div>
    );
  },
);
