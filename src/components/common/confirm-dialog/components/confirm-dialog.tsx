import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
  /** Ixtiyoriy: sarlavha va tavsifdan keyin ko‘rsatiladigan kontent (masalan, kartochka qisqachasi) */
  extraContent?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'destructive' | 'primary';
};

export function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  title = "Ishonchingiz komilmi?",
  description = "Bu amalni qaytarib bo'lmaydi.",
  extraContent,
  confirmText = "Тасдиқлаш",
  cancelText = "Бекор қилиш",
  variant = 'default',
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {extraContent != null ? <div className="mt-2">{extraContent}</div> : null}
        <AlertDialogFooter>
          <AlertDialogCancel>{cancelText}</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className={variant === 'destructive' ? 'bg-red-600 text-white hover:bg-red-700' : variant === 'primary' ? 'bg-[#635bff] text-white hover:bg-[#5548d9]' : ''}
          >
            {confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}