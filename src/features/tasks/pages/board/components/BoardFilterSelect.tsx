import { memo } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface BoardFilterSelectProps {
  value?: number | null;
  onChange: (value: number | null) => void;
  options: readonly { id: number; name: string }[];
  placeholder: string;
  allLabel: string;
  disabled?: boolean;
  className?: string;
}

export const BoardFilterSelect = memo(
  ({
    value,
    onChange,
    options,
    placeholder,
    allLabel,
    disabled = false,
    className = 'w-[180px] h-9 text-sm',
  }: BoardFilterSelectProps) => {
    return (
      <Select
        value={value?.toString() || 'all'}
        onValueChange={(val) => onChange(val === 'all' ? null : Number(val))}
        disabled={disabled}
      >
        <SelectTrigger className={className}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="max-h-[350px]">
          <SelectItem value="all">{allLabel}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.id} value={String(option.id)}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }
);

BoardFilterSelect.displayName = 'BoardFilterSelect';
