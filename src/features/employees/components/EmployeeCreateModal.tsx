import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useState, memo, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PhoneNumberInput } from "@/components/common/phone-number-input";
import { MultiSelectEditableCombobox } from "@/components/common/multi-select-editable-combobox";
import { EditableCombobox } from "@/components/common/editable-combobox";
import type { EmployeeCreateRequest } from "../types";
import FormattedNumberInput from "@/components/common/formatted-number-input";

interface EmployeeCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modalData: EmployeeCreateRequest;
  onModalDataChange: (data: EmployeeCreateRequest) => void;
  buildingOptions: Array<{ label: string; value: string }>;
  roleOptions: Array<{ label: string; value: string; name: string }>;
  onCreate: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onClose: () => void;
  isEditMode?: boolean;
}

const EmployeeCreateModalComponent = ({
  open,
  onOpenChange,
  modalData,
  onModalDataChange,
  buildingOptions,
  roleOptions,
  onCreate,
  onEdit,
  onDelete,
  onClose,
  isEditMode = false,
}: EmployeeCreateModalProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleFullNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onModalDataChange({ ...modalData, fullName: e.target.value });
    },
    [modalData, onModalDataChange],
  );

  const handleClose = useCallback(() => {
    onOpenChange(false);
    setIsLoading(false);
  }, [onOpenChange]);

  const handlePhoneChange = useCallback(
    (val: string) => {
      onModalDataChange({ ...modalData, phoneNumber: val });
    },
    [modalData, onModalDataChange],
  );

  const handlePasswordChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onModalDataChange({
        ...modalData,
        password: e.target.value,
      });
    },
    [modalData, onModalDataChange],
  );

  const handleStatusChange = useCallback(
    (val: string) => {
      onModalDataChange({
        ...modalData,
        status: val as "ACTIVE" | "DISABLED",
      });
    },
    [modalData, onModalDataChange],
  );

  const handleBuildingsChange = useCallback(
    (vals: string[]) => {
      onModalDataChange({
        ...modalData,
        buildingIds: vals.map((v) => Number(v)),
      });
    },
    [modalData, onModalDataChange],
  );

  const handleRoleChange = useCallback(
    (val: string) => {
      onModalDataChange({
        ...modalData,
        roles: val
          ? [
              {
                id: val,
                name:
                  roleOptions.find((role) => role.value === val)?.name || "",
              },
            ]
          : [],
      });
    },
    [modalData, onModalDataChange, roleOptions],
  );

  const handleSalaryChange = useCallback(
    (num: number | null) => {
      onModalDataChange({
        ...modalData,
        salary: num,
      });
    },
    [modalData, onModalDataChange],
  );

  const handleCommentChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onModalDataChange({ ...modalData, comment: e.target.value });
    },
    [modalData, onModalDataChange],
  );

  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  const roleValue = useMemo(
    () => (modalData.roles.length > 0 ? String(modalData.roles[0].id) : ""),
    [modalData.roles],
  );

  const buildingValues = useMemo(
    () => modalData.buildingIds.map((id) => String(id)),
    [modalData.buildingIds],
  );

  const isFormValid = useMemo(() => {
    return (
      modalData.fullName?.trim() &&
      modalData.phoneNumber?.trim() &&
      modalData.roles.length > 0 &&
      (isEditMode || modalData.password?.trim()) &&
      modalData.salary !== null &&
      modalData.salary !== 0
    );
  }, [modalData, isEditMode]);

  const handleSubmit = useCallback(async () => {
    setIsLoading(true);
    try {
      if (isEditMode && onEdit) {
        await onEdit();
      } else {
        await onCreate();
      }
    } finally {
      setIsLoading(false);
    }
  }, [isEditMode, onEdit, onCreate]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? "Ҳодимни таҳрирлаш" : "Янги ҳодим қўшиш"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="fullName">
                Ф.И.Ш <span className="text-red-500">*</span>
              </Label>
              <Input
                id="fullName"
                value={modalData.fullName}
                onChange={handleFullNameChange}
                placeholder="Тўлиқ исм"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="buildings">
                Роллар <span className="text-red-500">*</span>
              </Label>
              <div className="mt-1">
                <EditableCombobox
                  value={roleValue}
                  options={roleOptions}
                  onChange={handleRoleChange}
                  placeholder="Рол"
                  searchPlaceholder="Қидириш..."
                  allowCustomValue={false}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phoneNumber">
                Телефон рақами <span className="text-red-500">*</span>
              </Label>
              <PhoneNumberInput
                value={modalData.phoneNumber}
                onChange={handlePhoneChange}
                placeholder="+998 (XX) XXX-XX-XX"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="password">
                Парол {!isEditMode && <span className="text-red-500">*</span>}
                {isEditMode && (
                  <span className="text-xs text-gray-400 font-normal ml-1">
                    (ўзгартирмаса бўш қолдиринг)
                  </span>
                )}
              </Label>
              <div className="relative mt-1">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={modalData.password}
                  onChange={handlePasswordChange}
                  placeholder={isEditMode ? "Янги парол (ихтиёрий)" : "Парол"}
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="status">Статус</Label>
              <Select
                value={modalData.status}
                onValueChange={handleStatusChange}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Фаол</SelectItem>
                  <SelectItem value="DISABLED">Ўчирилган</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="buildings">Объектлар</Label>
              <div className="mt-1">
                <MultiSelectEditableCombobox
                  values={buildingValues}
                  options={buildingOptions}
                  onChange={handleBuildingsChange}
                  placeholder="Объектлар"
                  searchPlaceholder="Қидириш..."
                  allowCustomValue={false}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="status">
                Маош <span className="text-red-500">*</span>
              </Label>
              <FormattedNumberInput
                value={modalData.salary}
                onChange={handleSalaryChange}
                placeholder="Маош"
                className="w-full mt-1 text-xs"
                inputProps={{ onClick: (e: any) => e.stopPropagation() }}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="comment">Изоҳ</Label>
            <Textarea
              id="comment"
              value={modalData.comment || ""}
              onChange={handleCommentChange}
              placeholder="Қўшимча маълумот"
              className="mt-1 resize-none"
              rows={4}
            />
          </div>
        </div>

        <DialogFooter
          className={
            isEditMode && onDelete
              ? "sm:justify-between items-center w-full"
              : ""
          }
        >
          {isEditMode && onDelete && (
            <Button
              variant="destructive"
              onClick={onDelete}
              className="w-full sm:w-auto mb-2 sm:mb-0"
            >
              Ўчириш
            </Button>
          )}
          <div className="flex w-full sm:w-auto flex-col-reverse sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="w-full sm:w-auto"
            >
              Бекор қилиш
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!isFormValid || isLoading}
              className="bg-[#635bff] hover:bg-[#7200e0] text-white w-full sm:w-auto mb-2 sm:mb-0"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                </>
              ) : (
                isEditMode ? "Сақлаш" : "Қўшиш"
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const EmployeeCreateModal = memo(EmployeeCreateModalComponent);
