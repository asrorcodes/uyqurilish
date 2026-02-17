/**
 * Xodimni o'chirish uchun tasdiqlash dialogi.
 */
import { memo } from 'react';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';

interface EmployeeDeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
}

export const EmployeeDeleteConfirmDialog = memo(function EmployeeDeleteConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
}: EmployeeDeleteConfirmDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
      title="Ишончингиз комилми?"
      description="Ходим ўчирилади. Бу амални қайтариб бўлмайди."
      confirmText="Ўчириш"
      cancelText="Бекор қилиш"
      variant="destructive"
    />
  );
});
