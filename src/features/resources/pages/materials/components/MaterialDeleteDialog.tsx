import { useState, useCallback, memo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Loader2 } from 'lucide-react';
import type { MaterialItem } from '../types/material';

interface MaterialDeleteDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<{ success: boolean; error?: string }>;
  material: MaterialItem | null;
  type?: 'MATERIAL' | 'INSTRUMENT' | 'TECHNIQUE';
}

export const MaterialDeleteDialog = memo(
  ({ open, onClose, onConfirm, material, type }: MaterialDeleteDialogProps) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleConfirm = useCallback(async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await onConfirm();
        if (result.success) {
          onClose();
        } else {
          setError(result.error || "O'chirishda xatolik yuz berdi");
        }
      } catch (err: any) {
        setError(err.message || "O'chirishda xatolik yuz berdi");
      } finally {
        setLoading(false);
      }
    }, [onConfirm, onClose]);

    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <DialogTitle>
                {type === 'MATERIAL'
                  ? 'Materialni'
                  : type === 'INSTRUMENT'
                  ? 'Instrumentni'
                  : type === 'TECHNIQUE'
                  ? 'Texnikani'
                  : 'Materialni'}{' '}
                o'chirish
              </DialogTitle>
            </div>
            <DialogDescription className="pt-3">
              <span className="font-semibold text-gray-900">
                "{material?.materialType}"
              </span>{' '}
              {type === 'MATERIAL'
                ? 'materialni'
                : type === 'INSTRUMENT'
                ? 'instrumentni'
                : type === 'TECHNIQUE'
                ? 'texnikani'
                : 'materialni'}{' '}
              o'chirmoqchimisiz?
              <br />
              <br />
              Bu amal qaytarib bo'lmaydi va barcha bog'liq ma'lumotlar ham
              o'chiriladi.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Bekor qilish
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirm}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  O'chirilmoqda...
                </>
              ) : (
                "Ha, o'chirish"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
);

MaterialDeleteDialog.displayName = 'MaterialDeleteDialog';
