import { useState, useEffect } from "react";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Upload, Trash2 } from "lucide-react";
import { MultiSelectEditableCombobox } from "@/components/common/MultiSelectEditableCombobox";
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
}: TransactionDialogProps) => {
  const [transactionType, setTransactionType] = useState<"INCOME" | "EXPENSE">(
    "EXPENSE",
  );
  const [dateTime, setDateTime] = useState("");
  const [amount, setAmount] = useState("");
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [responsiblePersonId, setResponsiblePersonId] = useState<number | null>(
    null,
  );
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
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
        setAmount(formatAmount(initialData.amount?.toString() || ""));
        setBuildingId(initialData.buildingId || null);
        setResponsiblePersonId(initialData.userId || null);
        setSelectedTags(initialData.tags?.map((t) => t.name) || []);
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
        setAmount("");
        setBuildingId(null);
        setResponsiblePersonId(null);
        setSelectedTags([]);
        setNotes("");
        setIsConfirmed(false);
        setSelectedFiles([]);
      }
    } else {
      // Dialog yopilganda statelarni tozalash
      setTransactionType("EXPENSE");
      setAmount("");
      setBuildingId(null);
      setResponsiblePersonId(null);
      setSelectedTags([]);
      setNotes("");
      setIsConfirmed(false);
      setSelectedFiles([]);
      setMoneyTypeId(null);
    }
  }, [open, initialData, moneyTypes]);

  // Format amount with thousand separators
  const formatAmount = (value: string) => {
    if (!value) return "";
    const stringValue = String(value);

    // Raqamlar va bitta nuqtani qoldirish
    const cleaned = stringValue.replace(/[^\d.]/g, "");
    if (!cleaned) return "";

    const parts = cleaned.split(".");
    const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");

    // Kasr qismi mavjud bo'lsa uni ham qo'shamiz
    if (parts.length > 1) {
      return `${integerPart}.${parts[1]}`;
    }
    return integerPart;
  };

  const handleAmountChange = (value: string) => {
    const formatted = formatAmount(value);
    setAmount(formatted);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setSelectedFiles((prev) => [...prev, ...filesArray]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    // Validation
    if (!amount) {
      alert("Miqdorni kiriting");
      return;
    }

    if (!moneyTypeId) {
      alert("Valyutani tanlang");
      return;
    }

    // Prepare payload
    const payload: any = {
      type: transactionType,
      date: new Date(dateTime).toISOString(),
      comment: notes.trim() || null,
      amount: amount.replace(/,/g, ""),
      moneyTypeId: moneyTypeId,
      tags: selectedTags.map((tag) => ({
        id: null,
        name: tag,
        tag: null,
      })),
      userId: responsiblePersonId,
      buildingId: buildingId,
      status: isConfirmed ? "ACCEPTED" : "PENDING",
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
      alert("Operatsiyani saqlashda xatolik yuz berdi");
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
              {isEditMode ? "Operatsiyani tahrirlash" : "Operatsiya qo'shish"}
            </DialogTitle>
            {initialData?.type === "INCOME" && onConvert && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onConvert(buildingId, moneyTypeId, amount.replace(/,/g, ""));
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
                Operatsiya turi <span className="text-red-500">*</span>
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

            {/* Date Time */}
            <div className="space-y-1.5">
              <Label
                htmlFor="datetime"
                className="text-xs font-medium text-gray-600"
              >
                Sana va vaqt <span className="text-red-500">*</span>
              </Label>
              <Input
                id="datetime"
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="h-8 text-sm"
              />
            </div>

            {/* Amount and Money Type */}
            <div className="grid grid-cols-[1fr,80px] gap-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="amount"
                  className="text-xs font-medium text-gray-600"
                >
                  Miqdor <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="amount"
                  type="text"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  placeholder="0"
                  className="text-right font-semibold text-sm h-8"
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="moneyType"
                  className="text-xs font-medium text-gray-600"
                >
                  Valyuta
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
                  Obyekt
                </Label>
                <Select
                  value={buildingId !== null ? buildingId.toString() : "none"}
                  onValueChange={(value) => {
                    if (value === "none") {
                      setBuildingId(null);
                    } else {
                      setBuildingId(Number(value));
                    }
                  }}
                >
                  <SelectTrigger id="building" className="h-8 text-sm">
                    <SelectValue placeholder="Tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      <span className="text-gray-400 italic">Tanlanmagan</span>
                    </SelectItem>
                    {buildings.map((building) => (
                      <SelectItem
                        key={building.id}
                        value={building.id.toString()}
                      >
                        {building.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="responsible"
                  className="text-xs font-medium text-gray-600"
                >
                  Mas'ul shaxs
                </Label>
                <Select
                  value={
                    responsiblePersonId !== null
                      ? responsiblePersonId.toString()
                      : "none"
                  }
                  onValueChange={(value) => {
                    if (value === "none") {
                      setResponsiblePersonId(null);
                    } else {
                      setResponsiblePersonId(Number(value));
                    }
                  }}
                >
                  <SelectTrigger id="responsible" className="h-8 text-sm">
                    <SelectValue placeholder="Tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      <span className="text-gray-400 italic">Tanlanmagan</span>
                    </SelectItem>
                    {responsiblePersons.map((person) => (
                      <SelectItem key={person.id} value={person.id.toString()}>
                        {person.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Tags - Multi Select */}
            <div className="max-w-[400px] space-y-1.5">
              <Label className="text-xs font-medium text-gray-600">
                Teglar
              </Label>
              <MultiSelectEditableCombobox
                values={selectedTags}
                options={tagOptions}
                onChange={setSelectedTags}
                placeholder="Teglarni tanlang"
                searchPlaceholder="Teg qidirish..."
                emptyMessage="Teg topilmadi"
                allowCustomValue={true}
              />
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label
                htmlFor="notes"
                className="text-xs font-medium text-gray-600"
              >
                Izoh
              </Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Qisqacha izoh..."
                className="min-h-[60px] resize-none text-sm"
              />
            </div>

            {/* File Upload - Faqat create mode'da */}
            {!isEditMode && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-gray-600">
                  Chek/Hujjat
                </Label>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      document.getElementById("file-input")?.click()
                    }
                    className="h-7 text-xs px-3"
                  >
                    <Upload className="w-3 h-3 mr-1.5" />
                    Fayl tanlash
                  </Button>
                  <input
                    id="file-input"
                    type="file"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/*,.pdf,.doc,.docx"
                  />
                  {selectedFiles.length > 0 && (
                    <span className="text-xs text-gray-500">
                      {selectedFiles.length} ta fayl
                    </span>
                  )}
                </div>

                {/* Yuklangan fayllar ro'yxati */}
                {selectedFiles.length > 0 && (
                  <div className="space-y-1 mt-2">
                    {selectedFiles.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-2.5 py-1.5 group"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div className="flex-shrink-0 w-6 h-6 bg-green-500 rounded-md flex items-center justify-center">
                            <svg
                              className="w-3.5 h-3.5 text-white"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path
                                fillRule="evenodd"
                                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </div>
                          <span className="text-xs text-gray-700 truncate font-medium">
                            {file.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(index)}
                          className="flex-shrink-0 w-5 h-5 flex items-center justify-center rounded hover:bg-red-100 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <svg
                            className="w-3.5 h-3.5 text-red-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Confirmation Checkbox and Status */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <input
                  id="confirmed"
                  type="checkbox"
                  checked={isConfirmed}
                  onChange={(e) => setIsConfirmed(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#635bff] cursor-pointer"
                />
                <Label
                  htmlFor="confirmed"
                  className="text-xs cursor-pointer select-none"
                >
                  Tasdiqlangan
                </Label>
              </div>
              <div
                className={`
                inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium
                ${
                  isConfirmed
                    ? "bg-green-50 text-green-700"
                    : "bg-amber-50 text-amber-700"
                }
              `}
              >
                <span
                  className={`w-1 h-1 rounded-full ${
                    isConfirmed ? "bg-green-500" : "bg-amber-500"
                  }`}
                />
                {isConfirmed ? "Tasdiqlangan" : "Kutilmoqda"}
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
                Bekor qilish
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={!amount || !moneyTypeId || submitting}
                className="flex-1 h-8 text-sm bg-[#635bff] hover:bg-[#5248e6] text-white"
              >
                {submitting
                  ? "Saqlanmoqda..."
                  : isEditMode
                    ? "Saqlash"
                    : "Qo'shish"}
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
          title="Operatsiyani o'chirish"
          description="Haqiqatan ham bu operatsiyani o'chirmoqchimisiz? Bu amalni qaytarib bo'lmaydi."
          confirmText="O'chirish"
          cancelText="Bekor qilish"
          variant="destructive"
        />
      )}
    </>
  );
};
