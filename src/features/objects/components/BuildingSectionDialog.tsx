import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EditableCombobox } from '@/components/common/EditableCombobox';
import FormattedNumberInput from '@/components/common/inputs/FormattedNumberInput';
import type { BuildingSection } from '@/types/buildSection';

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
  }) => Promise<{ success: boolean; error?: string }>;
  section?: BuildingSection | null;
  moneyTypes: Array<{ id: number; code: string }>;
}

export const BuildingSectionDialog = ({
  open,
  onClose,
  onSubmit,
  section,
  moneyTypes,
}: BuildingSectionDialogProps) => {
  const [name, setName] = useState('');
  const [totalValue, setTotalValue] = useState<number | null>(null);
  const [moneyTypeId, setMoneyTypeId] = useState<number | null>(null);
  const [contractNumber, setContractNumber] = useState('');
  const [startedDate, setStartedDate] = useState('');
  const [endedDate, setEndedDate] = useState('');
  const [loading, setLoading] = useState(false);

  const moneyTypeOptions = moneyTypes.map((m) => ({
    label: m.code,
    value: String(m.id),
  }));

  useEffect(() => {
    if (section) {
      setName(section.name || '');
      setTotalValue(section.totalAmount || null);
      setMoneyTypeId(
        moneyTypes.find((m) => m.code === section.totalAmountMoney)?.id ||
          null
      );
      setContractNumber(section.contractNumber || '');
      setStartedDate(section.startDate || '');
      setEndedDate(section.endDate || '');
    } else {
      setName('');
      setTotalValue(null);
      setMoneyTypeId(null);
      setContractNumber('');
      setStartedDate('');
      setEndedDate('');
    }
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
        contractNumber: contractNumber.trim() || null,
        startedDate: startedDate || null,
        endedDate: endedDate || null,
      });

      if (result.success) {
        onClose();
      }
    } catch (error) {
      console.error('Submit error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {section ? "Bo'limni tahrirlash" : "Yangi bo'lim qo'shish"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="name">
              Bo'lim nomi <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Bo'lim nomi"
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="totalValue">Umumiy summa</Label>
              <FormattedNumberInput
                value={totalValue || 0}
                onChange={(value) => setTotalValue(value || null)}
                placeholder="Summa"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="moneyType">Valyuta</Label>
              <EditableCombobox
                value={moneyTypeId?.toString() || ''}
                options={moneyTypeOptions}
                onChange={(value) => setMoneyTypeId(Number(value) || null)}
                placeholder="Valyuta"
                allowCustomValue={false}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="contractNumber">Shartnoma raqami</Label>
            <Input
              id="contractNumber"
              value={contractNumber}
              onChange={(e) => setContractNumber(e.target.value)}
              placeholder="Shartnoma raqami"
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startedDate">Boshlanish sanasi</Label>
              <Input
                id="startedDate"
                type="date"
                value={startedDate}
                onChange={(e) => setStartedDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="endedDate">Tugash sanasi</Label>
              <Input
                id="endedDate"
                type="date"
                value={endedDate}
                onChange={(e) => setEndedDate(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Bekor qilish
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || !name.trim()}
            className="bg-[#635bff] hover:bg-[#5548e6] text-white"
          >
            {loading ? 'Saqlanmoqda...' : 'Saqlash'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

