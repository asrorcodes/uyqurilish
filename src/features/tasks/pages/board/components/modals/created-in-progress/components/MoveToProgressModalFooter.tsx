/**
 * MoveToProgressModal — Ёпиш, Ресурсни сарфлаш, Саклаш тугмалари.
 */
import { memo } from "react";
import { Button } from "@/components/ui/button";

export interface MoveToProgressModalFooterProps {
  onClose: () => void;
  onSubmit: () => void;
  onConsumeResources?: () => void;
  loading: boolean;
  consumeLoading: boolean;
  showConsumeButton: boolean;
  submitDisabled: boolean;
}

export const MoveToProgressModalFooter = memo(
  function MoveToProgressModalFooter({
    onClose,
    onSubmit,
    onConsumeResources,
    loading,
    consumeLoading,
    showConsumeButton,
    submitDisabled,
  }: MoveToProgressModalFooterProps) {
    return (
      <div className="flex justify-end gap-2 pt-4 border-t">
        <Button
          variant="outline"
          onClick={onClose}
          disabled={loading || consumeLoading}
        >
          Ёпиш
        </Button>
        {showConsumeButton && onConsumeResources && (
          <Button
            onClick={onConsumeResources}
            disabled={consumeLoading}
            className="bg-[#635bff] text-white hover:bg-[#5548e6]"
          >
            {consumeLoading ? "Сарфланилмоқда..." : "Ресурсни сарфлаш"}
          </Button>
        )}
        <Button
          onClick={onSubmit}
          disabled={submitDisabled}
          className="bg-[#635bff] text-white"
        >
          {loading ? "Сакланилмоқда..." : "Саклаш"}
        </Button>
      </div>
    );
  },
);
