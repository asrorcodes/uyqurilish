/**
 * Obyekt (building) ni o'chirish uchun tasdiqlash dialogi.
 */
import { memo } from 'react';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';

interface BuildingDeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buildingName?: string | null;
  onConfirm: () => void | Promise<void>;
}

export const BuildingDeleteConfirmDialog = memo(
  function BuildingDeleteConfirmDialog({
    open,
    onOpenChange,
    buildingName,
    onConfirm,
  }: BuildingDeleteConfirmDialogProps) {
    return (
      <ConfirmDialog
        open={open}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
        title={`"${buildingName ?? ''}" объектини ўчириш`}
        description="Бу амални ортга қайтариб бўлмайди. Объектни ўчиришни тасдиқлайсизми?"
        confirmText="Тасдиқлаш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    );
  }
);
