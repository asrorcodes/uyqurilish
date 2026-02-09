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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Upload } from "lucide-react";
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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [moneyTypeId, setMoneyTypeId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
        setSelectedFile(null);
      }
    }
  }, [open, initialData, moneyTypes]);

  // Format amount with thousand separators
  const formatAmount = (value: string) => {
    const numbers = value.replace(/[^\d]/g, "");
    if (!numbers) return "";
    return numbers.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleAmountChange = (value: string) => {
    const formatted = formatAmount(value);
    setAmount(formatted);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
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
      amount: amount.replace(/,/g, ""), // Remove thousand separators
      moneyTypeId: moneyTypeId,
      tags: selectedTags.map((tag) => ({
        id: null,
        name: tag,
        tag: null,
      })),
      userId: responsiblePersonId,
      buildingId: buildingId,
      status: isConfirmed ? "ACCEPTED" : "PENDING",
    };

    // Add ID for edit mode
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

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="px-6 py-5 border-b">
          <DialogTitle className="text-lg font-semibold">
            {isEditMode ? "Operatsiyani tahrirlash" : "Operatsiya qo'shish"}
          </DialogTitle>
        </DialogHeader>

        <div className="px-6 py-5 space-y-5">
          {/* Transaction Type Toggle */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-600">
              Operatsiya turi <span className="text-red-500">*</span>
            </Label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-lg">
              <button
                type="button"
                onClick={() => setTransactionType("INCOME")}
                className={`
                  py-2.5 px-4 rounded-md text-sm font-medium transition-all duration-200
                  flex items-center justify-center gap-2
                  ${
                    transactionType === "INCOME"
                      ? "bg-green-500 text-white shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }
                `}
              >
                <svg
                  className="w-4 h-4"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v3.586L7.707 9.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 10.586V7z"
                    clipRule="evenodd"
                  />
                </svg>
                Kirim
              </button>
              <button
                type="button"
                onClick={() => setTransactionType("EXPENSE")}
                className={`
                  py-2.5 px-4 rounded-md text-sm font-medium transition-all duration-200
                  flex items-center justify-center gap-2
                  ${
                    transactionType === "EXPENSE"
                      ? "bg-red-500 text-white shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }
                `}
              >
                <svg
                  className="w-4 h-4"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v3.586L7.707 9.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 10.586V7z"
                    clipRule="evenodd"
                  />
                </svg>
                Chiqim
              </button>
            </div>
          </div>

          {/* Date Time */}
          <div className="space-y-2">
            <Label
              htmlFor="datetime"
              className="text-sm font-medium text-gray-600"
            >
              Sana va vaqt <span className="text-red-500">*</span>
            </Label>
            <Input
              id="datetime"
              type="datetime-local"
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
              className="w-full"
            />
          </div>

          {/* Amount and Money Type */}
          <div className="grid grid-cols-[1fr,auto] gap-3">
            <div className="space-y-2">
              <Label
                htmlFor="amount"
                className="text-sm font-medium text-gray-600"
              >
                Miqdor <span className="text-red-500">*</span>
              </Label>
              <Input
                id="amount"
                type="text"
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="0"
                className="text-right font-semibold text-base"
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="moneyType"
                className="text-sm font-medium text-gray-600"
              >
                Valyuta
              </Label>
              <Select
                value={moneyTypeId?.toString() || ""}
                onValueChange={(value) => setMoneyTypeId(Number(value))}
              >
                <SelectTrigger id="moneyType" className="w-24">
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
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label
                htmlFor="building"
                className="text-sm font-medium text-gray-600"
              >
                Obyekt
              </Label>
              <Select
                value={buildingId?.toString() || ""}
                onValueChange={(value) => setBuildingId(Number(value))}
              >
                <SelectTrigger id="building">
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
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

            <div className="space-y-2">
              <Label
                htmlFor="responsible"
                className="text-sm font-medium text-gray-600"
              >
                Mas'ul shaxs
              </Label>
              <Select
                value={responsiblePersonId?.toString() || ""}
                onValueChange={(value) => setResponsiblePersonId(Number(value))}
              >
                <SelectTrigger id="responsible">
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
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
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-600">
              Teglar<span className="text-red-500">*</span>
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
          <div className="space-y-2">
            <Label
              htmlFor="notes"
              className="text-sm font-medium text-gray-600"
            >
              Izoh
            </Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Operatsiya haqida izoh kiriting..."
              className="min-h-[80px] resize-none"
            />
          </div>

          {/* File Upload */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-600">
              Chek/Hujjat
            </Label>
            <div
              onClick={() => document.getElementById("file-input")?.click()}
              className="border-2 border-dashed border-gray-300 rounded-lg p-5 text-center cursor-pointer hover:border-[#635bff] hover:bg-gray-50 transition-colors"
            >
              <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <p className="text-sm text-gray-600">
                {selectedFile
                  ? selectedFile.name
                  : "Fayl tanlang yoki bu yerga torting"}
              </p>
            </div>
            <input
              id="file-input"
              type="file"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Confirmation Checkbox */}
          <div className="flex items-center gap-2">
            <input
              id="confirmed"
              type="checkbox"
              checked={isConfirmed}
              onChange={(e) => setIsConfirmed(e.target.checked)}
              className="w-4 h-4 accent-[#635bff] cursor-pointer"
            />
            <Label
              htmlFor="confirmed"
              className="text-sm cursor-pointer select-none"
            >
              Operatsiya tasdiqlangan
            </Label>
          </div>

          {/* Status Badge */}
          <div>
            <div
              className={`
                inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold
                ${
                  isConfirmed
                    ? "bg-green-50 text-green-700"
                    : "bg-amber-50 text-amber-700"
                }
              `}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isConfirmed ? "bg-green-500" : "bg-amber-500"
                }`}
              />
              {isConfirmed ? "Tasdiqlangan" : "Kutilmoqda"}
            </div>
          </div>
        </div>

        <DialogFooter className="px-6 py-4 border-t">
          <div className="flex gap-3 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={submitting}
              className="flex-1"
            >
              Bekor qilish
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={!amount || !moneyTypeId || submitting}
              className="flex-1 bg-[#635bff] hover:bg-[#5248e6] text-white"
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
  );
};
