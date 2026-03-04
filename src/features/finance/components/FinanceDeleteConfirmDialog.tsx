/**
 * Tranzaksiyani o'chirish uchun tasdiqlash dialogi.
 */
import { memo } from 'react';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';

interface FinanceDeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
}

export const FinanceDeleteConfirmDialog = memo(
  function FinanceDeleteConfirmDialog({
    open,
    onOpenChange,
    onConfirm,
  }: FinanceDeleteConfirmDialogProps) {
    return (
      <ConfirmDialog
        open={open}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
        title="Ишончингиз комилми?"
        description="Transaction o'chiriladi. Bu amalni qaytarib bo'lmaydi."
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    );
  }
);
