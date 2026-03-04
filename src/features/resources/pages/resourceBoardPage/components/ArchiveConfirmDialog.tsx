/**
 * Resource so'rovni archivga o'tkazish uchun tasdiqlash dialogi.
 * Foydalanuvchi "Arxivga o'tkazish" bosganda shu dialog ochiladi.
 */
import { memo } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
interface ArchiveConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemName?: string;
  archiving: boolean;
  onConfirm: () => void | Promise<void>;
}

export const ArchiveConfirmDialog = memo(function ArchiveConfirmDialog({
  open,
  onOpenChange,
  itemName,
  archiving,
  onConfirm,
}: ArchiveConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Архивга ўтказиш</AlertDialogTitle>
          <AlertDialogDescription>
            {itemName && (
              <>
                <span className="font-semibold">{itemName}</span>
                ни архивга ўтказишни тасдиқлайсизми? Бу ресурс бордда кўринади.
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={archiving}>Бекор қилиш</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={archiving}
            className="bg-amber-600 hover:bg-amber-700 text-white"
          >
            {archiving ? 'Архивга ўтказилмоқда...' : 'Тасдиқлаш'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
});
