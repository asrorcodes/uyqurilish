import { useState, useEffect } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Trash2 } from "lucide-react";
import { MultiSelectEditableCombobox } from "@/components/common/multi-select-editable-combobox";
import { EditableCombobox } from "@/components/common/editable-combobox";
import type { TransactionItem } from "../types";

interface Building {
  id: number;
  name: string;
}

interface Employee {
  id: number;
  fullName: string;
}

interface MoneyType {
  id: number;
  name: string;
  code: string;
}

interface TransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buildings?: Building[];
  responsiblePersons?: Employee[];
  moneyTypes?: MoneyType[];
  tagOptions?: Array<{ label: string; value: string }>;
  onSuccess?: () => void;
  onSubmit?: (payload: any, isEdit: boolean) => Promise<void>;
  initialData?: TransactionItem | null;
  onConvert?: (
    buildingId: number | null,
    moneyTypeId: number | null,
    amount: string,
  ) => void;
  onDelete?: (id: number) => Promise<void>;
  sourceOptions?: { label: string; value: string }[];
}

export const TransactionDialog = ({
  open,
  onOpenChange,
  buildings = [],
  responsiblePersons = [],
  moneyTypes = [],
  tagOptions = [],
  onSuccess,
  onSubmit,
  initialData,
  onConvert,
  onDelete,
  sourceOptions = [],
}: TransactionDialogProps) => {
  const [transactionType, setTransactionType] = useState<"INCOME" | "EXPENSE">(
    "EXPENSE",
  );
  const [dateTime, setDateTime] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [responsiblePersonId, setResponsiblePersonId] = useState<number | null>(
    null,
  );
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedSource, setSelectedSource] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [moneyTypeId, setMoneyTypeId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const isEditMode = Boolean(initialData?.id);

  // Reset or load form data when dialog opens
  useEffect(() => {
    if (open) {
      if (initialData) {
        // Edit mode - load existing data
        setTransactionType(initialData.type || "EXPENSE");
        setAmount(initialData.amount ? Number(initialData.amount) : null);
        setBuildingId(initialData.buildingId || null);
        setResponsiblePersonId(initialData.userId || null);
        setSelectedTags(initialData.tags?.map((t) => t.name) || []);
        setSelectedSource(initialData.source || "");
        setNotes(initialData.comment || "");
        setIsConfirmed(initialData.status === "ACCEPTED");
        setMoneyTypeId(initialData.moneyTypeId || null);

        if (initialData.date) {
          const date = new Date(initialData.date);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const day = String(date.getDate()).padStart(2, "0");
          const hours = String(date.getHours()).padStart(2, "0");
          const minutes = String(date.getMinutes()).padStart(2, "0");
          setDateTime(`${year}-${month}-${day}T${hours}:${minutes}`);
        }
      } else {
        // Create mode - set defaults
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        const hours = String(now.getHours()).padStart(2, "0");
        const minutes = String(now.getMinutes()).padStart(2, "0");
        setDateTime(`${year}-${month}-${day}T${hours}:${minutes}`);

        // Set default moneyType to UZS
        const uzsMoneyType = moneyTypes.find((mt) => mt.code === "UZS");
        if (uzsMoneyType) {
          setMoneyTypeId(uzsMoneyType.id);
        } else if (moneyTypes.length > 0) {
          setMoneyTypeId(moneyTypes[0].id);
        }

        setTransactionType("EXPENSE");
        setAmount(null);
        setBuildingId(buildings[0]?.id || null);
        setResponsiblePersonId(null);
        setSelectedTags([]);
        setSelectedSource("");
        setNotes("");
        setIsConfirmed(false);
        setSelectedFiles([]);
      }
    } else {
      // Dialog yopilganda statelarni tozalash
      setTransactionType("EXPENSE");
      setAmount(null);
      setBuildingId(null);
      setResponsiblePersonId(null);
      setSelectedTags([]);
      setSelectedSource("");
      setNotes("");
      setIsConfirmed(false);
      setSelectedFiles([]);
      setMoneyTypeId(null);
    }
  }, [open, initialData, moneyTypes]);

  const handleSubmit = async () => {
    // Validation
    if (!amount || amount <= 0) {
      alert("Миқдорни киритинг");
      return;
    }

    if (!moneyTypeId) {
      alert("Валютани танланг");
      return;
    }

    if (transactionType === "INCOME" && !selectedSource) {
      alert("Манбани танланг");
      return;
    }

    // Prepare payload
    const payload: any = {
      type: transactionType,
      date: dateTime ? (() => {
        const offset = -new Date().getTimezoneOffset();
        const sign = offset >= 0 ? "+" : "-";
        const pad = (num: number) => String(num).padStart(2, "0");
        const offsetStr = `${sign}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
        return `${dateTime}:00${offsetStr}`;
      })() : new Date().toISOString(),
      comment: notes.trim() || null,
      amount: amount,
      moneyTypeId: moneyTypeId,
      tags: selectedTags.map((tag) => ({
        id: null,
        name: tag,
        tag: null,
      })),
      userId: responsiblePersonId,
      buildingId: buildingId,
      status: isConfirmed ? "ACCEPTED" : "PENDING",
      source: selectedSource || "",
      files: selectedFiles, // Fayllarni payload'ga qo'shamiz
    };

    if (isEditMode && initialData?.id) {
      payload.id = initialData.id;
    }

    try {
      setSubmitting(true);

      if (onSubmit) {
        await onSubmit(payload, isEditMode);
      }

      if (onSuccess) {
        onSuccess();
      }

      onOpenChange(false);
    } catch (error) {
      console.error("Error submitting transaction:", error);
      alert("Операцияни сақлашда хатолик юз берди");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) {
      onOpenChange(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete || !initialData?.id) return;
    try {
      setSubmitting(true);
      await onDelete(initialData.id);
      setDeleteConfirmOpen(false);
      onOpenChange(false);
    } catch (error) {
      console.error("Error deleting transaction:", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-[450px] max-h-[85vh] overflow-y-auto p-0">
          <DialogHeader className="px-5 py-3.5 border-b flex flex-row items-center justify-start gap-2 space-y-0">
            <DialogTitle className="text-base font-semibold m-0 leading-none">
              {isEditMode ? "Операцияни таҳрирлаш" : "Операция қўшиш"}
            </DialogTitle>
            {initialData?.type === "INCOME" && onConvert && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onConvert(buildingId, moneyTypeId, String(amount ?? 0));
                  onOpenChange(false);
                }}
                className="h-8 text-xs font-medium text-orange-600 border-orange-200 hover:bg-orange-50 ml-auto mr-8"
              >
                Konvertatsiya qilish
              </Button>
            )}
          </DialogHeader>

          <div className="px-5 py-4 space-y-3.5">
            {/* Transaction Type Toggle */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-gray-600">
                Операция тури <span className="text-red-500">*</span>
              </Label>
              <div className="grid grid-cols-2 gap-2 p-0.5 bg-gray-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTransactionType("INCOME")}
                  className={`
                  py-1.5 px-3 rounded-md text-xs font-medium transition-all
                  ${
                    transactionType === "INCOME"
                      ? "bg-green-500 text-white shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }
                `}
                >
                  Kirim
                </button>
                <button
                  type="button"
                  onClick={() => setTransactionType("EXPENSE")}
                  className={`
                  py-1.5 px-3 rounded-md text-xs font-medium transition-all
                  ${
                    transactionType === "EXPENSE"
                      ? "bg-red-500 text-white shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }
                `}
                >
                  Chiqim
                </button>
              </div>
            </div>

            {/* Amount and Money Type */}
            <div className="grid grid-cols-[1fr,80px] gap-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="amount"
                  className="text-xs font-medium text-gray-600"
                >
                  Миқдор <span className="text-red-500">*</span>
                </Label>
                <FormattedNumberInput
                  value={amount}
                  onChange={(val) => setAmount(val || null)}
                  allowDecimals={true}
                  emptyWhenZero={true}
                  placeholder="0"
                  className="text-right font-semibold text-sm h-8"
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="moneyType"
                  className="text-xs font-medium text-gray-600"
                >
                  Валюта
                </Label>
                <Select
                  value={moneyTypeId?.toString() || ""}
                  onValueChange={(value) => setMoneyTypeId(Number(value))}
                >
                  <SelectTrigger id="moneyType" className="h-8 text-sm">
                    <SelectValue placeholder="UZS" />
                  </SelectTrigger>
                  <SelectContent>
                    {moneyTypes.map((mt) => (
                      <SelectItem key={mt.id} value={mt.id.toString()}>
                        {mt.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Building and Responsible Person */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="building"
                  className="text-xs font-medium text-gray-600"
                >
                  Объект
                </Label>
                <EditableCombobox
                  value={buildingId !== null ? buildingId.toString() : ""}
                  options={buildings.map((b) => ({
                    label: b.name,
                    value: String(b.id),
                  }))}
                  onChange={(value) =>
                    setBuildingId(value ? Number(value) : null)
                  }
                  placeholder="Танланг"
                  allowCustomValue={false}
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="responsible"
                  className="text-xs font-medium text-gray-600"
                >
                  Масъул шахс
                </Label>
                <EditableCombobox
                  value={
                    responsiblePersonId !== null
                      ? responsiblePersonId.toString()
                      : ""
                  }
                  options={responsiblePersons.map((p) => ({
                    label: p.fullName,
                    value: String(p.id),
                  }))}
                  onChange={(value) =>
                    setResponsiblePersonId(value ? Number(value) : null)
                  }
                  placeholder="Танланг"
                  allowCustomValue={false}
                />
              </div>
            </div>

            <div className="max-w-[400px] space-y-1.5">
              <Label className="text-xs font-medium text-gray-600">
                Манба{" "}
                {transactionType === "INCOME" && (
                  <span className="text-red-500">*</span>
                )}
              </Label>
              <EditableCombobox
                value={selectedSource}
                options={sourceOptions}
                onChange={setSelectedSource}
                placeholder="Манбани танланг ёки киритинг"
                searchPlaceholder="Манба қидириш..."
                emptyMessage="Манба топилмади"
                allowCustomValue={true}
              />
            </div>

            {/* Tags - Multi Select */}
            <div className="max-w-[400px] space-y-1.5">
              <Label className="text-xs font-medium text-gray-600">
                Теглар{" "}
                {transactionType === "EXPENSE" && (
                  <span className="text-red-500">*</span>
                )}
              </Label>
              <MultiSelectEditableCombobox
                values={selectedTags}
                options={tagOptions}
                onChange={setSelectedTags}
                placeholder="Тегларни танланг"
                searchPlaceholder="Тег қидириш..."
                emptyMessage="Тег топилмади"
                allowCustomValue={true}
              />
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label
                htmlFor="notes"
                className="text-xs font-medium text-gray-600"
              >
                Изоҳ
              </Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Қисқача изоҳ..."
                className="min-h-[60px] resize-none text-sm"
              />
            </div>

            <div className="flex items-center justify-between">
              {/* Date Time */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="datetime"
                  className="text-xs font-medium text-gray-600"
                >
                  Сана ва вақт <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="datetime"
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="px-5 py-3 border-t">
            <div className="flex gap-2 w-full">
              {isEditMode && onDelete && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDeleteConfirmOpen(true)}
                  disabled={submitting}
                  className="h-8 px-3 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={submitting}
                className="flex-1 h-8 text-sm"
              >
                Бекор қилиш
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={
                  !amount ||
                  amount <= 0 ||
                  !moneyTypeId ||
                  submitting ||
                  (transactionType === "EXPENSE" && selectedTags.length === 0) ||
                  (transactionType === "INCOME" && !selectedSource)
                }
                className="flex-1 h-8 text-sm bg-[#635bff] hover:bg-[#5248e6] text-white"
              >
                {submitting
                  ? "Сақланмоқда..."
                  : isEditMode
                    ? "Сақлаш"
                    : "Қўшиш"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isEditMode && onDelete && initialData?.id && (
        <ConfirmDialog
          open={deleteConfirmOpen}
          onOpenChange={setDeleteConfirmOpen}
          onConfirm={handleDelete}
          title="Операцияни ўчириш"
          description="Ростан ҳам ушбу операцияни ўчирмоқчимисиз? Бу амални қайтариб бўлмайди."
          confirmText="Ўчириш"
          cancelText="Бекор қилиш"
          variant="destructive"
        />
      )}
    </>
  );
};
