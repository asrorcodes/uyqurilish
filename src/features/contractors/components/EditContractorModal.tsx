import { useQuery } from "@tanstack/react-query";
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
import type { CreateContractorFormData } from "./CreateContractorModal";

const EMPTY_FORM: CreateContractorFormData = {
  name: "",
  responsiblePerson: "",
  phone: "",
  moneyTypeId: null,
};

interface EditContractorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formData: CreateContractorFormData;
  onFormDataChange: (data: CreateContractorFormData) => void;
  onSave: () => void | Promise<void>;
}

export const EditContractorModal = ({
  open,
  onOpenChange,
  formData,
  onFormDataChange,
  onSave,
}: EditContractorModalProps) => {
  const { data: moneyTypesData } = useQuery({
    queryKey: ["moneys/types"],
    queryFn: getMoneyTypes,
    enabled: open,
  });
  const moneyTypes = moneyTypesData?.data ?? [];

  const handleClose = () => {
    onOpenChange(false);
    onFormDataChange(EMPTY_FORM);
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
            Контрагентни таҳрирлаш
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="edit-name">Номи *</Label>
            <Input
              id="edit-name"
              value={formData.name}
              onChange={(e) =>
                onFormDataChange({ ...formData, name: e.target.value })
              }
              placeholder="Контрагент номи"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="edit-responsiblePerson">Контакт шахс *</Label>
            <Input
              id="edit-responsiblePerson"
              value={formData.responsiblePerson}
              onChange={(e) =>
                onFormDataChange({
                  ...formData,
                  responsiblePerson: e.target.value,
                })
              }
              placeholder="Исм фамилия"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="edit-phone">Телефон *</Label>
            <PhoneNumberInput
              value={formData.phone}
              onChange={(value) =>
                onFormDataChange({ ...formData, phone: value })
              }
              className="mt-1"
              inputProps={{ placeholder: "+998 ..." }}
            />
          </div>
          <div>
            <Label htmlFor="edit-moneyTypeId">Пул тури *</Label>
            <Select
              value={
                formData.moneyTypeId != null ? String(formData.moneyTypeId) : ""
              }
              onValueChange={(value) =>
                onFormDataChange({
                  ...formData,
                  moneyTypeId: value ? Number(value) : null,
                })
              }
            >
              <SelectTrigger id="edit-moneyTypeId" className="mt-1">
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
            onClick={onSave}
            disabled={
              !formData.name ||
              !formData.responsiblePerson ||
              !formData.phone ||
              !formData.moneyTypeId
            }
            className="bg-[#635bff] hover:bg-[#7200e0] text-white"
          >
            Сақлаш
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
