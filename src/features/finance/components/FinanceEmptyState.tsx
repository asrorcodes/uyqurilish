/**
 * Tranzaksiyalar bo'sh – "Tranzaksiyalar topilmadi" va "Yangi qo'shish" tugmasi.
 */
import { memo } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FinanceEmptyStateProps {
  onAddNew: () => void;
}

export const FinanceEmptyState = memo(function FinanceEmptyState({
  onAddNew,
}: FinanceEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="text-center">
        <div className="mx-auto h-16 w-16 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center mb-4">
          <svg
            className="h-8 w-8 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <h3 className="mt-2 text-base font-semibold text-gray-900">
          Транзакциялар топилмади
        </h3>
        <p className="mt-2 text-sm text-gray-500 max-w-sm mx-auto">
          Янги транзакция қўшиш учун юқоридаги &quot;Янги қўшиш&quot; тугмасини
          босинг ёки филтрларни текширинг
        </p>
        <div className="mt-6">
          <Button
            onClick={onAddNew}
            className="bg-[#635bff] hover:bg-[#7200e0] text-white"
          >
            <Plus size={18} className="mr-2" />
            Янги қўшиш
          </Button>
        </div>
      </div>
    </div>
  );
});
