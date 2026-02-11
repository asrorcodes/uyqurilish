import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Download, Upload, Plus, Settings2, Calendar } from 'lucide-react';
import { STATUS_OPTIONS } from '../utils/statusUtils';
import { TablePagination } from '@/components/common/TablePagination';
import { MultiSelectEditableCombobox } from '@/components/common/MultiSelectEditableCombobox';
import { useState, useMemo } from 'react';

interface WorkPlanFiltersProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  selectedBuilding: string[];
  onBuildingChange: (value: string[]) => void;
  selectedSection: string[];
  onSectionChange: (value: string[]) => void;
  selectedCategory: string[];
  onCategoryChange: (value: string[]) => void;
  selectedStatus: string[];
  onStatusChange: (value: string[]) => void;
  filterFrom: string;
  onFilterFromChange: (value: string) => void;
  filterTo: string;
  onFilterToChange: (value: string) => void;
  buildings: any[];
  buildingSection: any[];
  categoriesAll: any[];
  onImportClick: () => void;
  onExportClick: () => void;
  onAddNewClick: () => void;
  onColumnSettingsClick: () => void;
  canModify: boolean;
  /** Infinite scroll: pagination o'rniga "Ko'rsatilmoqda: X / total" */
  useInfiniteScroll?: boolean;
  displayedCount?: number;
  total: number;
  pageSize?: number;
  page?: number;
  handlePageChange?: (page: number) => void;
  handlePageSizeChange?: (size: number) => void;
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
  filterFrom,
  onFilterFromChange,
  filterTo,
  onFilterToChange,
  buildings,
  buildingSection,
  categoriesAll,
  onImportClick,
  onExportClick,
  onAddNewClick,
  onColumnSettingsClick,
  canModify,
  useInfiniteScroll = false,
  displayedCount = 0,
  total,
  pageSize = 20,
  page = 0,
  handlePageChange,
  handlePageSizeChange,
}: WorkPlanFiltersProps) => {
  const [dateRangeOpen, setDateRangeOpen] = useState(false);

  // Date range display text
  const dateRangeDisplay = useMemo(() => {
    if (filterFrom && filterTo) {
      return `${filterFrom} - ${filterTo}`;
    }
    if (filterFrom) {
      return `${filterFrom} дан`;
    }
    if (filterTo) {
      return `${filterTo} гача`;
    }
    return 'Сана';
  }, [filterFrom, filterTo]);

  // Prepare options for multi-select
  const buildingOptions = useMemo(
    () =>
      buildings.map((building: any) => ({
        label: building.name,
        value: String(building.id),
      })),
    [buildings]
  );

  const sectionOptions = useMemo(
    () =>
      buildingSection.map((section: any) => ({
        label: section.name,
        value: String(section.id),
      })),
    [buildingSection]
  );

  const categoryOptions = useMemo(
    () =>
      categoriesAll.map((category: any) => ({
        label: category.name,
        value: String(category.id),
      })),
    [categoriesAll]
  );

  const statusOptions = useMemo(
    () =>
      STATUS_OPTIONS.map((status) => ({
        label: status.label,
        value: status.value,
      })),
    []
  );

  return (
    <div className="flex items-center w-full">
      <div className="w-full flex items-center justify-between px-2">
        <Input
          placeholder="Қидириш..."
          value={searchText}
          onChange={(e) => onSearchChange(e.target.value)}
          className="min-w-[150px] max-w-[300px]"
        />

        <div className="w-[130px]">
          <MultiSelectEditableCombobox
            values={selectedBuilding}
            options={buildingOptions}
            onChange={onBuildingChange}
            placeholder="Объект"
            searchPlaceholder="Қидириш..."
            emptyMessage="Натижа топилмади"
            allowCustomValue={false}
          />
        </div>

        <div className="w-[130px]">
          <MultiSelectEditableCombobox
            values={selectedSection}
            options={sectionOptions}
            onChange={onSectionChange}
            placeholder="Бўлим"
            searchPlaceholder="Қидириш..."
            emptyMessage="Натижа топилмади"
            allowCustomValue={false}
          />
        </div>

        <div className="w-[130px]">
          <MultiSelectEditableCombobox
            values={selectedCategory}
            options={categoryOptions}
            onChange={onCategoryChange}
            placeholder="Категория"
            searchPlaceholder="Қидириш..."
            emptyMessage="Натижа топилмади"
            allowCustomValue={false}
          />
        </div>

        <div className="w-[110px]">
          <MultiSelectEditableCombobox
            values={selectedStatus}
            options={statusOptions}
            onChange={onStatusChange}
            placeholder="Ҳолат"
            searchPlaceholder="Қидириш..."
            emptyMessage="Натижа топилмади"
            allowCustomValue={false}
          />
        </div>

        <Popover open={dateRangeOpen} onOpenChange={setDateRangeOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="h-9 text-xs flex items-center gap-1 w-[120px]"
            >
              <Calendar className="h-3 w-3 text-gray-400" />
              <span className="truncate text-xs">{dateRangeDisplay}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-4" align="start">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Дан</label>
                  <Input
                    type="date"
                    value={filterFrom}
                    onChange={(e) => onFilterFromChange(e.target.value)}
                    className="h-9 text-xs w-[150px]"
                  />
                </div>
                <span className="text-gray-400 mt-6">-</span>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Гача</label>
                  <Input
                    type="date"
                    value={filterTo}
                    onChange={(e) => onFilterToChange(e.target.value)}
                    className="h-9 text-xs w-[150px]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onFilterFromChange('');
                    onFilterToChange('');
                    setDateRangeOpen(false);
                  }}
                  className="h-8 text-xs"
                >
                  Тозалаш
                </Button>
                <Button
                  size="sm"
                  onClick={() => setDateRangeOpen(false)}
                  className="h-8 text-xs bg-[#635bff] hover:bg-[#7200e0] text-white"
                >
                  Тасдиқлаш
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <Button
          variant="outline"
          size="sm"
          onClick={onImportClick}
          disabled={!canModify}
          className="h-9 w-9 p-0"
        >
          <Upload className="h-4 w-4" />
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onExportClick}
          className="h-9 w-9 p-0"
        >
          <Download className="h-4 w-4" />
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onColumnSettingsClick}
          className="h-9 px-2 flex items-center gap-1"
        >
          <Settings2 size={14} />
          <span className="text-xs">Устунлар</span>
        </Button>

        <Button
          size="sm"
          onClick={onAddNewClick}
          style={{ backgroundColor: '#635bff' }}
          className="hover:opacity-90 text-white h-9 px-2"
          disabled={!canModify}
        >
          <Plus className="h-4 w-4 mr-1" />
          <span className="text-xs">Янги иш</span>
        </Button>

        {useInfiniteScroll ? (
          <div className="text-sm text-gray-600 flex items-center h-9">
            Кўрсатилмоқда:{' '}
            <span className="font-semibold text-gray-900 mx-1">
              {displayedCount}
            </span>
            / <span className="font-semibold text-gray-900 ml-1">{total}</span>
          </div>
        ) : (
          <TablePagination
            page={page}
            size={pageSize}
            total={total}
            onPageChange={handlePageChange ?? (() => {})}
            onSizeChange={handlePageSizeChange ?? (() => {})}
          />
        )}
      </div>
    </div>
  );
};

// import { Input } from '@/components/ui/input';
// import { Button } from '@/components/ui/button';
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from '@/components/ui/select';
// import {
//   Popover,
//   PopoverContent,
//   PopoverTrigger,
// } from '@/components/ui/popover';
// import { Download, Upload, Plus, Settings2, Calendar } from 'lucide-react';
// import { STATUS_OPTIONS } from '../utils/statusUtils';
// import { TablePagination } from '@/components/common/TablePagination';
// import { useState, useMemo } from 'react';

// interface WorkPlanFiltersProps {
//   searchText: string;
//   onSearchChange: (value: string) => void;
//   selectedBuilding: string | null;
//   onBuildingChange: (value: string | null) => void;
//   selectedSection: string | null;
//   onSectionChange: (value: string | null) => void;
//   selectedCategory: string | null;
//   onCategoryChange: (value: string | null) => void;
//   selectedStatus: string | null;
//   onStatusChange: (value: string | null) => void;
//   filterFrom: string;
//   onFilterFromChange: (value: string) => void;
//   filterTo: string;
//   onFilterToChange: (value: string) => void;
//   buildings: any[];
//   buildingSection: any[];
//   categoriesAll: any[];
//   onImportClick: () => void;
//   onExportClick: () => void;
//   onAddNewClick: () => void;
//   onColumnSettingsClick: () => void;
//   canModify: boolean;
//   page: number;
//   pageSize: number;
//   total: number;
//   handlePageChange: (page: number) => void;
//   handlePageSizeChange: (size: number) => void;
// }

// export const WorkPlanFilters = ({
//   searchText,
//   onSearchChange,
//   selectedBuilding,
//   onBuildingChange,
//   selectedSection,
//   onSectionChange,
//   selectedCategory,
//   onCategoryChange,
//   selectedStatus,
//   onStatusChange,
//   filterFrom,
//   onFilterFromChange,
//   filterTo,
//   onFilterToChange,
//   buildings,
//   buildingSection,
//   categoriesAll,
//   onImportClick,
//   onExportClick,
//   onAddNewClick,
//   onColumnSettingsClick,
//   canModify,
//   page,
//   pageSize,
//   total,
//   handlePageChange,
//   handlePageSizeChange,
// }: WorkPlanFiltersProps) => {
//   const [dateRangeOpen, setDateRangeOpen] = useState(false);

//   // Date range display text
//   const dateRangeDisplay = useMemo(() => {
//     if (filterFrom && filterTo) {
//       return `${filterFrom} - ${filterTo}`;
//     }
//     if (filterFrom) {
//       return `${filterFrom} дан`;
//     }
//     if (filterTo) {
//       return `${filterTo} гача`;
//     }
//     return 'Сана';
//   }, [filterFrom, filterTo]);

//   return (
//     <div className="flex items-center w-full">
//       <div className="w-full flex items-center justify-between px-2">
//         <Input
//           placeholder="Қидириш..."
//           value={searchText}
//           onChange={(e) => onSearchChange(e.target.value)}
//           className="min-w-[150px] max-w-[400px]"
//         />

//         <Select
//           value={selectedBuilding || 'all'}
//           onValueChange={(value) =>
//             onBuildingChange(value === 'all' ? null : value)
//           }
//         >
//           <SelectTrigger className="w-[130px]">
//             <SelectValue placeholder="Объект" />
//           </SelectTrigger>
//           <SelectContent>
//             <SelectItem value="all">Объект</SelectItem>
//             {buildings.map((building: any) => (
//               <SelectItem key={building.id} value={String(building.id)}>
//                 {building.name}
//               </SelectItem>
//             ))}
//           </SelectContent>
//         </Select>

//         <Select
//           value={selectedSection || 'all'}
//           onValueChange={(value) =>
//             onSectionChange(value === 'all' ? null : value)
//           }
//         >
//           <SelectTrigger className="w-[130px]">
//             <SelectValue placeholder="Бўлим" />
//           </SelectTrigger>
//           <SelectContent>
//             <SelectItem value="all">Бўлим</SelectItem>
//             {buildingSection.map((section: any) => (
//               <SelectItem key={section.id} value={String(section.id)}>
//                 {section.name}
//               </SelectItem>
//             ))}
//           </SelectContent>
//         </Select>

//         <Select
//           value={selectedCategory || 'all'}
//           onValueChange={(value) =>
//             onCategoryChange(value === 'all' ? null : value)
//           }
//         >
//           <SelectTrigger className="w-[130px]">
//             <SelectValue placeholder="Категория" />
//           </SelectTrigger>
//           <SelectContent>
//             <SelectItem value="all">Категория</SelectItem>
//             {categoriesAll.map((category: any) => (
//               <SelectItem key={category.id} value={String(category.id)}>
//                 {category.name}
//               </SelectItem>
//             ))}
//           </SelectContent>
//         </Select>

//         <Select
//           value={selectedStatus || 'all'}
//           onValueChange={(value) =>
//             onStatusChange(value === 'all' ? null : value)
//           }
//         >
//           <SelectTrigger className="w-[110px]">
//             <SelectValue placeholder="Ҳолат" />
//           </SelectTrigger>
//           <SelectContent>
//             <SelectItem value="all">Ҳолат</SelectItem>
//             {STATUS_OPTIONS.map((status) => (
//               <SelectItem key={status.value} value={status.value}>
//                 {status.label}
//               </SelectItem>
//             ))}
//           </SelectContent>
//         </Select>

//         <Popover open={dateRangeOpen} onOpenChange={setDateRangeOpen}>
//           <PopoverTrigger asChild>
//             <Button
//               variant="outline"
//               className="h-9 text-xs flex items-center gap-1 w-[120px]"
//             >
//               <Calendar className="h-3 w-3 text-gray-400" />
//               <span className="truncate text-xs">{dateRangeDisplay}</span>
//             </Button>
//           </PopoverTrigger>
//           <PopoverContent className="w-auto p-4" align="start">
//             <div className="flex flex-col gap-3">
//               <div className="flex items-center gap-2">
//                 <div className="flex flex-col gap-1">
//                   <label className="text-xs text-gray-500">Дан</label>
//                   <Input
//                     type="date"
//                     value={filterFrom}
//                     onChange={(e) => onFilterFromChange(e.target.value)}
//                     className="h-9 text-xs w-[150px]"
//                   />
//                 </div>
//                 <span className="text-gray-400 mt-6">-</span>
//                 <div className="flex flex-col gap-1">
//                   <label className="text-xs text-gray-500">Гача</label>
//                   <Input
//                     type="date"
//                     value={filterTo}
//                     onChange={(e) => onFilterToChange(e.target.value)}
//                     className="h-9 text-xs w-[150px]"
//                   />
//                 </div>
//               </div>
//               <div className="flex justify-end gap-2">
//                 <Button
//                   variant="outline"
//                   size="sm"
//                   onClick={() => {
//                     onFilterFromChange('');
//                     onFilterToChange('');
//                     setDateRangeOpen(false);
//                   }}
//                   className="h-8 text-xs"
//                 >
//                   Тозалаш
//                 </Button>
//                 <Button
//                   size="sm"
//                   onClick={() => setDateRangeOpen(false)}
//                   className="h-8 text-xs bg-[#635bff] hover:bg-[#7200e0] text-white"
//                 >
//                   Тасдиқлаш
//                 </Button>
//               </div>
//             </div>
//           </PopoverContent>
//         </Popover>
//         <Button
//           variant="outline"
//           size="sm"
//           onClick={onImportClick}
//           disabled={!canModify}
//           className="h-9 w-9 p-0"
//         >
//           <Upload className="h-4 w-4" />
//         </Button>

//         <Button
//           variant="outline"
//           size="sm"
//           onClick={onExportClick}
//           className="h-9 w-9 p-0"
//         >
//           <Download className="h-4 w-4" />
//         </Button>

//         <Button
//           variant="outline"
//           size="sm"
//           onClick={onColumnSettingsClick}
//           className="h-9 px-2 flex items-center gap-1"
//         >
//           <Settings2 size={14} />
//           <span className="text-xs">Устунлар</span>
//         </Button>

//         <Button
//           size="sm"
//           onClick={onAddNewClick}
//           style={{ backgroundColor: '#635bff' }}
//           className="hover:opacity-90 text-white h-9 px-2"
//           disabled={!canModify}
//         >
//           <Plus className="h-4 w-4 mr-1" />
//           <span className="text-xs">Янги иш</span>
//         </Button>

//         <TablePagination
//           page={page}
//           size={pageSize}
//           total={total}
//           onPageChange={handlePageChange}
//           onSizeChange={handlePageSizeChange}
//         />
//       </div>
//     </div>
//   );
// };

// import { Input } from '@/components/ui/input';
// import { Button } from '@/components/ui/button';
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from '@/components/ui/select';
// import { Download, Upload, Plus, Settings2 } from 'lucide-react';
// import { STATUS_OPTIONS } from '../utils/statusUtils';
// import { TablePagination } from '@/components/common/TablePagination';

// interface WorkPlanFiltersProps {
//   searchText: string;
//   onSearchChange: (value: string) => void;
//   selectedBuilding: string | null;
//   onBuildingChange: (value: string | null) => void;
//   selectedSection: string | null;
//   onSectionChange: (value: string | null) => void;
//   selectedCategory: string | null;
//   onCategoryChange: (value: string | null) => void;
//   selectedStatus: string | null;
//   onStatusChange: (value: string | null) => void;
//   buildings: any[];
//   buildingSection: any[];
//   categoriesAll: any[];
//   onImportClick: () => void;
//   onExportClick: () => void;
//   onAddNewClick: () => void;
//   onColumnSettingsClick: () => void;
//   canModify: boolean;
//   page: number;
//   pageSize: number;
//   total: number;
//   handlePageChange: (page: number) => void;
//   handlePageSizeChange: (size: number) => void;
// }

// export const WorkPlanFilters = ({
//   searchText,
//   onSearchChange,
//   selectedBuilding,
//   onBuildingChange,
//   selectedSection,
//   onSectionChange,
//   selectedCategory,
//   onCategoryChange,
//   selectedStatus,
//   onStatusChange,
//   buildings,
//   buildingSection,
//   categoriesAll,
//   onImportClick,
//   onExportClick,
//   onAddNewClick,
//   onColumnSettingsClick,
//   canModify,
//   page,
//   pageSize,
//   total,
//   handlePageChange,
//   handlePageSizeChange,
// }: WorkPlanFiltersProps) => {
//   return (
//     <div className="grid grid-cols-12 items-center w-full px-2 gap-2">
//       <Input
//         placeholder="Қидириш..."
//         value={searchText}
//         onChange={(e) => onSearchChange(e.target.value)}
//       />

//       <Select
//         value={selectedBuilding || 'all'}
//         onValueChange={(value) =>
//           onBuildingChange(value === 'all' ? null : value)
//         }
//       >
//         <SelectTrigger>
//           <SelectValue placeholder="Объект" />
//         </SelectTrigger>
//         <SelectContent>
//           <SelectItem value="all">Объект</SelectItem>
//           {buildings.map((building: any) => (
//             <SelectItem key={building.id} value={String(building.id)}>
//               {building.name}
//             </SelectItem>
//           ))}
//         </SelectContent>
//       </Select>

//       <Select
//         value={selectedSection || 'all'}
//         onValueChange={(value) =>
//           onSectionChange(value === 'all' ? null : value)
//         }
//       >
//         <SelectTrigger>
//           <SelectValue placeholder="Бўлим" />
//         </SelectTrigger>
//         <SelectContent>
//           <SelectItem value="all">Бўлим</SelectItem>
//           {buildingSection.map((section: any) => (
//             <SelectItem key={section.id} value={String(section.id)}>
//               {section.name}
//             </SelectItem>
//           ))}
//         </SelectContent>
//       </Select>

//       <Select
//         value={selectedCategory || 'all'}
//         onValueChange={(value) =>
//           onCategoryChange(value === 'all' ? null : value)
//         }
//       >
//         <SelectTrigger>
//           <SelectValue placeholder="Категория" />
//         </SelectTrigger>
//         <SelectContent>
//           <SelectItem value="all">Категория</SelectItem>
//           {categoriesAll.map((category: any) => (
//             <SelectItem key={category.id} value={String(category.id)}>
//               {category.name}
//             </SelectItem>
//           ))}
//         </SelectContent>
//       </Select>

//       <Select
//         value={selectedStatus || 'all'}
//         onValueChange={(value) =>
//           onStatusChange(value === 'all' ? null : value)
//         }
//       >
//         <SelectTrigger>
//           <SelectValue placeholder="Ҳолат" />
//         </SelectTrigger>
//         <SelectContent>
//           <SelectItem value="all">Ҳолат</SelectItem>
//           {STATUS_OPTIONS.map((status) => (
//             <SelectItem key={status.value} value={status.value}>
//               {status.label}
//             </SelectItem>
//           ))}
//         </SelectContent>
//       </Select>

//       <Button
//         variant="outline"
//         size="sm"
//         onClick={onImportClick}
//         disabled={!canModify}
//       >
//         <Upload className="mr-2 h-4 w-4" />
//       </Button>

//       <Button variant="outline" size="sm" onClick={onExportClick}>
//         <Download className="mr-2 h-4 w-4" />
//       </Button>

//       <Button
//         variant="outline"
//         size="sm"
//         onClick={onColumnSettingsClick}
//         className="h-9 flex items-center gap-2"
//       >
//         <Settings2 size={16} />
//         Устунлар
//       </Button>

//       <Button
//         size="sm"
//         onClick={onAddNewClick}
//         style={{ backgroundColor: '#635bff' }}
//         className="hover:opacity-90 text-white"
//         disabled={!canModify}
//       >
//         <Plus className="mr-2 h-4 w-4" />
//         Янги иш
//       </Button>

//       <TablePagination
//         className="col-span-3"
//         page={page}
//         size={pageSize}
//         total={total}
//         onPageChange={handlePageChange}
//         onSizeChange={handlePageSizeChange}
//       />
//     </div>
//   );
// };
