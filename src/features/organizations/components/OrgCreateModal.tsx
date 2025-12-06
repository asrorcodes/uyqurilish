import { Upload } from 'lucide-react';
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
import type { OrganizationCreateRequest, TariffItem } from '../types';

interface OrganizationCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modalData: OrganizationCreateRequest;
  onModalDataChange: (data: OrganizationCreateRequest) => void;
  tariffs: Array<TariffItem>;
  onCreate: () => void;
  onClose: () => void;
  isEditing: boolean;
}

export const OrganizationCreateModal = ({
  open,
  onOpenChange,
  modalData,
  onModalDataChange,
  tariffs,
  onCreate,
  onClose,
  isEditing
}: OrganizationCreateModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Янги ташкилот қўшиш</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Rasm yuklash (Optional) */}
          {isEditing && <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center opacity-50 pointer-events-none cursor-not-allowed">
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
          </div>}

          {/* Row 1: Раҳбар Ф.И.Ш va Ташкилот номи */}
          <div className="grid grid-cols-2 gap-4">
            {/* Ф.И.Ш */}
            <div>
              <Label htmlFor="ownerFullName">
                Раҳбар Ф.И.Ш <span className="text-red-500">*</span>
              </Label>
              <Input
                id="ownerFullName"
                value={modalData.ownerFullName}
                onChange={(e) =>
                  onModalDataChange({
                    ...modalData,
                    ownerFullName: e.target.value,
                  })
                }
                placeholder="Тўлиқ исм"
                className="mt-1"
              />
            </div>

            {/* номи */}
            <div>
              <Label htmlFor="name">
                Ташкилот номи <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                type="text"
                value={modalData.name}
                onChange={(e) =>
                  onModalDataChange({ ...modalData, name: e.target.value })
                }
                placeholder="Ташкилот номини киритинг"
                className="mt-1"
              />
            </div>
          </div>

          {/* Row 2: Телефон рақами va ИНН */}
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

            {/* ИНН */}
            <div>
              <Label htmlFor="innNumber">ИНН</Label>
              <div className="mt-1">
                <Input
                  id="innNumber"
                  type="text"
                  value={modalData.innNumber || ''}
                  onChange={(e) =>
                    onModalDataChange({
                      ...modalData,
                      innNumber: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>
          </div>

          {/* Row 3: Електрон почта ва Бизнес тури */}
          <div className="grid grid-cols-2 gap-4">
            {/* Електрон почта */}
            <div>
              <Label htmlFor="email">Електрон почта</Label>
              <Input
                id="email"
                type="email"
                value={modalData.email || ''}
                onChange={(e) =>
                  onModalDataChange({ ...modalData, email: e.target.value })
                }
                className="mt-1"
              />
            </div>

            {/* Бизнес тури */}
            <div>
              <Label htmlFor="businessType">Бизнес тури</Label>
              <Input
                id="businessType"
                type="text"
                value={modalData.businessType || ''}
                onChange={(e) =>
                  onModalDataChange({
                    ...modalData,
                    businessType: e.target.value,
                  })
                }
                placeholder="Ташкилотнинг бизнес тури"
                className="mt-1"
              />
            </div>
          </div>

          {/* Row 4: Манзил */}
          <div className="grid grid-cols-1">
            {/* Манзил */}
            <div>
              <Label htmlFor="address">Манзил</Label>
              <Input
                id="address"
                type="text"
                value={modalData.address || ''}
                onChange={(e) =>
                  onModalDataChange({ ...modalData, address: e.target.value })
                }
                className="mt-1"
              />
            </div>
          </div>

          {/* Row 5: Статус va Тарифф */}
          <div className="grid grid-cols-2 gap-4">
            {/* Статус */}
            <div>
              <Label htmlFor="status">Статус</Label>
              <Select
                value={modalData.status || ''}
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

            {/* Тариф */}
            <div>
              <Label>Тариф</Label>
              <Select
                value={modalData.tariff ? String(modalData.tariff.id) : ''}
                onValueChange={(val) => {
                  const selected = tariffs.find((t) => t.id === Number(val));

                  onModalDataChange({
                    ...modalData,
                    tariff: selected || null,
                  });
                }}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Тарифни танланг" />
                </SelectTrigger>

                <SelectContent>
                  {tariffs.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.name} — {t.cost} so'm
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Row 6 : Веб-сайт */}
          <div className="grid grid-cols-1">
            {/* Веб-сайт */}
            <div>
              <Label htmlFor="website">Веб-сайт</Label>
              <Input
                id="website"
                type="url"
                value={modalData.website || ''}
                onChange={(e) =>
                  onModalDataChange({ ...modalData, website: e.target.value })
                }
                className="mt-1"
              />
            </div>
          </div>

          {/* Row 7: Бошланиш санаси ва Тугаш  санаси*/}
          <div className="grid grid-cols-2 gap-4">
            {/* Бошланиш санаси */}
            <div>
              <Label htmlFor="startDate">Бошланиш санаси</Label>
              <Input
                id="startDate"
                type="date"
                value={modalData.startDate || ''}
                onChange={(e) =>
                  onModalDataChange({ ...modalData, startDate: e.target.value })
                }
                className="mt-1"
              />
            </div>

            {/* Тугаш санаси */}
            <div>
              <Label htmlFor="startDate">Тугаш санаси</Label>
              <Input
                id="endDate"
                type="date"
                value={modalData.endDate || ''}
                onChange={(e) =>
                  onModalDataChange({ ...modalData, endDate: e.target.value })
                }
                className="mt-1"
              />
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
            {isEditing ? 'Ўзгартириш' : 'Қўшиш'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
