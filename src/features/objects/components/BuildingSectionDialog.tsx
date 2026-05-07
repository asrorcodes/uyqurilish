import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EditableCombobox } from "@/components/common/editable-combobox";
import FormattedNumberInput from "@/components/common/formatted-number-input";
import type { BuildingSection } from "@/types/buildSection";

interface BuildingSectionDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    totalValue: number | null;
    moneyTypeId: number | null;
    contractNumber: string | null;
    startedDate: string | null;
    endedDate: string | null;
    floorCount: number | null;
    comment: string | null;
  }) => Promise<{ success: boolean; error?: string }>;
  onDelete?: (id: number) => Promise<{ success: boolean; error?: string }>;
  section?: BuildingSection | null;
  moneyTypes: Array<{ id: number; code: string }>;
}

export const BuildingSectionDialog = ({
  open,
  onClose,
  onSubmit,
  onDelete,
  section,
  moneyTypes,
}: BuildingSectionDialogProps) => {
  const [name, setName] = useState("");
  const [totalValue, setTotalValue] = useState<number | null>(null);
  const [moneyTypeId, setMoneyTypeId] = useState<number | null>(null);
  const [startedDate, setStartedDate] = useState("");
  const [endedDate, setEndedDate] = useState("");
  const [contractNumber, setContractNumber] = useState("");
  const [floorCount, setFloorCount] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const moneyTypeOptions = moneyTypes.map((m) => ({
    label: m.code,
    value: String(m.id),
  }));

  useEffect(() => {
    if (section) {
      setName(section.name || "");
      setTotalValue(section.totalAmount || null);
      setMoneyTypeId(
        moneyTypes.find((m) => m.code === section.totalAmountMoney)?.id || null,
      );
      setStartedDate(section.startDate || "");
      setEndedDate(section.endDate || "");
      setContractNumber(section.contractNumber || "");
      setFloorCount(section.floorCount || null);
      setComment(section.comment || "");
    } else {
      setName("");
      setTotalValue(null);
      setMoneyTypeId(null);
      setStartedDate("");
      setEndedDate("");
      setContractNumber("");
      setFloorCount(null);
      setComment("");
    }
    setConfirmDelete(false);
  }, [section, open, moneyTypes]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      return;
    }

    setLoading(true);
    try {
      const result = await onSubmit({
        name: name.trim(),
        totalValue,
        moneyTypeId,
        contractNumber: contractNumber || null,
        startedDate: startedDate || null,
        endedDate: endedDate || null,
        floorCount,
        comment: comment.trim() || null,
      });

      if (result.success) {
        onClose();
      }
    } catch (error) {
      console.error("Submit error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!section || !onDelete) return;
    setLoading(true);
    try {
      const result = await onDelete(section.id);
      if (result.success) {
        onClose();
      }
    } catch (error) {
      console.error("Delete error:", error);
    } finally {
      setLoading(false);
      setConfirmDelete(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {section ? "Бўлимни таҳрирлаш" : "Янги бўлим қўшиш"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="name">
              Бўлим номи <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Бўлим номи"
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="contractNumber">Шартнома рақами</Label>
              <Input
                id="contractNumber"
                value={contractNumber}
                onChange={(e) => setContractNumber(e.target.value)}
                placeholder="Шартнома рақами"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="floorCount">Қаватлар сони</Label>
              <Input
                id="floorCount"
                type="number"
                value={floorCount || ""}
                onChange={(e) =>
                  setFloorCount(e.target.value ? Number(e.target.value) : null)
                }
                placeholder="Қаватлар сони"
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="totalValue">Ўмумий сумма</Label>
              <FormattedNumberInput
                value={totalValue || 0}
                onChange={(value) => setTotalValue(value || null)}
                placeholder="сумма"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="moneyType">Валюта</Label>
              <EditableCombobox
                value={moneyTypeId?.toString() || ""}
                options={moneyTypeOptions}
                onChange={(value) => setMoneyTypeId(Number(value) || null)}
                placeholder="Валюта"
                allowCustomValue={false}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startedDate">Бошланиш санаси</Label>
              <Input
                id="startedDate"
                type="date"
                value={startedDate}
                onChange={(e) => setStartedDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="endedDate">Тугаш санаси</Label>
              <Input
                id="endedDate"
                type="date"
                value={endedDate}
                onChange={(e) => setEndedDate(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="comment">Изоҳ</Label>
            <Input
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Изоҳ қолдиринг..."
              className="mt-1"
            />
          </div>
        </div>

        <DialogFooter className="flex items-center justify-between sm:justify-between gap-2">
          {/* Delete section — faqat mavjud bo'limni tahrirlashda */}
          <div>
            {section &&
              onDelete &&
              (confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-red-600">
                    Ишончингiz komilmi?
                  </span>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDelete}
                    disabled={loading}
                  >
                    Ўчириш
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDelete(false)}
                    disabled={loading}
                  >
                    Йўқ
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setConfirmDelete(true)}
                  disabled={loading}
                  className="text-red-600 border-red-300 hover:bg-red-50 hover:text-red-700"
                >
                  Ўчириш
                </Button>
              ))}
          </div>

          {/* Save / Cancel */}
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Бекор қилиш
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading || !name.trim()}
              className="bg-[#635bff] hover:bg-[#5548e6] text-white"
            >
              {loading ? "Сақланмоқда..." : "Сақлаш"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
