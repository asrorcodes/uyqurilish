/**
 * Xodimni o'chirish uchun tasdiqlash dialogi.
 */
import { memo } from "react";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";

interface EmployeeDeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
  employeeName?: string;
}

export const EmployeeDeleteConfirmDialog = memo(
  function EmployeeDeleteConfirmDialog({
    open,
    onOpenChange,
    onConfirm,
    employeeName,
  }: EmployeeDeleteConfirmDialogProps) {
    return (
      <ConfirmDialog
        open={open}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
        title="Ишончингиз комилми?"
        description={
          employeeName
            ? `"${employeeName}" ўчирилади. Бу амални қайтариб бўлмайди.`
            : "Ходим ўчирилади. Бу амални қайтариб бўлмайди."
        }
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    );
  },
);
