import { Plus, Trash2, Save, X, Search, Settings2 } from 'lucide-react';
import { useState, useCallback, useMemo, useRef, useLayoutEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTree } from '@/components/common/TreeTable';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useAppToast } from '@/components/common/Toast';
import { TablePagination } from '@/components/common/TablePagination';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useBuildingColumns } from '../hooks/useBuildingColumns';
import { EditableCombobox } from '@/components/common/EditableCombobox';
import { useBuildings } from '../hooks/useBuildings';
import { useMoneyTypes } from '@/features/employees/hooks/useEmployees';
import {
  getBuildingSectionsByBuildingId,
  createBuildingSection,
  updateBuildingSection,
  deleteBuildingSection,
  type BuildingSectionCreateRequest,
  type BuildingSectionUpdateRequest,
} from '@/shared/common/buildingSectionApi';
import type { BuildingItem } from '../types/building';
import type { BuildingSection } from '@/types/buildSection';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import FormattedNumberInput from '@/components/common/inputs/FormattedNumberInput';

const ObjectsPage = () => {
  const toast = useAppToast();

  // States
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<BuildingItem>>
  >({});

  // Filter States (localStorage'da saqlanmaydi)
  const [searchText, setSearchText] = useState('');

  // Sort States (for future use)
  const [sorts] = useState<Array<{ field: string; direction: 'asc' | 'desc' }>>(
    []
  );

  // Expandable Rows States
  const [buildingSections, setBuildingSections] = useState<
    Record<number, BuildingSection[]>
  >({});

  // Section editing states
  const [modifiedSections, setModifiedSections] = useState<number[]>([]);
  const [editingSections, setEditingSections] = useState<
    Record<number, Partial<BuildingSection>>
  >({});

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    id?: number;
  }>({ open: false });
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Hooks
  const {
    buildings,
    loading,
    error,
    metadata,
    createBuilding,
    updateBuilding,
    deleteBuilding,
    refetch,
  } = useBuildings({
    page,
    size,
    search: searchText.trim() || undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  const { moneyTypes } = useMoneyTypes();

  // ======================================
  // OPTIONS
  // ======================================

  const moneyTypeOptions = moneyTypes.map((m) => ({
    label: m.code,
    value: String(m.id),
  }));

  const statusOptions = [
    { label: 'Boshlanmagan', value: 'NOT_STARTED' },
    { label: 'Jarayonda', value: 'IN_PROGRESS' },
    { label: 'Yakunlangan', value: 'COMPLETED' },
    { label: "To'xtatilgan", value: 'SUSPENDED' },
  ];

  // ======================================
  // HANDLERS
  // ======================================

  const handleAddNew = useCallback(() => {
    const newId = Math.min(...buildings.map((b) => b.id), 0) - 1;
    const newBuilding: BuildingItem = {
      id: newId,
      name: '',
      contractNumber: '',
      startDate: '',
      endDate: '',
      totalAmount: 0,
      totalAmountMoney: 'UZS',
      status: 'NOT_STARTED',
      usedAmount: 0,
      usedAmountMoney: 'UZS',
      difference: 0,
      completionPercent: 0,
      comment: null,
      imageUrl: null,
    };

    setEditingData((prev) => ({ ...prev, [newId]: newBuilding }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success(
      "Yangi qator qo'shildi",
      "Ma'lumotlarni to'ldiring va saqlang"
    );
  }, [buildings, toast]);

  const handleCellEdit = useCallback(
    (id: number | string, field: keyof BuildingItem, value: any) => {
      const numId = typeof id === 'string' ? parseInt(id) : id;

      setEditingData((prev) => ({
        ...prev,
        [numId]: {
          ...(prev[numId] || {}),
          [field]: value,
        },
      }));

      if (!modifiedRows.includes(numId)) {
        setModifiedRows((prev) => [...prev, numId]);
      }
    },
    [modifiedRows]
  );

  // Universal cell edit handler (building yoki section)
  const handleUniversalCellEdit = (
    id: number | string,
    field: string,
    value: any
  ) => {
    const numId = typeof id === 'string' ? parseInt(id) : id;

    // Check if this is a section ID (sections dan topib ko'ramiz)
    let isSection = false;
    for (const sections of Object.values(buildingSections)) {
      if (sections.find((s) => s.id === numId)) {
        isSection = true;
        break;
      }
    }

    if (isSection) {
      handleSectionCellEdit(numId, field as keyof BuildingSection, value);
    } else {
      handleCellEdit(numId, field as keyof BuildingItem, value);
    }
  };

  const handleSaveRow = async (id: number) => {
    const editedData = editingData[id];
    const originalBuilding = buildings.find((b) => b.id === id);

    if (!editedData) {
      toast.error('Xatolik', "O'zgarishlar topilmadi");
      return;
    }

    const mergedData = { ...originalBuilding, ...editedData };

    // Validation
    if (!mergedData.name?.trim()) {
      toast.error('Xatolik', 'Obyekt nomi majburiy');
      return;
    }

    if (!mergedData.contractNumber?.trim()) {
      toast.error('Xatolik', 'Shartnoma raqami majburiy');
      return;
    }

    if (!mergedData.totalAmount || mergedData.totalAmount <= 0) {
      toast.error('Xatolik', "Umumiy summa musbat son bo'lishi kerak");
      return;
    }

    if (!mergedData.startDate) {
      toast.error('Xatolik', 'Boshlanish sanasi majburiy');
      return;
    }

    if (!mergedData.endDate) {
      toast.error('Xatolik', 'Tugash sanasi majburiy');
      return;
    }

    // Create or Update
    if (id < 0) {
      // New building
      const createData = {
        name: mergedData.name,
        status: mergedData.status || 'NOT_STARTED',
        totalValue: mergedData.totalAmount,
        moneyTypeId:
          moneyTypes.find((m) => m.code === mergedData.totalAmountMoney)?.id ||
          1,
        contractNumber: mergedData.contractNumber,
        startedDate: mergedData.startDate,
        endedDate: mergedData.endDate,
        lat: 0,
        lang: 0,
        comment: mergedData.comment || null,
      };

      const result = await createBuilding(createData);
      if (result.success) {
        toast.success('Muvaffaqiyatli', "Obyekt qo'shildi");
        setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
        setEditingData((prev) => {
          const newData = { ...prev };
          delete newData[id];
          return newData;
        });
      } else {
        toast.error('Xatolik', result.error || "Qo'shishda xatolik");
      }
    } else {
      // Update existing building
      const updateData = {
        name: mergedData.name,
        status: mergedData.status || 'NOT_STARTED',
        totalValue: mergedData.totalAmount,
        moneyTypeId:
          moneyTypes.find((m) => m.code === mergedData.totalAmountMoney)?.id ||
          1,
        contractNumber: mergedData.contractNumber,
        startedDate: mergedData.startDate,
        endedDate: mergedData.endDate,
        lat: 0,
        lang: 0,
        comment: mergedData.comment || null,
      };

      const result = await updateBuilding(id, updateData);
      if (result.success) {
        toast.success('Muvaffaqiyatli', 'Obyekt yangilandi');
        setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
        setEditingData((prev) => {
          const newData = { ...prev };
          delete newData[id];
          return newData;
        });
      } else {
        toast.error('Xatolik', result.error || 'Yangilashda xatolik');
      }
    }
  };

  const handleCancelEdit = (id: number) => {
    setEditingData((prev) => {
      const newData = { ...prev };
      delete newData[id];
      return newData;
    });
    setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));

    if (id < 0) {
      refetch();
    }
  };

  const handleDeleteClick = useCallback(
    (id: number) => {
      if (id < 0) {
        handleCancelEdit(id);
        toast.success("O'chirildi", 'Yangi qator bekor qilindi');
        return;
      }
      setDeleteDialog({ open: true, id });
    },
    [handleCancelEdit, toast]
  );

  // const handleDeleteSelectedClick = () => {
  //   if (selectedRows.length === 0) {
  //     toast.error("Xatolik", "Hech narsa tanlanmagan");
  //     return;
  //   }
  //   setDeleteDialog({ open: true, type: "multiple" });
  // };

  const confirmDelete = useCallback(async () => {
    if (deleteDialog.id) {
      const result = await deleteBuilding(deleteDialog.id);
      if (result.success) {
        toast.success('Muvaffaqiyatli', `Obyekt o'chirildi`);
      } else {
        toast.error('Xatolik', result.error || "O'chirishda xatolik");
      }
    }
    setDeleteDialog({ open: false });
  }, [deleteDialog.id, deleteBuilding, toast]);

  const handleRowEdit = (row: BuildingItem) => {
    // @ts-ignore - Check if section
    if (row.isResource) {
      handleSectionRowEdit(row as unknown as BuildingSection);
      return;
    }

    // Agar qator allaqachon edit rejimida bo'lsa, hech narsa qilma
    if (modifiedRows.includes(row.id)) {
      return;
    }

    // Yangi qator bo'lsa, hech narsa qilma (allaqachon edit rejimida)
    if (row.id < 0) {
      return;
    }

    // Qatorni edit rejimiga o'tkazish
    setModifiedRows((prev) => [...prev, row.id]);

    // Original ma'lumotlarni editingData'ga qo'shish
    setEditingData((prev) => ({
      ...prev,
      [row.id]: { ...row },
    }));
  };

  const handleSectionRowEdit = (section: BuildingSection) => {
    // Agar allaqachon edit rejimida bo'lsa, hech narsa qilma
    if (modifiedSections.includes(section.id)) {
      return;
    }

    // Yangi section bo'lsa, hech narsa qilma (allaqachon edit rejimida)
    if (section.id < 0) {
      return;
    }

    // Section ni edit rejimiga o'tkazish
    setModifiedSections((prev) => [...prev, section.id]);

    // Original ma'lumotlarni editingSections ga qo'shish
    setEditingSections((prev) => ({
      ...prev,
      [section.id]: { ...section },
    }));
  };

  // Toggle expand/collapse building sections
  const handleToggleExpand = async (buildingId: number | string) => {
    const numId =
      typeof buildingId === 'string' ? parseInt(buildingId) : buildingId;

    // Agar sections allaqachon yuklangan bo'lsa, TreeTable o'zi expand/collapse qiladi
    // Agar sections yuklangan bo'lmasa, API'dan olamiz
    if (!buildingSections[numId]) {
      try {
        const response = await getBuildingSectionsByBuildingId(numId);
        // API dan kelgan sectionlarga buildingId qo'shamiz
        const sectionsWithBuildingId = (response.data || []).map((section) => ({
          ...section,
          buildingId: numId,
        }));
        setBuildingSections((prev) => ({
          ...prev,
          [numId]: sectionsWithBuildingId,
        }));
      } catch (error) {
        console.error('Error loading building sections:', error);
        toast.error('Xatolik', "Bo'limlarni yuklashda xatolik");
      }
    }
  };

  // ======================================
  // SECTION HANDLERS
  // ======================================

  // Building ga yangi section qo'shish
  const handleAddSectionToBuilding = (buildingId: number) => {
    // Minimum ID ni topish (negative qilish uchun)
    const allSections = Object.values(buildingSections).flat();
    const newSectionId = Math.min(...allSections.map((s) => s.id), 0) - 1;

    const newSection: BuildingSection = {
      id: newSectionId,
      name: '',
      buildingId: buildingId,
      contractNumber: '',
      startDate: '',
      endDate: '',
      totalAmount: 0,
      totalAmountMoney: 'UZS',
      status: 'NOT_STARTED',
      usedAmount: 0,
      usedAmountMoney: 'UZS',
      difference: 0,
      completionPercent: 0,
      comment: null,
      imageUrl: null,
    };

    // Section ni buildingSections ga qo'shish
    setBuildingSections((prev) => ({
      ...prev,
      [buildingId]: [...(prev[buildingId] || []), newSection],
    }));

    // Editing states ga qo'shish
    setEditingSections((prev) => ({ ...prev, [newSectionId]: newSection }));
    setModifiedSections((prev) => [...prev, newSectionId]);

    toast.success(
      "Yangi bo'lim qo'shildi",
      "Ma'lumotlarni to'ldiring va saqlang"
    );
  };

  // Section qatorini tahrirlash
  const handleSectionCellEdit = (
    sectionId: number,
    field: keyof BuildingSection,
    value: any
  ) => {
    setEditingSections((prev) => ({
      ...prev,
      [sectionId]: {
        ...(prev[sectionId] || {}),
        [field]: value,
      },
    }));

    if (!modifiedSections.includes(sectionId)) {
      setModifiedSections((prev) => [...prev, sectionId]);
    }
  };

  // Section ni saqlash (create yoki update)
  const handleSaveSection = async (section: BuildingSection) => {
    const editedData = editingSections[section.id];

    if (!editedData) {
      toast.error('Xatolik', "O'zgarishlar topilmadi");
      return;
    }

    const mergedData: BuildingSection = { ...section, ...editedData };

    // Validation
    if (!mergedData.name?.trim()) {
      toast.error('Xatolik', "Bo'lim nomi majburiy");
      return;
    }

    if (!mergedData.contractNumber?.trim()) {
      toast.error('Xatolik', 'Shartnoma raqami majburiy');
      return;
    }

    if (!mergedData.totalAmount || mergedData.totalAmount <= 0) {
      toast.error('Xatolik', "Umumiy summa musbat son bo'lishi kerak");
      return;
    }

    if (!mergedData.startDate) {
      toast.error('Xatolik', 'Boshlanish sanasi majburiy');
      return;
    }

    if (!mergedData.endDate) {
      toast.error('Xatolik', 'Tugash sanasi majburiy');
      return;
    }

    try {
      if (section.id < 0) {
        // Create yangi section
        const createData: BuildingSectionCreateRequest = {
          name: mergedData.name,
          buildingId: mergedData.buildingId!,
          totalValue: mergedData.totalAmount,
          moneyTypeId:
            moneyTypes.find((m) => m.code === mergedData.totalAmountMoney)
              ?.id || 1,
          contractNumber: mergedData.contractNumber,
          startedDate: mergedData.startDate,
          endedDate: mergedData.endDate,
        };

        await createBuildingSection(createData);
        toast.success('Muvaffaqiyatli', "Bo'lim qo'shildi");

        // Sections ni qayta yuklash
        const response = await getBuildingSectionsByBuildingId(
          mergedData.buildingId!
        );
        const sectionsWithBuildingId = (response.data || []).map((section) => ({
          ...section,
          buildingId: mergedData.buildingId!,
        }));
        setBuildingSections((prev) => ({
          ...prev,
          [mergedData.buildingId!]: sectionsWithBuildingId,
        }));
      } else {
        // Update existing section
        const updateData: BuildingSectionUpdateRequest = {
          name: mergedData.name,
          buildingId: mergedData.buildingId!,
          totalValue: mergedData.totalAmount,
          moneyTypeId:
            moneyTypes.find((m) => m.code === mergedData.totalAmountMoney)
              ?.id || 1,
          contractNumber: mergedData.contractNumber,
          startedDate: mergedData.startDate,
          endedDate: mergedData.endDate,
        };

        await updateBuildingSection(section.id, updateData);
        toast.success('Muvaffaqiyatli', "Bo'lim yangilandi");

        // Sections ni qayta yuklash
        const response = await getBuildingSectionsByBuildingId(
          mergedData.buildingId!
        );
        const sectionsWithBuildingId = (response.data || []).map((section) => ({
          ...section,
          buildingId: mergedData.buildingId!,
        }));
        setBuildingSections((prev) => ({
          ...prev,
          [mergedData.buildingId!]: sectionsWithBuildingId,
        }));
      }

      // Clear editing state
      setModifiedSections((prev) => prev.filter((id) => id !== section.id));
      setEditingSections((prev) => {
        const newData = { ...prev };
        delete newData[section.id];
        return newData;
      });
    } catch (error: any) {
      console.error('Section save error:', error);
      const errorMessage =
        error?.response?.data?.message || error.message || 'Saqlashda xatolik';
      toast.error('Xatolik', errorMessage);
    }
  };

  // Section tahrirlashni bekor qilish
  const handleCancelSectionEdit = (section: BuildingSection) => {
    setEditingSections((prev) => {
      const newData = { ...prev };
      delete newData[section.id];
      return newData;
    });
    setModifiedSections((prev) => prev.filter((id) => id !== section.id));

    // Agar yangi section bo'lsa, ro'yxatdan o'chirish
    if (section.id < 0 && section.buildingId) {
      setBuildingSections((prev) => ({
        ...prev,
        [section.buildingId!]:
          prev[section.buildingId!]?.filter((s) => s.id !== section.id) || [],
      }));
    }
  };

  // Section ni o'chirish
  const handleDeleteSection = async (section: BuildingSection) => {
    if (section.id < 0) {
      // Yangi section ni bekor qilish
      handleCancelSectionEdit(section);
      toast.success("O'chirildi", "Yangi bo'lim bekor qilindi");
      return;
    }

    try {
      await deleteBuildingSection(section.id);
      toast.success('Muvaffaqiyatli', "Bo'lim o'chirildi");

      // Sections ni qayta yuklash
      if (section.buildingId) {
        const response = await getBuildingSectionsByBuildingId(
          section.buildingId
        );
        const sectionsWithBuildingId = (response.data || []).map((s) => ({
          ...s,
          buildingId: section.buildingId!,
        }));
        setBuildingSections((prev) => ({
          ...prev,
          [section.buildingId!]: sectionsWithBuildingId,
        }));
      }
    } catch (error: any) {
      console.error('Section delete error:', error);
      const errorMessage =
        error?.response?.data?.message ||
        error.message ||
        "O'chirishda xatolik";
      toast.error('Xatolik', errorMessage);
    }
  };

  // Get display data with children (building sections)
  const displayData = buildings.map((building) => {
    const edited = editingData[building.id];
    const buildingData = edited ? { ...building, ...edited } : building;

    // Add children if sections were loaded (even if empty)
    const sections = buildingSections[building.id];
    if (sections !== undefined) {
      return {
        ...buildingData,
        children: sections.map((section) => {
          // Apply editing state if exists
          const sectionEdited = editingSections[section.id];
          const sectionData = sectionEdited
            ? { ...section, ...sectionEdited }
            : section;

          return {
            ...sectionData,
            id: section.id,
            name: sectionData.name,
            contractNumber: sectionData.contractNumber,
            startDate: sectionData.startDate,
            endDate: sectionData.endDate,
            totalAmount: sectionData.totalAmount,
            totalAmountMoney: sectionData.totalAmountMoney,
            status: sectionData.status as
              | 'NOT_STARTED'
              | 'IN_PROGRESS'
              | 'COMPLETED'
              | 'SUSPENDED',
            usedAmount: sectionData.usedAmount,
            usedAmountMoney: sectionData.usedAmountMoney,
            difference: sectionData.difference,
            completionPercent: sectionData.completionPercent,
            comment: sectionData.comment,
            imageUrl: sectionData.imageUrl,
            buildingId: section.buildingId || building.id, // ⭐ Ensure buildingId is always present
            isResource: true, // ⭐ Sections uchun strelka ko'rinmasligi uchun
          };
        }),
      };
    }

    return buildingData;
  });

  const newRows = Object.entries(editingData)
    .filter(([id]) => Number(id) < 0)
    .map(([id, data]) => ({ id: Number(id), ...data } as BuildingItem));

  const allDisplayData = [...newRows, ...displayData];

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<BuildingItem> = useMemo(
    () => ({
      columns: [
        {
          id: 'name',
          label: 'Объект номи',
          accessor: 'name',
          width: 15,
          editable: true,
          maxLength: 200,
          render: (value, row) => {
            // @ts-ignore - Check if section or building
            const isSection = row.isResource;
            const isEditing = isSection
              ? modifiedSections.includes(row.id)
              : modifiedRows.includes(row.id);

            if (isEditing) {
              const editValue = isSection
                ? editingSections[row.id]?.name || value || ''
                : editingData[row.id]?.name || value || '';

              return (
                <Input
                  type="text"
                  value={editValue}
                  onChange={(e) =>
                    handleUniversalCellEdit(row.id, 'name', e.target.value)
                  }
                  className="w-full h-8 text-xs"
                  placeholder="Объект номи"
                  maxLength={200}
                  onClick={(e) => e.stopPropagation()}
                />
              );
            }

            return (
              <span
                className="cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block truncate"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isSection) {
                    handleSectionRowEdit(row as unknown as BuildingSection);
                  } else {
                    handleRowEdit(row);
                  }
                }}
                title={value || ''}
              >
                {value || '-'}
              </span>
            );
          },
        },
        {
          id: 'contractNumber',
          label: 'Шартнома рақами',
          accessor: 'contractNumber',
          width: 12,
          editable: true,
          maxLength: 100,
          render: (value, row) => {
            // @ts-ignore - Check if section or building
            const isSection = row.isResource;
            const isEditing = isSection
              ? modifiedSections.includes(row.id)
              : modifiedRows.includes(row.id);

            if (isEditing) {
              const editValue = isSection
                ? editingSections[row.id]?.contractNumber || value || ''
                : editingData[row.id]?.contractNumber || value || '';

              return (
                <Input
                  type="text"
                  value={editValue}
                  onChange={(e) =>
                    handleUniversalCellEdit(
                      row.id,
                      'contractNumber',
                      e.target.value
                    )
                  }
                  className="w-full h-8 text-xs"
                  placeholder="Шартнома рақами"
                  maxLength={100}
                  onClick={(e) => e.stopPropagation()}
                />
              );
            }

            return (
              <span
                className="cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block truncate"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isSection) {
                    handleSectionRowEdit(row as unknown as BuildingSection);
                  } else {
                    handleRowEdit(row);
                  }
                }}
                title={value || ''}
              >
                {value || '-'}
              </span>
            );
          },
        },
        {
          id: 'startDate',
          label: 'Бошланиш',
          accessor: 'startDate',
          width: 10,
          editable: true,
          render: (value, row) => {
            // @ts-ignore - Check if section or building
            const isSection = row.isResource;
            const isEditing = isSection
              ? modifiedSections.includes(row.id)
              : modifiedRows.includes(row.id);

            if (isEditing) {
              const editValue = isSection
                ? editingSections[row.id]?.startDate || value || ''
                : editingData[row.id]?.startDate || value || '';

              return (
                <Input
                  type="date"
                  value={editValue}
                  onChange={(e) =>
                    handleUniversalCellEdit(row.id, 'startDate', e.target.value)
                  }
                  className="w-full h-8 text-xs"
                  onClick={(e) => e.stopPropagation()}
                />
              );
            }

            return (
              <span
                className="w-24 cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isSection) {
                    handleSectionRowEdit(row as unknown as BuildingSection);
                  } else {
                    handleRowEdit(row);
                  }
                }}
              >
                {value || '-'}
              </span>
            );
          },
        },
        {
          id: 'endDate',
          label: 'Тугаш',
          accessor: 'endDate',
          width: 10,
          editable: true,
          render: (value, row) => {
            // @ts-ignore - Check if section or building
            const isSection = row.isResource;
            const isEditing = isSection
              ? modifiedSections.includes(row.id)
              : modifiedRows.includes(row.id);

            if (isEditing) {
              const editValue = isSection
                ? editingSections[row.id]?.endDate || value || ''
                : editingData[row.id]?.endDate || value || '';

              return (
                <Input
                  type="date"
                  value={editValue}
                  onChange={(e) =>
                    handleUniversalCellEdit(row.id, 'endDate', e.target.value)
                  }
                  className="w-full h-8 text-xs"
                  onClick={(e) => e.stopPropagation()}
                />
              );
            }

            return (
              <span
                className="w-24 cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isSection) {
                    handleSectionRowEdit(row as unknown as BuildingSection);
                  } else {
                    handleRowEdit(row);
                  }
                }}
              >
                {value || '-'}
              </span>
            );
          },
        },
        {
          id: 'totalAmount',
          label: 'Объект суммаси',
          accessor: 'totalAmount',
          width: 12,
          editable: true,
          render: (value, row) => {
            // @ts-ignore - Check if section or building
            const isSection = row.isResource;
            const isEditing = isSection
              ? modifiedSections.includes(row.id)
              : modifiedRows.includes(row.id);

            if (isEditing) {
              const editValue = isSection
                ? editingSections[row.id]?.totalAmount ?? value ?? 0
                : editingData[row.id]?.totalAmount ?? value ?? 0;

              const moneyValue = isSection
                ? editingSections[row.id]?.totalAmountMoney ||
                  row.totalAmountMoney
                : editingData[row.id]?.totalAmountMoney || row.totalAmountMoney;

              return (
                <div className="flex gap-1">
                  <FormattedNumberInput
                    value={editValue}
                    onChange={(num) =>
                      handleUniversalCellEdit(row.id, 'totalAmount', num)
                    }
                    placeholder="Сумма"
                    className="w-[150px] h-8 text-xs flex-1"
                    inputProps={{ onClick: (e: any) => e.stopPropagation() }}
                  />
                  <EditableCombobox
                    value={
                      moneyTypes
                        .find((m) => m.code === moneyValue)
                        ?.id.toString() || '1'
                    }
                    options={moneyTypeOptions}
                    onChange={(newValue) => {
                      const money = moneyTypes.find(
                        (m) => m.id === Number(newValue)
                      );
                      if (money) {
                        handleUniversalCellEdit(
                          row.id,
                          'totalAmountMoney',
                          money.code
                        );
                      }
                    }}
                    placeholder="Валюта"
                    allowCustomValue={false}
                  />
                </div>
              );
            }

            return (
              <span
                className="font-medium cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isSection) {
                    handleSectionRowEdit(row as unknown as BuildingSection);
                  } else {
                    handleRowEdit(row);
                  }
                }}
              >
                {value ? value.toLocaleString() : '0'} {row.totalAmountMoney}
              </span>
            );
          },
        },
        {
          id: 'usedAmount',
          label: 'Ишлатилган',
          accessor: 'usedAmount',
          width: 10,
          render: (value, row) => (
            <span className="text-blue-600 font-medium">
              {value ? value.toLocaleString() : '0'} {row.usedAmountMoney}
            </span>
          ),
        },
        {
          id: 'difference',
          label: 'Қолган',
          accessor: 'difference',
          width: 10,
          render: (value, row) => (
            <span className="text-green-600 font-medium">
              {value ? value.toLocaleString() : '0'} {row.totalAmountMoney}
            </span>
          ),
        },
        {
          id: 'completionPercent',
          label: 'Фоиз',
          accessor: 'completionPercent',
          width: 8,
          render: (value) => (
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{ width: `${value || 0}%` }}
                />
              </div>
              <span className="text-xs font-medium">{value || 0}%</span>
            </div>
          ),
        },
        {
          id: 'status',
          label: 'Статус',
          accessor: 'status',
          width: 10,
          editable: true,
          render: (value, row) => {
            // @ts-ignore - Check if section or building
            const isSection = row.isResource;
            const isEditing = isSection
              ? modifiedSections.includes(row.id)
              : modifiedRows.includes(row.id);

            if (isEditing) {
              const editValue = isSection
                ? editingSections[row.id]?.status || value || 'NOT_STARTED'
                : editingData[row.id]?.status || value || 'NOT_STARTED';

              return (
                <select
                  value={editValue}
                  onChange={(e) =>
                    handleUniversalCellEdit(row.id, 'status', e.target.value)
                  }
                  className="w-full border rounded px-2 py-1 text-xs"
                  onClick={(e) => e.stopPropagation()}
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              );
            }

            const statusColors = {
              NOT_STARTED: 'bg-gray-100 text-gray-700',
              IN_PROGRESS: 'bg-blue-100 text-blue-700',
              COMPLETED: 'bg-green-100 text-green-700',
              SUSPENDED: 'bg-red-100 text-red-700',
            };

            const statusLabels = {
              NOT_STARTED: 'Boshlanmagan',
              IN_PROGRESS: 'Jarayonda',
              COMPLETED: 'Yakunlangan',
              SUSPENDED: "To'xtatilgan",
            };

            return (
              <span
                className={`px-2 py-1 rounded text-xs font-medium cursor-pointer hover:opacity-80 ${
                  statusColors[value as keyof typeof statusColors]
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isSection) {
                    handleSectionRowEdit(row as unknown as BuildingSection);
                  } else {
                    handleRowEdit(row);
                  }
                }}
              >
                {statusLabels[value as keyof typeof statusLabels]}
              </span>
            );
          },
        },
        {
          id: 'comment',
          label: 'Изоҳ',
          accessor: 'comment',
          width: 10,
          editable: true,
          maxLength: 500,
          render: (value, row) => {
            // @ts-ignore - Check if section or building
            const isSection = row.isResource;
            const isEditing = isSection
              ? modifiedSections.includes(row.id)
              : modifiedRows.includes(row.id);

            if (isEditing) {
              const editValue = isSection
                ? editingSections[row.id]?.comment || value || ''
                : editingData[row.id]?.comment || value || '';

              return (
                <Input
                  type="text"
                  value={editValue}
                  onChange={(e) =>
                    handleUniversalCellEdit(row.id, 'comment', e.target.value)
                  }
                  className="w-full h-8 text-xs"
                  placeholder="Изоҳ"
                  maxLength={500}
                  onClick={(e) => e.stopPropagation()}
                />
              );
            }

            return (
              <span
                className="cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block truncate"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isSection) {
                    handleSectionRowEdit(row as unknown as BuildingSection);
                  } else {
                    handleRowEdit(row);
                  }
                }}
                title={value || ''}
              >
                {value || '-'}
              </span>
            );
          },
        },
      ],
      actions: [
        {
          label: "Bo'lim qo'shish",
          icon: <Plus size={16} />,
          variant: 'outline',
          onClick: (row) => {
            handleAddSectionToBuilding(row.id);
          },
          show: (row) => {
            // @ts-ignore - Faqat building uchun (section emas)
            return (
              !row.isResource &&
              !modifiedRows.includes(row.id) &&
              buildingSections[row.id] !== undefined
            );
          },
        },
        {
          label: 'Saqlash',
          icon: <Save size={16} className="text-green-600" />,
          variant: 'default',
          onClick: (row) => {
            // @ts-ignore - isResource section uchun
            if (row.isResource) {
              handleSaveSection(row as unknown as BuildingSection);
            } else {
              handleSaveRow(row.id);
            }
          },
          show: (row) => {
            // @ts-ignore
            if (row.isResource) {
              return modifiedSections.includes(row.id);
            }
            return modifiedRows.includes(row.id);
          },
        },
        {
          label: 'Bekor qilish',
          icon: <X size={16} className="text-red-600" />,
          variant: 'outline',
          onClick: (row) => {
            // @ts-ignore
            if (row.isResource) {
              handleCancelSectionEdit(row as unknown as BuildingSection);
            } else {
              handleCancelEdit(row.id);
            }
          },
          show: (row) => {
            // @ts-ignore
            if (row.isResource) {
              return modifiedSections.includes(row.id);
            }
            return modifiedRows.includes(row.id);
          },
        },
        {
          label: "O'chirish",
          icon: <Trash2 size={16} className="text-red-600" />,
          variant: 'destructive',
          onClick: (row) => {
            // @ts-ignore
            if (row.isResource) {
              handleDeleteSection(row as unknown as BuildingSection);
            } else {
              handleDeleteClick(row.id);
            }
          },
          show: (row) => {
            // @ts-ignore
            if (row.isResource) {
              return !modifiedSections.includes(row.id);
            }
            return !modifiedRows.includes(row.id);
          },
        },
      ],
      enableSelection: false,
      enablePagination: true,
      itemsPerPage: size,
      onRowClick: handleRowEdit,
    }),
    [
      modifiedRows,
      modifiedSections,
      editingData,
      editingSections,
      moneyTypeOptions,
      moneyTypes,
      statusOptions,
      handleUniversalCellEdit,
      handleSectionRowEdit,
      handleRowEdit,
      handleAddSectionToBuilding,
      handleSaveSection,
      handleCancelSectionEdit,
      handleDeleteSection,
      handleSaveRow,
      handleCancelEdit,
      handleDeleteClick,
      buildingSections,
      size,
    ]
  );

  // Refs for measuring filter height
  const filtersRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState<string>('calc(100vh - 250px)');

  // Calculate table height based on filter height
  useLayoutEffect(() => {
    const calculateHeight = () => {
      if (!filtersRef.current) {
        // If ref is not ready, use default calculation
        const defaultHeight = window.innerHeight - 250; // Approximate header + filter heights
        setTableHeight(`${Math.max(400, defaultHeight)}px`);
        return;
      }

      const headerHeight = 56; // MainLayout header height (approximately)
      const filtersHeight = filtersRef.current.offsetHeight;
      const padding = 32; // Total padding

      const availableHeight =
        window.innerHeight - headerHeight - filtersHeight - padding;
      setTableHeight(`${Math.max(400, availableHeight)}px`);
    };

    // Calculate after a short delay to ensure ref is ready
    const timeoutId = setTimeout(() => {
      calculateHeight();
    }, 0);

    // Observe window resize
    window.addEventListener('resize', calculateHeight);

    // Observe filters height changes using ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      calculateHeight();
    });

    // Use setTimeout to ensure ref is mounted before observing
    const observeTimeoutId = setTimeout(() => {
      if (filtersRef.current) {
        resizeObserver.observe(filtersRef.current);
      }
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      clearTimeout(observeTimeoutId);
      window.removeEventListener('resize', calculateHeight);
      resizeObserver.disconnect();
    };
  }, []);

  // Column visibility and order
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useBuildingColumns(tableConfig.columns);

  // ======================================
  // RENDER
  // ======================================

  if (loading && buildings.length === 0) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Xatolik yuz berdi</p>
          <p>{error}</p>
          <Button onClick={refetch} className="mt-4">
            Qayta yuklash
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col">
      {/* Navbar */}
      <div
        ref={filtersRef}
        className="flex-shrink-0 bg-white border-b shadow-sm py-3 px-4"
      >
        <div className="flex justify-between items-center gap-3">
          {/* Left side - Search + Pagination */}
          <div className="flex gap-3 items-center flex-1">
            {/* Search */}
            <div className="relative w-[400px]">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={16}
              />
              <Input
                placeholder="Қидириш..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="pl-9 h-9"
              />
            </div>

            {/* Pagination */}
            <div className="flex-1">
              <TablePagination
                page={page}
                size={size}
                total={metadata.total}
                onPageChange={setPage}
                onSizeChange={(_newSize: number) => {
                  // size is constant, so we don't change it
                  setPage(0);
                }}
              />
            </div>
          </div>

          {/* Right side - Settings + Add Button */}
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setColumnVisibilityDialogOpen(true)}
              className="h-9 flex items-center gap-2"
            >
              <Settings2 size={16} />
              Устунлар
            </Button>

            <Button
              onClick={handleAddNew}
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9"
            >
              <Plus size={16} />
              Янги қўшиш
            </Button>
          </div>
        </div>
      </div>

      {/* Stats and Actions Bar */}
      {/* {(selectedRows.length > 0 || modifiedRows.length > 0) && (
        <div className="bg-white border-b shadow-sm py-3 px-4">
          <div className="flex justify-between items-center gap-4">
            <div className="flex gap-3">
              {selectedRows.length > 0 && (
                <Button
                  variant="destructive"
                  onClick={handleDeleteSelectedClick}
                  className="flex items-center gap-2"
                >
                  <Trash2 size={16} />
                  O'chirish ({selectedRows.length})
                </Button>
              )}
            </div>

            {modifiedRows.length > 0 && (
              <div className="flex items-center gap-2 px-3 py-2 bg-yellow-100 text-yellow-800 rounded text-sm font-medium">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
                </svg>
                {modifiedRows.length} ta o'zgartirilgan
              </div>
            )}
          </div>
        </div>
      )} */}

      {/* Table */}
      <div
        className="overflow-y-auto overflow-x-hidden flex-shrink-0"
        style={{ height: tableHeight }}
      >
        <DataTree
          data={allDisplayData}
          config={tableConfig}
          onCellEdit={handleUniversalCellEdit}
          onExpand={handleToggleExpand}
          modifiedRows={[...modifiedRows, ...modifiedSections]}
          storageKey="objects-table-widths"
          visibleColumns={
            visibleColumns.length > 0 ? visibleColumns : undefined
          }
          columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
        />
      </div>

      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={tableConfig.columns}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="objects-table-columns"
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ishonchingiz komilmi?"
        description="Obyekt o'chiriladi. Bu amalni qaytarib bo'lmaydi."
        confirmText="O'chirish"
        cancelText="Bekor qilish"
        variant="destructive"
      />
    </div>
  );
};

export default ObjectsPage;
