import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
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
import { PhoneNumberInput } from "@/components/common/phone-number-input";
import { getMoneyTypes } from "../api/contractorsApi";
import { cn } from "@/lib/utils";

export interface CreateContractorFormData {
  name: string;
  responsiblePerson: string;
  phone: string;
  moneyTypeId: number | null;
}

const EMPTY_FORM: CreateContractorFormData = {
  name: "",
  responsiblePerson: "",
  phone: "",
  moneyTypeId: null,
};

interface CreateContractorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formData: CreateContractorFormData;
  onFormDataChange: (data: CreateContractorFormData) => void;
  onSave: () => void | Promise<void>;
}

export const CreateContractorModal = ({
  open,
  onOpenChange,
  formData,
  onFormDataChange,
  onSave,
}: CreateContractorModalProps) => {
  const [errors, setErrors] = useState<
    Partial<Record<keyof CreateContractorFormData, boolean>>
  >({});

  const { data: moneyTypesData } = useQuery({
    queryKey: ["moneys/types"],
    queryFn: getMoneyTypes,
    enabled: open,
  });
  const moneyTypes = moneyTypesData?.data ?? [];

  const handleClose = () => {
    onOpenChange(false);
    onFormDataChange(EMPTY_FORM);
    setErrors({});
  };

  const validate = () => {
    const newErrors: Partial<Record<keyof CreateContractorFormData, boolean>> =
      {};
    if (!formData.name.trim()) newErrors.name = true;
    if (!formData.responsiblePerson.trim()) newErrors.responsiblePerson = true;
    if (!formData.phone.trim()) newErrors.phone = true;
    if (formData.moneyTypeId == null) newErrors.moneyTypeId = true;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (validate()) {
      await onSave();
    }
  };

  const handleChange = (
    field: keyof CreateContractorFormData,
    value: string | number | null,
  ) => {
    onFormDataChange({ ...formData, [field]: value });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: false }));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Янги контрагент
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="name">
              Номи <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              placeholder="Контрагент номи"
              className={cn(
                "mt-1",
                errors.name && "border-red-500 focus-visible:ring-red-500",
              )}
            />
          </div>
          <div>
            <Label htmlFor="responsiblePerson">
              Контакт шахс <span className="text-red-500">*</span>
            </Label>
            <Input
              id="responsiblePerson"
              value={formData.responsiblePerson}
              onChange={(e) =>
                handleChange("responsiblePerson", e.target.value)
              }
              placeholder="Исм фамилия"
              className={cn(
                "mt-1",
                errors.responsiblePerson &&
                  "border-red-500 focus-visible:ring-red-500",
              )}
            />
          </div>
          <div>
            <Label htmlFor="phone">
              Телефон <span className="text-red-500">*</span>
            </Label>
            <PhoneNumberInput
              value={formData.phone}
              onChange={(value) => handleChange("phone", value)}
              className="mt-1"
              error={!!errors.phone}
              inputProps={{ placeholder: "+998 ..." }}
            />
          </div>
          <div>
            <Label htmlFor="moneyTypeId">
              Пул тури <span className="text-red-500">*</span>
            </Label>
            <Select
              value={
                formData.moneyTypeId != null ? String(formData.moneyTypeId) : ""
              }
              onValueChange={(value) =>
                handleChange("moneyTypeId", value ? Number(value) : null)
              }
            >
              <SelectTrigger
                id="moneyTypeId"
                className={cn(
                  "mt-1",
                  errors.moneyTypeId && "border-red-500 focus:ring-red-500",
                )}
              >
                <SelectValue placeholder="Пул турини танланг" />
              </SelectTrigger>
              <SelectContent>
                {moneyTypes.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.name} ({t.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Бекор қилиш
          </Button>
          <Button
            onClick={handleSave}
            className="bg-[#635bff] hover:bg-[#7200e0] text-white"
            disabled={
              !formData.name ||
              !formData.responsiblePerson ||
              formData.phone.trim().length !== 13 ||
              !formData.moneyTypeId
            }
          >
            Сақлаш
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
