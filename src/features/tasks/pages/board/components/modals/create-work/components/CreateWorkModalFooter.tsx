import { memo } from "react";
import { Button } from "@/components/ui/button";

interface CreateWorkModalFooterProps {
  onClose: () => void;
  onSubmit: () => void;
  isFormValid: boolean;
  submitting: boolean;
}

export const CreateWorkModalFooter = memo(function CreateWorkModalFooter({
  onClose,
  onSubmit,
  isFormValid,
  submitting,
}: CreateWorkModalFooterProps) {
  return (
    <div className="flex justify-end items-center gap-3 pt-4 border-t">
      <Button variant="outline" onClick={onClose} disabled={submitting}>
        Бекор қилиш
      </Button>
      <Button
        onClick={onSubmit}
        disabled={!isFormValid || submitting}
        className="bg-[#635bff] hover:bg-[#5548d9] text-white"
      >
        {submitting ? "Сакланилмоқда..." : "Сақлаш"}
      </Button>
    </div>
  );
});
