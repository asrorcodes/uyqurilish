/**
 * Танланган ишлар учун пул сўраш модали.
 * Board да танланган ишлар (selectedWorks) учун пул сўрови юборилади.
 */
import { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAppToast } from "@/components/common/Toast";
import { requestMoneyForSelectedWorks } from "../../api/boardApi";
import type { BoardWorkItem } from "../../types";

export interface RequestMoneyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedWorks: BoardWorkItem[];
  onSuccess?: () => void;
}

export const RequestMoneyModal = ({
  open,
  onOpenChange,
  selectedWorks,
  onSuccess,
}: RequestMoneyModalProps) => {
  const toast = useAppToast();
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = useCallback(async () => {
    if (selectedWorks.length === 0) return;
    setSubmitting(true);
    try {
      await requestMoneyForSelectedWorks(
        selectedWorks.map((w) => ({
          id: w.id,
          amount: w.totalPrice ?? 0,
          comment: comment.trim() || undefined,
        })),
      );
      toast.success("Муваффақиятли", "Пул сўрови юборилди");
      onOpenChange(false);
      setComment("");
      onSuccess?.();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(
        "Хатолик",
        e?.response?.data?.message ?? "Пул сўрови юборишда хатолик",
      );
    } finally {
      setSubmitting(false);
    }
  }, [selectedWorks, comment, toast, onOpenChange, onSuccess]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-w-md">
        <DialogHeader>
          <DialogTitle>Пул сўраш</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <p className="text-sm text-gray-600">
            Танланган ишлар сони: <strong>{selectedWorks.length}</strong>
          </p>
          <div>
            <label className="text-sm font-medium text-gray-700">
              Изоҳ (истақа қараб)
            </label>
            <textarea
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Қўшимча изоҳ..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Бекор қилиш
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || selectedWorks.length === 0}
            >
              {submitting ? "Юборилмоқда..." : "Юбориш"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
