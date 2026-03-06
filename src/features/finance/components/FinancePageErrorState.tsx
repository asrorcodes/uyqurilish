/**
 * Moliya sahifasi – xatolik holati va "Qayta yuklash" tugmasi.
 */
import { memo } from 'react';
import { Button } from '@/components/ui/button';

interface FinancePageErrorStateProps {
  error: string;
  onRetry: () => void;
}

export const FinancePageErrorState = memo(function FinancePageErrorState({
  error,
  onRetry,
}: FinancePageErrorStateProps) {
  return (
    <div className="w-full h-96 flex items-center justify-center">
      <div className="text-center text-red-600">
        <p className="text-lg font-semibold mb-2">Xatolik yuz berdi</p>
        <p>{error}</p>
        <Button onClick={onRetry} className="mt-4">
          Qayta yuklash
        </Button>
      </div>
    </div>
  );
});
