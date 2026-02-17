/**
 * Brigadirni o'chirish uchun tasdiqlash dialogi.
 */
import { memo } from 'react';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';

interface ChiefDeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
}

export const ChiefDeleteConfirmDialog = memo(function ChiefDeleteConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
}: ChiefDeleteConfirmDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
      title="Ишончингиз комилми?"
      description="Биргадор ўчирилади. Бу амални қайтариб бўлмайди."
      confirmText="Ўчириш"
      cancelText="Бекор қилиш"
      variant="destructive"
    />
  );
});
