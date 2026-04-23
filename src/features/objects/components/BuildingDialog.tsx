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
import { Loader2 } from "lucide-react";
import FormattedNumberInput from "@/components/common/formatted-number-input";
import { EditableCombobox } from "@/components/common/editable-combobox";
import type {
  BuildingItem,
  BuildingCreateRequest,
  BuildingUpdateRequest,
} from "../types/building";

interface BuildingDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (
    data: BuildingCreateRequest | BuildingUpdateRequest,
  ) => Promise<{ success: boolean; error?: string }>;
  building?: BuildingItem | null;
  moneyTypes: Array<{ id: number; code: string }>;
}

const statusOptions = [
  { label: "Boshlanmagan", value: "NOT_STARTED" },
  { label: "Shartnoma qilingan", value: "CONTRACTED" },
  { label: "Boshlangan", value: "STARTED" },
  { label: "Yakunlangan", value: "FINISHED" },
];

const defaultColors = [
  { name: "Blue", code: "#3B82F6" },
  { name: "Red", code: "#EF4444" },
  { name: "Green", code: "#22C55E" },
  { name: "Orange", code: "#F97316" },
  { name: "Purple", code: "#A855F7" },
  { name: "Pink", code: "#EC4899" },
  { name: "Teal", code: "#14B8A6" },
  { name: "Yellow", code: "#EAB308" },
  { name: "Indigo", code: "#6366F1" },
  { name: "Cyan", code: "#06B6D4" },
];

export const BuildingDialog = ({
  open,
  onClose,
  onSubmit,
  building,
  moneyTypes,
}: BuildingDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<{
    name: string;
    contractNumber: string;
    startDate: string;
    endDate: string;
    totalAmount: number;
    totalAmountMoney: string;
    status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "SUSPENDED";
    comment: string;
    color: string;
  }>({
    name: "",
    contractNumber: "",
    startDate: "",
    endDate: "",
    totalAmount: 0,
    totalAmountMoney: "UZS",
    status: "NOT_STARTED",
    comment: "",
    color: "#3B82F6", // Default Blue
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Edit mode uchun ma'lumotlarni yuklash
  useEffect(() => {
    if (building) {
      setFormData({
        name: building.name || "",
        contractNumber: building.contractNumber || "",
        startDate: building.startDate || "",
        endDate: building.endDate || "",
        totalAmount: building.totalValue || 0,
        totalAmountMoney: building.totalAmountMoney || "UZS",
        status: building.status || "NOT_STARTED",
        comment: building.comment || "",
        color: building.color || "#3B82F6",
      });
    } else {
      setFormData({
        name: "",
        contractNumber: "",
        startDate: "",
        endDate: "",
        totalAmount: 0,
        totalAmountMoney: "UZS",
        status: "NOT_STARTED",
        comment: "",
        color: "#3B82F6",
      });
    }
    setErrors({});
  }, [building, open]);

  const moneyTypeOptions = moneyTypes.map((m) => ({
    label: m.code,
    value: String(m.id),
  }));

  // Validatsiya
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Majburiy maydonlar
    if (!formData.name.trim()) {
      newErrors.name = "Obyekt nomi kiritilishi shart";
    }

    if (!formData.contractNumber.trim()) {
      newErrors.contractNumber = "Shartnoma raqami kiritilishi shart";
    }

    if (!formData.startDate) {
      newErrors.startDate = "Boshlanish sanasi kiritilishi shart";
    }

    if (!formData.totalAmount || formData.totalAmount <= 0) {
      newErrors.totalAmount =
        "Umumiy summa majburiy va musbat son bo'lishi kerak";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);
    try {
      const moneyTypeId =
        moneyTypes.find((m) => m.code === formData.totalAmountMoney)?.id || 1;

      const submitData = {
        name: formData.name.trim(),
        status: formData.status,
        totalValue: formData.totalAmount,
        moneyTypeId,
        contractNumber: formData.contractNumber.trim(),
        startedDate: formData.startDate,
        endedDate: formData.endDate,
        lat: 0,
        lang: 0,
        comment: formData.comment.trim() || null,
        color: formData.color, // Rang qo'shildi
      };

      const result = await onSubmit(submitData);
      if (result.success) {
        onClose();
      } else {
        setErrors({ submit: result.error || "Хатолик юз берди" });
      }
    } catch (error: any) {
      // API xatolarida backend xabarini ko'rsatamiz (masalan, 409 Conflict)
      const apiMessage =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message;
      setErrors({ submit: apiMessage || "Хатолик юз берди" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {building ? "Объектни таҳрирлаш" : "Янги объект қўшиш"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <Label htmlFor="name">
              Объект номи <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              placeholder="Объект номи"
              className={errors.name ? "border-red-500" : ""}
            />
            {errors.name && (
              <p className="text-sm text-red-500 mt-1">{errors.name}</p>
            )}
          </div>

          {/* Contract Number */}
          <div>
            <Label htmlFor="contractNumber">
              Шартнома рақами <span className="text-red-500">*</span>
            </Label>
            <Input
              id="contractNumber"
              value={formData.contractNumber}
              onChange={(e) =>
                setFormData({ ...formData, contractNumber: e.target.value })
              }
              placeholder="Шартнома рақами"
              className={errors.contractNumber ? "border-red-500" : ""}
            />
            {errors.contractNumber && (
              <p className="text-sm text-red-500 mt-1">
                {errors.contractNumber}
              </p>
            )}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startDate">
                Бошланиш <span className="text-red-500">*</span>
              </Label>
              <Input
                id="startDate"
                type="date"
                value={formData.startDate}
                onChange={(e) =>
                  setFormData({ ...formData, startDate: e.target.value })
                }
                className={errors.startDate ? "border-red-500" : ""}
              />
              {errors.startDate && (
                <p className="text-sm text-red-500 mt-1">{errors.startDate}</p>
              )}
            </div>
            <div>
              <Label htmlFor="endDate">Тугаш</Label>
              <Input
                id="endDate"
                type="date"
                value={formData.endDate}
                onChange={(e) =>
                  setFormData({ ...formData, endDate: e.target.value })
                }
                className={errors.endDate ? "border-red-500" : ""}
              />
            </div>
          </div>

          {/* Total Amount */}
          <div>
            <Label htmlFor="totalAmount">
              Суммаси <span className="text-red-500">*</span>
            </Label>
            <div className="flex gap-2">
              <div className="flex-[2]">
                <FormattedNumberInput
                  value={formData.totalAmount}
                  onChange={(num) =>
                    setFormData({ ...formData, totalAmount: num })
                  }
                  placeholder="Сумма"
                  className="w-full"
                />
              </div>
              <div className="flex-1 min-w-[120px]">
                <EditableCombobox
                  value={
                    moneyTypes
                      .find((m) => m.code === formData.totalAmountMoney)
                      ?.id.toString() || "1"
                  }
                  options={moneyTypeOptions}
                  onChange={(newValue) => {
                    const money = moneyTypes.find(
                      (m) => m.id === Number(newValue),
                    );
                    if (money) {
                      setFormData({
                        ...formData,
                        totalAmountMoney: money.code,
                      });
                    }
                  }}
                  placeholder="Валюта"
                  allowCustomValue={false}
                />
              </div>
            </div>
            {errors.totalAmount && (
              <p className="text-sm text-red-500 mt-1">{errors.totalAmount}</p>
            )}
          </div>

          {/* Status */}
          <div>
            <Label htmlFor="status">Статус</Label>
            <Select
              value={formData.status}
              onValueChange={(value: any) =>
                setFormData({ ...formData, status: value })
              }
            >
              <SelectTrigger id="status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Color Picker */}
          <div>
            <Label>
              Ранг <span className="text-red-500">*</span>
            </Label>
            <div className="space-y-3">
              {/* Preset Colors */}
              <div className="flex flex-wrap gap-2">
                {defaultColors.map((color) => (
                  <button
                    key={color.code}
                    type="button"
                    onClick={() =>
                      setFormData({ ...formData, color: color.code })
                    }
                    className={`w-10 h-10 rounded-md border-2 transition-all ${
                      formData.color === color.code
                        ? "border-gray-900 scale-110"
                        : "border-gray-300 hover:border-gray-400"
                    }`}
                    style={{ backgroundColor: color.code }}
                    title={color.name}
                  />
                ))}
              </div>

              {/* Custom Color Picker */}
              <div className="flex items-center gap-3">
                <Label htmlFor="customColor" className="text-sm text-gray-600">
                  Бошқа ранг:
                </Label>
                <div className="flex items-center gap-2">
                  <input
                    id="customColor"
                    type="color"
                    value={formData.color}
                    onChange={(e) =>
                      setFormData({ ...formData, color: e.target.value })
                    }
                    className="w-12 h-10 rounded border border-gray-300 cursor-pointer"
                  />
                  <Input
                    value={formData.color.toUpperCase()}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (/^#[0-9A-F]{0,6}$/i.test(value)) {
                        setFormData({ ...formData, color: value });
                      }
                    }}
                    placeholder="#3B82F6"
                    className="w-28 uppercase"
                    maxLength={7}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Comment */}
          <div>
            <Label htmlFor="comment">Изоҳ</Label>
            <Input
              id="comment"
              value={formData.comment}
              onChange={(e) =>
                setFormData({ ...formData, comment: e.target.value })
              }
              placeholder="Изоҳ"
            />
          </div>

          {errors.submit && (
            <p className="text-sm text-red-500">{errors.submit}</p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Бекор қилиш
            </Button>
            <Button
              type="submit"
              disabled={
                loading ||
                !formData.name ||
                !formData.contractNumber ||
                !formData.startDate ||
                !formData.totalAmount ||
                !formData.color
              }
              className="bg-[#635bff] hover:bg-[#7200e0] text-white"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {building ? "Сақлаш" : "Қўшиш"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
