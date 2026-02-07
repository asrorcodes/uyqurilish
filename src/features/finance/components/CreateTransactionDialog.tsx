import { useState, useEffect, useCallback } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { X, Plus, Upload } from 'lucide-react';
import type { EmployeeItem } from '@/features/employees/types';

interface TransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buildings?: Array<{ id: number; name: string }>;
  responsiblePersons?: EmployeeItem[];
  onSuccess?: () => void;
  initialData?: any; // For edit mode
}

export const TransactionDialog = ({
  open,
  onOpenChange,
  buildings = [],
  responsiblePersons = [],
  onSuccess,
  initialData,
}: TransactionDialogProps) => {
  const [transactionType, setTransactionType] = useState<'income' | 'expense'>(
    'expense'
  );
  const [dateTime, setDateTime] = useState('');
  const [amount, setAmount] = useState('');
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [responsiblePersonId, setResponsiblePersonId] = useState<number | null>(
    null
  );
  const [tagInput, setTagInput] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Set current datetime on dialog open
  useEffect(() => {
    if (open) {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      setDateTime(`${year}-${month}-${day}T${hours}:${minutes}`);

      // Reset form if no initial data
      if (!initialData) {
        setTransactionType('expense');
        setAmount('');
        setBuildingId(null);
        setResponsiblePersonId(null);
        setSelectedTags([]);
        setNotes('');
        setIsConfirmed(false);
        setSelectedFile(null);
      }
    }
  }, [open, initialData]);

  // Format amount with thousand separators
  const formatAmount = (value: string) => {
    const numbers = value.replace(/[^\d]/g, '');
    if (!numbers) return '';
    return numbers.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const handleAmountChange = (value: string) => {
    const formatted = formatAmount(value);
    setAmount(formatted);
  };

  const handleAddTag = useCallback(() => {
    const trimmedTag = tagInput.trim();
    if (trimmedTag && !selectedTags.includes(trimmedTag)) {
      setSelectedTags([...selectedTags, trimmedTag]);
      setTagInput('');
    }
  }, [tagInput, selectedTags]);

  const handleRemoveTag = (tagToRemove: string) => {
    setSelectedTags(selectedTags.filter((tag) => tag !== tagToRemove));
  };

  const handleTagInputKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleSubmit = () => {
    // Validation
    if (!amount) {
      alert('Miqdorni kiriting');
      return;
    }

    const rawAmount = parseFloat(amount.replace(/,/g, ''));

    // Prepare data
    const transactionData = {
      type: transactionType,
      dateTime,
      amount: rawAmount,
      currency: 'UZS',
      buildingId,
      responsiblePersonId,
      tags: selectedTags,
      notes,
      status: isConfirmed ? 'accepted' : 'pending',
      file: selectedFile,
    };

    console.log('Transaction data:', transactionData);

    // Call API or parent callback
    if (onSuccess) {
      onSuccess();
    }

    onOpenChange(false);
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="px-6 py-5 border-b">
          <DialogTitle className="text-lg font-semibold">
            {initialData ? 'Operatsiyani tahrirlash' : "Operatsiya qo'shish"}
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
                onClick={() => setTransactionType('income')}
                className={`
                  py-2.5 px-4 rounded-md text-sm font-medium transition-all duration-200
                  flex items-center justify-center gap-2
                  ${
                    transactionType === 'income'
                      ? 'bg-green-500 text-white shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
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
                onClick={() => setTransactionType('expense')}
                className={`
                  py-2.5 px-4 rounded-md text-sm font-medium transition-all duration-200
                  flex items-center justify-center gap-2
                  ${
                    transactionType === 'expense'
                      ? 'bg-red-500 text-white shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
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
              Sana va vaqt
            </Label>
            <Input
              id="datetime"
              type="datetime-local"
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
              className="w-full"
            />
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <Label
              htmlFor="amount"
              className="text-sm font-medium text-gray-600"
            >
              Miqdor <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <Input
                id="amount"
                type="text"
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="0"
                className="text-right pr-14 font-semibold text-base"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-500 pointer-events-none">
                UZS
              </span>
            </div>
          </div>

          {/* Building and Responsible Person */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label
                htmlFor="building"
                className="text-sm font-medium text-gray-600"
              >
                Bino
              </Label>
              <Select
                value={buildingId?.toString() || ''}
                onValueChange={(value) => setBuildingId(Number(value))}
              >
                <SelectTrigger id="building">
                  <SelectValue placeholder="Tanlanmagan" />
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
                value={responsiblePersonId?.toString() || ''}
                onValueChange={(value) => setResponsiblePersonId(Number(value))}
              >
                <SelectTrigger id="responsible">
                  <SelectValue placeholder="Tanlanmagan" />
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

          {/* Tags */}
          <div className="space-y-2">
            <Label htmlFor="tags" className="text-sm font-medium text-gray-600">
              Teglar
            </Label>
            <div className="relative">
              <Input
                id="tags"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={handleTagInputKeyPress}
                placeholder="Teg qidirish yoki qo'shish..."
                className="pr-10"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center bg-[#635bff] text-white rounded-md hover:bg-[#5248e6] transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {selectedTags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {selectedTags.map((tag) => (
                  <div
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-50 text-[#635bff] rounded-lg text-sm font-medium animate-in fade-in zoom-in duration-200"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="w-4 h-4 flex items-center justify-center rounded-full hover:bg-indigo-200 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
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
              onClick={() => document.getElementById('file-input')?.click()}
              className="border-2 border-dashed border-gray-300 rounded-lg p-5 text-center cursor-pointer hover:border-[#635bff] hover:bg-gray-50 transition-colors"
            >
              <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <p className="text-sm text-gray-600">
                {selectedFile
                  ? selectedFile.name
                  : 'Fayl tanlang yoki bu yerga torting'}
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
                    ? 'bg-green-50 text-green-700'
                    : 'bg-amber-50 text-amber-700'
                }
              `}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isConfirmed ? 'bg-green-500' : 'bg-amber-500'
                }`}
              />
              {isConfirmed ? 'Tasdiqlangan' : 'Kutilmoqda'}
            </div>
          </div>
        </div>

        <DialogFooter className="px-6 py-4 border-t">
          <div className="flex gap-3 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="flex-1"
            >
              Bekor qilish
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={!amount}
              className="flex-1 bg-[#635bff] hover:bg-[#5248e6] text-white"
            >
              {initialData ? 'Saqlash' : "Qo'shish"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
