import { Copy, Check, Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { PhoneNumberInput } from '@/components/common/inputs/PhoneNumberInput';
import { MultiSelectEditableCombobox } from '@/components/common/MultiSelectEditableCombobox';
import type { ChiefItem } from '../types/index';
import { formatPhoneDisplay } from '../utils/chiefUtils';

interface CellRendererProps {
  value: any;
  row: ChiefItem;
  isEditing: boolean;
  editingData: Partial<ChiefItem>;
  onCellEdit: (field: keyof ChiefItem, value: any) => void;
}

interface StatusRendererProps {
  value: any;
  row: ChiefItem;
  isEditing: boolean;
  editingData: Partial<ChiefItem>;
  onCellEdit: (field: keyof ChiefItem, value: any) => void;
}

interface PhoneCellProps extends CellRendererProps {
  copiedPhone: number | null;
  onCopyPhone: (phone: string, chiefId: number, password?: string) => void;
}

interface PasswordCellProps extends CellRendererProps {
  isVisible: boolean;
  showPasswordEdit: boolean;
  onToggleVisibility: (chiefId: number) => void;
  onTogglePasswordEdit: () => void;
}

interface BuildingCellProps extends CellRendererProps {
  buildingOptions: Array<{ label: string; value: string }>;
}

export const FullNameCell = ({
  value,
  row: _row,
  isEditing,
  editingData,
  onCellEdit,
}: CellRendererProps) => {
  if (isEditing) {
    return (
      <Input
        type="text"
        value={editingData.fullName || value || ''}
        onChange={(e) => onCellEdit('fullName', e.target.value)}
        className="w-full h-8 text-xs"
        placeholder="Ф.И.Ш"
        onClick={(e) => e.stopPropagation()}
      />
    );
  }
  return (
    <span className="max-w-[25ch] block truncate text-sm cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">
      {value || <span className="text-gray-400 italic">Bo'sh</span>}
    </span>
  );
};

export const PhoneCell = ({
  value,
  row,
  isEditing,
  editingData,
  onCellEdit,
  copiedPhone,
  onCopyPhone,
}: PhoneCellProps) => {
  if (isEditing) {
    return (
      <PhoneNumberInput
        value={editingData.phoneNumber!}
        onChange={(val) => onCellEdit('phoneNumber', val)}
        placeholder="+998 (XX) XXX-XX-XX"
        className="w-full h-8 text-xs"
        inputProps={{ onClick: (e: any) => e.stopPropagation() }}
      />
    );
  }
  return (
    <div className="w-[180px] flex items-center justify-between gap-2 group">
      <span className="text-sm cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">
        {formatPhoneDisplay(value)}
      </span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onCopyPhone(value, row.id, row.password);
        }}
        className="transition-opacity p-1 hover:bg-[#8300ff]/20 rounded"
        title="Telefon va parolni nusxalash"
      >
        {copiedPhone === row.id ? (
          <Check size={14} className="text-green-600" />
        ) : (
          <Copy size={14} className="text-gray-500" />
        )}
      </button>
    </div>
  );
};

export const PasswordCell = ({
  value,
  row,
  isEditing,
  editingData,
  onCellEdit,
  isVisible,
  showPasswordEdit,
  onToggleVisibility,
  onTogglePasswordEdit,
}: PasswordCellProps) => {
  if (isEditing) {
    return (
      <div className="relative">
        <Input
          type={showPasswordEdit ? 'text' : 'password'}
          value={editingData.password || value || ''}
          onChange={(e) => onCellEdit('password', e.target.value)}
          className="w-full h-8 text-xs pr-8"
          placeholder="Парол"
          onClick={(e) => e.stopPropagation()}
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePasswordEdit();
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
        >
          {showPasswordEdit ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-2 group">
      <span className="text-sm font-mono cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">
        {isVisible ? value || '••••••••' : '••••••••'}
      </span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleVisibility(row.id);
        }}
        className="transition-opacity p-1 hover:bg-[#8300ff]/20 rounded"
        title={isVisible ? 'Yashirish' : "Ko'rsatish"}
      >
        {isVisible ? (
          <EyeOff size={14} className="text-gray-500" />
        ) : (
          <Eye size={14} className="text-gray-500" />
        )}
      </button>
    </div>
  );
};

export const JobTitleCell = ({
  value,
  row: _row,
  isEditing,
  editingData,
  onCellEdit,
}: CellRendererProps) => {
  if (isEditing) {
    return (
      <Input
        type="text"
        value={editingData.jobTitle || value || ''}
        onChange={(e) => onCellEdit('jobTitle', e.target.value)}
        className="w-full h-8 text-xs"
        placeholder="Касби"
        onClick={(e) => e.stopPropagation()}
      />
    );
  }
  return (
    <span className="max-w-[25ch] block truncate text-sm cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">
      {value || <span className="text-gray-400 italic">Bo'sh</span>}
    </span>
  );
};

export const BuildingCell = ({
  value,
  row,
  isEditing,
  editingData,
  onCellEdit,
  buildingOptions,
}: BuildingCellProps) => {
  // Agar editingData bo'lsa, undan olish, aks holda value yoki row.buildings dan
  const currentBuildingIds =
    (isEditing && editingData.buildingIds) ||
    row.buildingIds ||
    (row.buildings && row.buildings.length > 0
      ? row.buildings.map((b) => b.id)
      : []) ||
    [];

  // Building names for display - first try row.buildings, then fallback to value
  let buildingNames: string[] = [];
  if (row.buildings && row.buildings.length > 0) {
    buildingNames = row.buildings.map((b) => b.name);
  } else if (value && Array.isArray(value) && value.length > 0) {
    // Fallback: value dan building names'ni string array'ga aylantirish
    buildingNames = value.map((item: any) => {
      // Agar string bo'lsa, to'g'ridan-to'g'ri qaytarish
      if (typeof item === 'string') return item;

      // Agar object bo'lsa, name property'sini olish
      if (typeof item === 'object' && item !== null) {
        const name = item.name;
        return typeof name === 'string'
          ? name
          : typeof name === 'object'
          ? String(name || '')
          : String(item?.id || '');
      }

      // Boshqa holatda string'ga aylantirish
      return String(item || '');
    });
  }

  if (isEditing) {
    return (
      <MultiSelectEditableCombobox
        values={currentBuildingIds.map((id: number) => String(id))}
        options={buildingOptions}
        onChange={(vals: string[]) => {
          onCellEdit(
            'buildingIds',
            vals.map((v) => Number(v))
          );
        }}
        placeholder="Объектлар"
        searchPlaceholder="Қидириш..."
        allowCustomValue={false}
      />
    );
  }

  if (buildingNames.length === 0) {
    return (
      <span className="text-gray-400 italic cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">
        Bo'sh
      </span>
    );
  }

  return (
    <div
      className="flex flex-wrap gap-1 w-[150px] truncate cursor-pointer hover:bg-gray-100 px-2 py-1 rounded"
      title={buildingNames.join(', ')}
    >
      {buildingNames.slice(0, 1).map((name: string, idx: number) => (
        <span
          key={idx}
          className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs"
        >
          {name}
        </span>
      ))}
      {buildingNames.length > 1 && (
        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
          +{buildingNames.length - 1}
        </span>
      )}
    </div>
  );
};

export const StatusCell = ({
  value,
  row: _row,
  isEditing,
  onCellEdit,
  editingData,
}: StatusRendererProps) => {
  const statusLabels = {
    ACTIVE: 'Фаол',
    INACTIVE: 'Нофаол',
  };

  if (isEditing) {
    return (
      <select
        value={editingData.status}
        onChange={(e) => onCellEdit('status', e.target.value)}
        className="w-full border rounded px-2 py-1 text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <option value="ACTIVE">Фаол</option>
        <option value="INACTIVE">Нофаол</option>
      </select>
    );
  }

  const statusColors = {
    ACTIVE: 'bg-green-100 text-green-700',
    INACTIVE: 'bg-red-100 text-red-700',
  };
  return (
    <span
      className={`px-2 py-1 rounded text-xs font-medium ${
        statusColors[value as keyof typeof statusColors]
      }`}
    >
      {statusLabels[value as keyof typeof statusLabels] || value}
    </span>
  );
};

export const CommentCell = ({
  value,
  row: _row,
  isEditing,
  editingData,
  onCellEdit,
}: CellRendererProps) => {
  if (isEditing) {
    return (
      <Input
        type="text"
        value={editingData.comment || value || ''}
        onChange={(e) => onCellEdit('comment', e.target.value)}
        className="w-full h-8 text-xs"
        placeholder="Изоҳ"
        onClick={(e) => e.stopPropagation()}
      />
    );
  }
  return (
    <span className="max-w-[25ch] block truncate text-sm cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">
      {value || <span className="text-gray-400 italic">Bo'sh</span>}
    </span>
  );
};
