import { Copy, Check, Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PhoneNumberInput } from '@/components/common/inputs/PhoneNumberInput';
import FormattedNumberInput from '@/components/common/inputs/FormattedNumberInput';
import { EditableCombobox } from '@/components/common/EditableCombobox';
import { MultiSelectEditableCombobox } from '@/components/common/MultiSelectEditableCombobox';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ChevronDown } from 'lucide-react';
import type { EmployeeItem, RoleItem } from '../types/index';
import {
  formatPhoneDisplay,
  getRoleNameCyrillic,
} from '../utils/employeeUtils';

interface CellRendererProps {
  value: any;
  row: EmployeeItem;
  isEditing: boolean;
  editingData: Record<number, Partial<EmployeeItem>>;
  onCellEdit: (id: number, field: keyof EmployeeItem, value: any) => void;
}

interface PhoneCellProps extends CellRendererProps {
  copiedPhone: number | null;
  onCopyPhone: (phone: string, id: number, password?: string) => void;
}

interface PasswordCellProps extends CellRendererProps {
  isNew: boolean;
  isVisible: boolean;
  onToggleVisibility: (id: number) => void;
}

interface MoneyTypeCellProps extends CellRendererProps {
  moneyTypeOptions: Array<{ label: string; value: string }>;
  moneyTypes: Array<{ id: number; code: string }>;
}

interface BuildingCellProps extends CellRendererProps {
  buildings: Array<{ id: number; name: string }>;
}

interface RoleCellProps extends CellRendererProps {
  roles: RoleItem[];
  onRoleChange: (id: number, roleId: string | number) => void;
}

export const FullNameCell = ({
  value,
  row,
  isEditing,
  editingData,
  onCellEdit,
}: CellRendererProps) => {
  if (isEditing) {
    return (
      <Input
        value={editingData[row.id]?.fullName ?? value ?? ''}
        onChange={(e) => onCellEdit(row.id, 'fullName', e.target.value)}
        placeholder="F.I.O kiriting"
        className="w-full h-8 text-xs"
        onClick={(e) => e.stopPropagation()}
      />
    );
  }

  return (
    <span className="max-w-[25ch] block truncate text-sm" title={value || ''}>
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
        value={editingData[row.id]?.phoneNumber ?? value ?? ''}
        onChange={(val) => onCellEdit(row.id, 'phoneNumber', val)}
        placeholder="+998 (XX) XXX-XX-XX"
        className="w-full h-8 text-xs"
        inputProps={{ onClick: (e: any) => e.stopPropagation() }}
      />
    );
  }

  return (
    <div className="w-[180px] flex items-center justify-between gap-2 group">
      <span className="text-sm">{formatPhoneDisplay(value)}</span>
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
  isNew,
  isVisible,
  onToggleVisibility,
}: PasswordCellProps) => {
  if (isEditing || isNew) {
    return (
      <Input
        type="text"
        value={editingData[row.id]?.password ?? value ?? ''}
        onChange={(e) => onCellEdit(row.id, 'password', e.target.value)}
        placeholder={isNew ? 'Parol kiriting' : 'Yangi parol (ixtiyoriy)'}
        className="w-full h-8 text-xs"
        onClick={(e) => e.stopPropagation()}
      />
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 group">
      <span className="text-sm">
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

export const SalaryCell = ({
  value,
  row,
  isEditing,
  editingData,
  onCellEdit,
}: CellRendererProps) => {
  if (isEditing) {
    return (
      <FormattedNumberInput
        value={editingData[row.id]?.salary ?? value ?? 0}
        onChange={(num) => onCellEdit(row.id, 'salary', num)}
        placeholder="Маош"
        className="w-[150px] h-8 text-xs"
        inputProps={{ onClick: (e: any) => e.stopPropagation() }}
      />
    );
  }

  return (
    <span className="font-medium">{value ? value.toLocaleString() : '0'}</span>
  );
};

export const MoneyTypeCell = ({
  value,
  row,
  isEditing,
  onCellEdit,
  moneyTypeOptions,
  moneyTypes,
}: MoneyTypeCellProps) => {
  if (isEditing) {
    return (
      <EditableCombobox
        value={String(value || 1)}
        options={moneyTypeOptions}
        onChange={(newValue) => {
          onCellEdit(row.id, 'moneyTypeId', Number(newValue));
          const money = moneyTypes.find((m) => m.id === Number(newValue));
          if (money) {
            onCellEdit(row.id, 'moneyType', money.code);
          }
        }}
        placeholder="Valyuta"
        allowCustomValue={false}
      />
    );
  }

  return <span>{row.moneyType || 'UZS'}</span>;
};

export const BuildingCell = ({
  value,
  row,
  isEditing,
  editingData,
  onCellEdit,
  buildings,
}: BuildingCellProps) => {
  // Agar editingData bo'lsa, undan olish, aks holda value yoki row.buildings dan
  const currentBuildingIds =
    (isEditing && editingData[row.id]?.buildingIds) ||
    value ||
    (row.buildings && row.buildings.length > 0
      ? row.buildings.map((b) => b.id)
      : []) ||
    [];

  if (isEditing) {
    const options = buildings.map((b) => ({ 
      label: typeof b.name === 'string' ? b.name : String(b.name || b.id || ''), 
      value: String(b.id) 

    }));
    const values = currentBuildingIds.map((id: number) => String(id));
    return (
      <div onClick={(e) => e.stopPropagation()}>
        <MultiSelectEditableCombobox
          values={values}
          options={options}
          onChange={(vals) =>
            onCellEdit(
              row.id,
              'buildingIds',
              vals.map((v: string) => Number(v))
            )
          }
          placeholder="Объектларни танланг"
          searchPlaceholder="Қидириш..."
          allowCustomValue={false}
        />
      </div>
    );
  }

  let buildingNames: string[] = [];
  if (row.buildings && Array.isArray(row.buildings) && row.buildings.length > 0) {
    buildingNames = row.buildings.map((b: any) => {
      if (typeof b === 'string') return b;
      if (typeof b === 'object' && b !== null) {
        const name = b.name;
        if (typeof name === 'string') return name;
        if (typeof name === 'object' && name !== null) {
          // Nested object bo'lsa
          return String(name?.name || name?.id || b.id || '');
        }
        return String(b.id || '');
      }
      return String(b || '');
    }).filter((name: string) => name.length > 0);
  } else if (Array.isArray(currentBuildingIds) && currentBuildingIds.length > 0) {
    buildingNames = currentBuildingIds.map((id: number) => {
      const building = buildings.find((b) => b.id === id);
      if (!building) return `Bino #${id}`;
      const name = building.name;
      if (typeof name === 'string') return name;
      if (typeof name === 'object' && name !== null) {
        const nameObj = name as any;
        return String(nameObj?.name || nameObj?.id || building.id || '');
      }
      return String(building.id || '');
    }).filter((name: string) => name.length > 0);

  }

  return (
    <div
      className="flex flex-wrap gap-1 w-[150px] truncate"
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
      {buildingNames.length > 2 && (
        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
          +{buildingNames.length - 2}
        </span>
      )}
    </div>
  );
};

export const RoleCell = ({ value, row, isEditing, roles, onRoleChange }: RoleCellProps) => {
  // currentRoles'ni xavfsiz array'ga aylantirish
  const currentRoles: RoleItem[] = (() => {
    if (!value || !Array.isArray(value)) return [];
    return value.map((r: any) => {
      // Agar allaqachon RoleItem format'ida bo'lsa
      if (typeof r === 'object' && r !== null && (r.id !== undefined || r.name !== undefined)) {
        return {
          id: typeof r.id === 'string' || typeof r.id === 'number' ? r.id : String(r.id || ''),
          name: typeof r.name === 'string' ? r.name : (typeof r.name === 'object' ? String(r.name?.name || r.name?.id || '') : String(r.id || ''))
        } as RoleItem;
      }
      // Agar string yoki number bo'lsa
      return { id: String(r), name: String(r) } as RoleItem;
    });
  })();


  if (isEditing) {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="w-full h-8 justify-between text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="truncate">
              {currentRoles.length === 0
                ? 'Rol tanlang...'
                : `${currentRoles.length} ta tanlangan`}
            </span>
            <ChevronDown className="h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[150px] p-2"
          onClick={(e) => e.stopPropagation()}
          align="start"
        >
          <div className="max-h-64 overflow-y-auto space-y-1">
            {roles.map((role) => {
              const isSelected = currentRoles.find(
                (r: RoleItem) => String(r.id) === String(role.id)
              );
              return (
                <label
                  key={role.id}
                  className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded text-xs"
                >
                  <input
                    type="checkbox"
                    checked={!!isSelected}
                    onChange={() => onRoleChange(row.id, String(role.id))}
                    className="rounded"
                  />
                  <span className="flex-1">{getRoleNameCyrillic(role)}</span>
                </label>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  // Role name'larni xavfsiz string'ga aylantirish
  const roleNames = currentRoles.map((r: RoleItem) => {
    try {
      return getRoleNameCyrillic(r);
    } catch {
      if (typeof r === 'object' && r !== null) {
        const roleObj = r as any;
        const name = roleObj.name;
        if (typeof name === 'string') return name;
        if (typeof name === 'object' && name !== null) {
          const nameObj = name as any;
          return String(nameObj?.name || nameObj?.id || roleObj.id || '');
        }
        return String(roleObj.id || '');
      }
      return String(r || '');
    }
  }).filter((name: string) => name.length > 0);

  return (
    <div
      className="flex gap-1 w-[150px] truncate"
      title={roleNames.join(", ")}
    >
      {roleNames.slice(0, 1).map((roleName: string, idx: number) => (
        <span key={idx} className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs">
          {roleName}

        </span>
      ))}
      {roleNames.length > 1 && (
        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
          +{roleNames.length - 1}
        </span>
      )}
    </div>
  );
};

export const StatusCell = ({
  value,
  row,
  isEditing,
  onCellEdit,
}: CellRendererProps) => {
  const statusLabels = {
    ACTIVE: 'Фаол',
    DISABLED: 'Нофаол',
    DELETED: 'DELETED',
  };

  if (isEditing) {
    return (
      <select
        value={value || 'ACTIVE'}
        onChange={(e) => onCellEdit(row.id, 'status', e.target.value)}
        className="w-full border rounded px-2 py-1 text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <option value="ACTIVE">Фаол</option>
        <option value="DISABLED">Нофаол</option>
      </select>
    );
  }

  const statusColors = {
    ACTIVE: 'bg-green-100 text-green-700',
    DELETED: 'bg-red-100 text-red-700',
    DISABLED: 'bg-gray-100 text-gray-700',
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
  row,
  isEditing,
  editingData,
  onCellEdit,
}: CellRendererProps) => {
  if (isEditing) {
    return (
      <Input
        value={editingData[row.id]?.comment ?? value ?? ''}
        onChange={(e) => onCellEdit(row.id, 'comment', e.target.value)}
        placeholder="Изоҳ"
        className="w-full h-8 text-xs"
        onClick={(e) => e.stopPropagation()}
      />
    );
  }

  return (
    <span
      className="max-w-[25ch] block truncate text-sm"
      title={value || 'Изоҳ йўқ'}
    >
      {value || <span className="text-gray-400 italic">Изоҳ йўқ</span>}
    </span>
  );
};

export const CreatedAtCell = ({ value }: { value: string }) => {
  if (!value) return <span className="text-gray-400">-</span>;
  const date = new Date(value);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return (
    <span className="text-sm text-gray-600">{`${day}.${month}.${year}`}</span>
  );
};
