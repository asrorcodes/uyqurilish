import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Download, Upload, Plus, Settings2 } from 'lucide-react';
import { STATUS_OPTIONS } from '../utils/statusUtils';
import { TablePagination } from '@/components/common/TablePagination';

interface WorkPlanFiltersProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  selectedBuilding: string | null;
  onBuildingChange: (value: string | null) => void;
  selectedSection: string | null;
  onSectionChange: (value: string | null) => void;
  selectedCategory: string | null;
  onCategoryChange: (value: string | null) => void;
  selectedStatus: string | null;
  onStatusChange: (value: string | null) => void;
  buildings: any[];
  buildingSection: any[];
  categoriesAll: any[];
  onImportClick: () => void;
  onExportClick: () => void;
  onAddNewClick: () => void;
  onColumnSettingsClick: () => void;
  canModify: boolean;
  page: number;
  pageSize: number;
  total: number;
  handlePageChange: (page: number) => void;
  handlePageSizeChange: (size: number) => void;
}

export const WorkPlanFilters = ({
  searchText,
  onSearchChange,
  selectedBuilding,
  onBuildingChange,
  selectedSection,
  onSectionChange,
  selectedCategory,
  onCategoryChange,
  selectedStatus,
  onStatusChange,
  buildings,
  buildingSection,
  categoriesAll,
  onImportClick,
  onExportClick,
  onAddNewClick,
  onColumnSettingsClick,
  canModify,
  page,
  pageSize,
  total,
  handlePageChange,
  handlePageSizeChange,
}: WorkPlanFiltersProps) => {
  return (
    <div className="grid grid-cols-12 items-center w-full px-2 gap-2">
      <Input
        placeholder="Қидириш..."
        value={searchText}
        onChange={(e) => onSearchChange(e.target.value)}
      />

      <Select
        value={selectedBuilding || 'all'}
        onValueChange={(value) =>
          onBuildingChange(value === 'all' ? null : value)
        }
      >
        <SelectTrigger>
          <SelectValue placeholder="Объект" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Объект</SelectItem>
          {buildings.map((building: any) => (
            <SelectItem key={building.id} value={String(building.id)}>
              {building.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={selectedSection || 'all'}
        onValueChange={(value) =>
          onSectionChange(value === 'all' ? null : value)
        }
      >
        <SelectTrigger>
          <SelectValue placeholder="Бўлим" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Бўлим</SelectItem>
          {buildingSection.map((section: any) => (
            <SelectItem key={section.id} value={String(section.id)}>
              {section.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={selectedCategory || 'all'}
        onValueChange={(value) =>
          onCategoryChange(value === 'all' ? null : value)
        }
      >
        <SelectTrigger>
          <SelectValue placeholder="Категория" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Категория</SelectItem>
          {categoriesAll.map((category: any) => (
            <SelectItem key={category.id} value={String(category.id)}>
              {category.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={selectedStatus || 'all'}
        onValueChange={(value) =>
          onStatusChange(value === 'all' ? null : value)
        }
      >
        <SelectTrigger>
          <SelectValue placeholder="Ҳолат" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Ҳолат</SelectItem>
          {STATUS_OPTIONS.map((status) => (
            <SelectItem key={status.value} value={status.value}>
              {status.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        variant="outline"
        size="sm"
        onClick={onImportClick}
        disabled={!canModify}
      >
        <Upload className="mr-2 h-4 w-4" />
      </Button>

      <Button variant="outline" size="sm" onClick={onExportClick}>
        <Download className="mr-2 h-4 w-4" />
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={onColumnSettingsClick}
        className="h-9 flex items-center gap-2"
      >
        <Settings2 size={16} />
        Устунлар
      </Button>

      <Button
        size="sm"
        onClick={onAddNewClick}
        style={{ backgroundColor: '#635bff' }}
        className="hover:opacity-90 text-white"
        disabled={!canModify}
      >
        <Plus className="mr-2 h-4 w-4" />
        Янги иш
      </Button>

      <TablePagination
        className="col-span-3"
        page={page}
        size={pageSize}
        total={total}
        onPageChange={handlePageChange}
        onSizeChange={handlePageSizeChange}
      />
    </div>
  );
};
