/**
 * EditWorkOrderModal — Ёпиш ва Саклаш тугмалари.
 */
import { memo } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface EditWorkOrderModalFooterProps {
  onClose: () => void;
  onSubmit: () => void;
  loading: boolean;
  disabled: boolean;
  /** Prorab uchun status o'zgartirish */
  isForeman?: boolean;
  status?: string | null;
  statusChanging?: boolean;
  onStatusChange?: (status: "IN_PROGRESS" | "COMPLETED" | "ARCHIVED") => void;
}

export const EditWorkOrderModalFooter = memo(
  function EditWorkOrderModalFooter({
    onClose,
    onSubmit,
    loading,
    disabled,
    isForeman = false,
    status,
    statusChanging = false,
    onStatusChange,
  }: EditWorkOrderModalFooterProps) {
    return (
      <div className="flex items-center pt-4 border-t">
        {/* Prorab uchun — chap tarafda */}
        {isForeman && status === "IN_PROGRESS" && onStatusChange && (
          <Button
            variant="outline"
            onClick={() => onStatusChange("COMPLETED")}
            disabled={statusChanging}
            className="border-green-200 bg-green-50 text-green-700 hover:bg-green-100 hover:text-green-800"
          >
            {statusChanging ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              "Якунланди га ўтказиш"
            )}
          </Button>
        )}

        {/* O'ng taraf — Ёпиш va Саклаш */}
        <div className="flex gap-2 ml-auto">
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
      </div>
    );
  },
);
