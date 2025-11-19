import { memo } from 'react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Star, Eye, Upload } from 'lucide-react';

interface FilterOption {
  id: number;
  name: string;
  value: string;
  code?: string;
}

// interface ResourceTableColumnRenderersProps {
//   isNew: boolean;
//   isEditing: boolean;
//   editingId: number | null;
//   rowId: number | string;
//   rowResourceTypeId: number;
//   errors: Record<string, string>;
//   // Favorite
//   favorite: boolean;
//   onFavoriteToggle: () => void;
//   // Image
//   imageUrl: string;
//   onImageClick: () => void;
//   onImageUploadClick: () => void;
//   // Code
//   codeValue: string;
//   onCodeChange: (value: string) => void;
//   codePlaceholder?: string;
//   // Name
//   nameValue: string;
//   onNameChange: (value: string) => void;
//   namePlaceholder?: string;
//   // Category
//   categoryValue: number | string;
//   categoryOptions: FilterOption[];
//   onCategoryChange: (value: number) => void;
//   // Unit
//   unitValue: number | string;
//   unitOptions: FilterOption[];
//   onUnitChange: (value: number) => void;
//   // Display values
//   displayCode: string;
//   displayName: string;
//   displayCategory: string;
//   displayUnit: string;
// }

export const FavoriteColumnRenderer = memo(
  ({
    isNew,
    favorite,
    onFavoriteToggle,
  }: {
    isNew: boolean;
    favorite: boolean;
    onFavoriteToggle: () => void;
  }) => {
    if (isNew) return null;
    return (
      <div className="flex items-center justify-center">
        <Star
          className={`w-4 h-4 cursor-pointer ${
            favorite ? 'text-yellow-500 fill-yellow-500' : 'text-gray-400'
          }`}
          onClick={(e) => {
            e.stopPropagation();
            onFavoriteToggle();
          }}
        />
      </div>
    );
  }
);
FavoriteColumnRenderer.displayName = 'FavoriteColumnRenderer';

export const ImageColumnRenderer = memo(
  ({
    imageUrl,
    onImageClick,
    onImageUploadClick,
  }: {
    imageUrl: string;
    onImageClick: () => void;
    onImageUploadClick: () => void;
  }) => {
    const hasImage = imageUrl && imageUrl.trim() !== '';
    return (
      <div className="flex items-center justify-center py-1">
        <div
          className="w-[60px] h-[60px] border border-gray-300 rounded-md overflow-hidden cursor-pointer group relative bg-gray-50 flex items-center justify-center"
          onClick={(e) => {
            e.stopPropagation();
            if (hasImage) {
              onImageClick();
            } else {
              onImageUploadClick();
            }
          }}
        >
          {hasImage ? (
            <>
              <img
                src={imageUrl}
                alt="Rasm"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                <Eye className="text-white" size={24} />
              </div>
            </>
          ) : (
            <>
              <Upload className="text-gray-400" size={24} />
              <div className="absolute inset-0 bg-gray-200 bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                <Upload className="text-gray-600" size={24} />
              </div>
            </>
          )}
        </div>
      </div>
    );
  }
);
ImageColumnRenderer.displayName = 'ImageColumnRenderer';

export const CodeColumnRenderer = memo(
  ({
    isNew,
    isEditing,
    value,
    onChange,
    placeholder = 'Код',
    error,
  }: {
    isNew: boolean;
    isEditing: boolean;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    error?: string;
    displayValue?: string;
  }) => {
    if (isNew || isEditing) {
      return (
        <Input
          value={value}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onChange(e.target.value)}
          className={`h-8 ${error ? 'border-red-500' : ''}`}
          placeholder={placeholder}
        />
      );
    }
    return <div className="px-2 py-1">{value}</div>;
  }
);
CodeColumnRenderer.displayName = 'CodeColumnRenderer';

export const NameColumnRenderer = memo(
  ({
    isNew,
    isEditing,
    value,
    onChange,
    placeholder,
    error,
    displayValue,
  }: {
    isNew: boolean;
    isEditing: boolean;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    error?: string;
    displayValue?: string;
  }) => {
    if (isNew || isEditing) {
      return (
        <Input
          value={value}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onChange(e.target.value)}
          className={`h-8 ${error ? 'border-red-500' : ''}`}
          placeholder={placeholder}
        />
      );
    }
    const display = displayValue || value;
    return (
      <div className="px-2 py-1" title={display}>
        {String(display).slice(0, 30)}
        {String(display).length > 30 ? '...' : ''}
      </div>
    );
  }
);
NameColumnRenderer.displayName = 'NameColumnRenderer';

export const CategoryColumnRenderer = memo(
  ({
    isNew,
    isEditing,
    value,
    options,
    onChange,
    error,
    displayValue,
  }: {
    isNew: boolean;
    isEditing: boolean;
    value: number | string;
    options: FilterOption[];
    onChange: (value: number) => void;
    error?: string;
    displayValue?: string;
  }) => {
    if (isNew || isEditing) {
      return (
        <Select
          value={value.toString()}
          onValueChange={(val) => onChange(Number(val))}
        >
          <SelectTrigger
            className={`h-8 ${error ? 'border-red-500' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <SelectValue placeholder="Танланг" />
          </SelectTrigger>
          <SelectContent>
            {options.map((cat) => (
              <SelectItem key={cat.id} value={cat.value}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }
    return <div className="px-2 py-1">{displayValue || ''}</div>;
  }
);
CategoryColumnRenderer.displayName = 'CategoryColumnRenderer';

export const UnitColumnRenderer = memo(
  ({
    isNew,
    isEditing,
    value,
    options,
    onChange,
    error,
    displayValue,
  }: {
    isNew: boolean;
    isEditing: boolean;
    value: number | string;
    options: FilterOption[];
    onChange: (value: number) => void;
    error?: string;
    displayValue?: string;
  }) => {
    if (isNew || isEditing) {
      return (
        <Select
          value={value.toString()}
          onValueChange={(val) => onChange(Number(val))}
        >
          <SelectTrigger
            className={`h-8 ${error ? 'border-red-500' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <SelectValue placeholder="Танланг" />
          </SelectTrigger>
          <SelectContent>
            {options.map((u) => (
              <SelectItem key={u.id} value={u.value}>
                {u.code || u.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }
    return <div className="px-2 py-1">{displayValue || ''}</div>;
  }
);
UnitColumnRenderer.displayName = 'UnitColumnRenderer';

