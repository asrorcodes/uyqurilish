import { Eye, EyeOff, Upload } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PhoneNumberInput } from '@/components/common/inputs/PhoneNumberInput';
import { MultiSelectEditableCombobox } from '@/components/common/MultiSelectEditableCombobox';
import type { EmployeeCreateRequest } from '../types';
import FormattedNumberInput from '@/components/common/inputs/FormattedNumberInput';

interface EmployeeCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modalData: EmployeeCreateRequest;
  onModalDataChange: (data: EmployeeCreateRequest) => void;
  buildingOptions: Array<{ label: string; value: string }>;
  roleOptions: Array<{ label: string; value: string }>;
  onCreate: () => void;
  onClose: () => void;
}

export const EmployeeCreateModal = ({
  open,
  onOpenChange,
  modalData,
  onModalDataChange,
  buildingOptions,
  roleOptions,
  onCreate,
  onClose,
}: EmployeeCreateModalProps) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Янги ҳодим қўшиш</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Rasm yuklash (Optional) */}
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center opacity-50 pointer-events-none cursor-not-allowed">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
                <span className="text-3xl">👤</span>
              </div>
              <div className="flex-1">
                <Button variant="outline" className="w-full">
                  <Upload className="mr-2" size={16} />
                  Расм юклаш
                </Button>
                <p className="text-xs text-gray-500 mt-1">Макс: 5МВ</p>
              </div>
            </div>
          </div>

          {/* Row 1: Ф.И.Ш va Телефон рақами */}
          <div className="grid grid-cols-2 gap-4">
            {/* Ф.И.Ш */}
            <div>
              <Label htmlFor="fullName">
                Ф.И.Ш <span className="text-red-500">*</span>
              </Label>
              <Input
                id="fullName"
                value={modalData.fullName}
                onChange={(e) =>
                  onModalDataChange({ ...modalData, fullName: e.target.value })
                }
                placeholder="Тўлиқ исм"
                className="mt-1"
              />
            </div>

            {/* Касби */}
            <div>
              <Label htmlFor="jobTitle">
                Касби <span className="text-red-500">*</span>
              </Label>
              <Input
                id="jobTitle"
                type="text"
                value={modalData.jobTitle}
                onChange={(e) =>
                  onModalDataChange({ ...modalData, jobTitle: e.target.value })
                }
                placeholder="Касби"
                className="mt-1"
              />
            </div>
          </div>

          {/* Row 2: Касби va Парол */}
          <div className="grid grid-cols-2 gap-4">
            {/* Телефон рақами */}
            <div>
              <Label htmlFor="phoneNumber">
                Телефон рақами <span className="text-red-500">*</span>
              </Label>
              <PhoneNumberInput
                value={modalData.phoneNumber}
                onChange={(val) =>
                  onModalDataChange({ ...modalData, phoneNumber: val })
                }
                placeholder="+998 (XX) XXX-XX-XX"
                className="mt-1"
              />
            </div>

            {/* Парол */}
            <div>
              <Label htmlFor="password">
                Парол <span className="text-red-500">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={modalData.password}
                  onChange={(e) =>
                    onModalDataChange({
                      ...modalData,
                      password: e.target.value,
                    })
                  }
                  placeholder="Парол"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          {/* Row 3: Статус va Объектлар */}
          <div className="grid grid-cols-2 gap-4">
            {/* Статус */}
            <div>
              <Label htmlFor="status">Статус</Label>
              <Select
                value={modalData.status}
                onValueChange={(val) => {
                  onModalDataChange({
                    ...modalData,
                    status: val as 'ACTIVE' | 'DISABLED',
                  });
                }}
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

            {/* Объектлар */}
            <div>
              <Label htmlFor="buildings">Объектлар</Label>
              <div className="mt-1">
                <MultiSelectEditableCombobox
                  values={modalData.buildingIds.map((id) => String(id))}
                  options={buildingOptions}
                  onChange={(vals) =>
                    onModalDataChange({
                      ...modalData,
                      buildingIds: vals.map((v) => Number(v)),
                    })
                  }
                  placeholder="Объектлар"
                  searchPlaceholder="Қидириш..."
                  allowCustomValue={false}
                />
              </div>
            </div>
          </div>

          {/* Row 4: Маош va Роллар */}
          <div className="grid grid-cols-2 gap-4">
            {/* Маош */}
            <div>
              <Label htmlFor="status">Маош</Label>
              <FormattedNumberInput
                value={modalData.salary}
                onChange={(num) =>
                  onModalDataChange({
                    ...modalData,
                    salary: num,
                  })
                }
                placeholder="Маош"
                className="w-full mt-1 text-xs"
                inputProps={{ onClick: (e: any) => e.stopPropagation() }}
              />
            </div>

            {/* Роллар */}
            <div>
              <Label htmlFor="buildings">Роллар</Label>
              <div className="mt-1">
                <MultiSelectEditableCombobox
                  values={modalData.roles.map((role) => String(role.id))}
                  options={roleOptions}
                  onChange={(vals) => {
                    onModalDataChange({
                      ...modalData,
                      roles: vals.map((v) => ({
                        id: v,
                        name:
                          roleOptions.find((role) => role.value === v)?.label ||
                          '',
                      })),
                    });
                  }}
                  placeholder="Роллар"
                  searchPlaceholder="Қидириш..."
                  allowCustomValue={false}
                />
              </div>
            </div>
          </div>

          {/* Изоҳ - full width */}
          <div>
            <Label htmlFor="comment">Изоҳ</Label>
            <Textarea
              id="comment"
              value={modalData.comment || ''}
              onChange={(e) =>
                onModalDataChange({ ...modalData, comment: e.target.value })
              }
              placeholder="Қўшимча маълумот"
              className="mt-1 resize-none"
              rows={4}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Бекор қилиш
          </Button>
          <Button
            onClick={onCreate}
            className="bg-[#635bff] hover:bg-[#7200e0] text-white"
          >
            Қўшиш
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
