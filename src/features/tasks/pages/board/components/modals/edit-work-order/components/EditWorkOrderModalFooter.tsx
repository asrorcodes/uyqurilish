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
      <div className="flex justify-end items-center pt-4 border-t">
        <div className="flex gap-2">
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
            className="bg-[#635bff] text-white"
          >
            {loading ? "Сакланилмоқда..." : "Саклаш"}
          </Button>
        </div>
      </div>
    );
  },
);
