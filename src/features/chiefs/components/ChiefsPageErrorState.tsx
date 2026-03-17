/**
 * Brigadirlar sahifasi – xatolik holati va "Қайта юклаш" tugmasi.
 */
import { memo } from 'react';
import { Button } from '@/components/ui/button';

interface ChiefsPageErrorStateProps {
  error: string;
  onRetry: () => void;
}

export const ChiefsPageErrorState = memo(function ChiefsPageErrorState({
  error,
  onRetry,
}: ChiefsPageErrorStateProps) {
  return (
    <div className="w-full h-96 flex items-center justify-center">
      <div className="text-center text-red-600">
        <p className="text-lg font-semibold mb-2">Хатолик юз берди</p>
        <p>{error}</p>
        <Button onClick={onRetry} className="mt-4">
          Қайта юклаш
        </Button>
      </div>
    </div>
  );
});
