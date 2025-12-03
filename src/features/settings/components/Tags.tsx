import {
  Plus,
  Trash2,
  Save,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useState, useEffect, useMemo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useAppToast } from '@/components/common/Toast';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTags } from '../hooks/useTags';
import { Skeleton } from '@/components/ui/skeleton';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';

interface TagItem {
  id: number;
  name: string;
  type: 'TRANSACTION' | 'WORK' | 'MATERIAL' | 'GENERAL';
  color: string;
  status: 'ACTIVE' | 'INACTIVE';
}

const Tags = () => {
  const toast = useAppToast();

  // Pagination states
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const {
    tags: apiTags,
    loading,
    error,
    metadata,
    createTag,
    updateTag,
    deleteTag,
    refetch,
  } = useTags({
    page,
    size,
  });

  // Map API tags to local format with UI fields
  const [localTags, setLocalTags] = useState<TagItem[]>([]);

  useEffect(() => {
    // Load tags from localStorage for UI fields (type, color, status)
    const storedTags = localStorage.getItem('tags-ui-data');
    const uiData = storedTags ? JSON.parse(storedTags) : {};

    const mappedTags = apiTags.map((tag) => {
      const uiFields = uiData[tag.id] || {};
      return {
        id: tag.id,
        name: tag.name,
        type: uiFields.type || 'GENERAL',
        color: uiFields.color || '#3B82F6',
        status: uiFields.status || 'ACTIVE',
      };
    });

    setLocalTags(mappedTags);
  }, [apiTags]);

  // Save UI fields to localStorage
  const saveUIToLocalStorage = (
    id: number,
    fields: { type?: string; color?: string; status?: string }
  ) => {
    const stored = localStorage.getItem('tags-ui-data');
    const uiData = stored ? JSON.parse(stored) : {};
    uiData[id] = { ...uiData[id], ...fields };
    localStorage.setItem('tags-ui-data', JSON.stringify(uiData));
  };

  // States
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<TagItem>>
  >({});
  const [searchText, setSearchText] = useState('');
  const [filterType] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: 'single' | 'multiple';
    id?: number;
  }>({ open: false, type: 'single' });

  // Handlers
  const handleAddNew = () => {
    const newId = Math.min(...localTags.map((t) => t.id), 0) - 1;
    const newTag: TagItem = {
      id: newId,
      name: '',
      type: 'GENERAL',
      color: '#3B82F6',
      status: 'ACTIVE',
    };
    setLocalTags([newTag, ...localTags]);
    setModifiedRows([newId, ...modifiedRows]);
    setEditingData({ ...editingData, [newId]: newTag });
  };

  const handleRowEdit = (row: TagItem) => {
    if (!modifiedRows.includes(row.id)) {
      setModifiedRows([row.id]);
      setEditingData({ [row.id]: { ...row } });
    }
  };

  const handleCellEdit = (id: number, field: keyof TagItem, value: string) => {
    setEditingData({
      ...editingData,
      [id]: { ...editingData[id], [field]: value },
    });
  };

  const handleSave = async (id: number) => {
    const edited = editingData[id];
    if (!edited) return;

    if (!edited.name?.trim()) {
      toast.error('Tag nomini kiriting');
      return;
    }

    try {
      if (id < 0) {
        // Create new tag
        const result = await createTag({ name: edited.name.trim() });
        if (result.success && result.data) {
          // Save UI fields to localStorage using the new tag ID
          if (edited.type || edited.color || edited.status) {
            saveUIToLocalStorage(result.data.id, {
              type: edited.type,
              color: edited.color,
              status: edited.status,
            });
          }
          await refetch();
          toast.success("Tag qo'shildi");
        } else {
          toast.error(result.error || "Tag qo'shishda xatolik");
          return;
        }
      } else {
        // Update existing tag
        const result = await updateTag(id, { name: edited.name.trim() });
        if (result.success) {
          // Save UI fields to localStorage
          if (edited.type || edited.color || edited.status) {
            saveUIToLocalStorage(id, {
              type: edited.type,
              color: edited.color,
              status: edited.status,
            });
          }
          // Update local state
          setLocalTags((prev) =>
            prev.map((item) => (item.id === id ? { ...item, ...edited } : item))
          );
          await refetch();
          toast.success('Tag yangilandi');
        } else {
          toast.error(result.error || 'Tag yangilashda xatolik');
          return;
        }
      }

      setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
      const newEditingData = { ...editingData };
      delete newEditingData[id];
      setEditingData(newEditingData);
    } catch (err) {
      console.error('Save error:', err);
      toast.error('Xatolik yuz berdi');
    }
  };

  const handleCancel = (id: number) => {
    if (id < 0) {
      setLocalTags(localTags.filter((t) => t.id !== id));
    }
    setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
    const newEditingData = { ...editingData };
    delete newEditingData[id];
    setEditingData(newEditingData);
  };

  const handleDelete = async (id: number) => {
    try {
      const result = await deleteTag(id);
      if (result.success) {
        // Remove UI data from localStorage
        const stored = localStorage.getItem('tags-ui-data');
        if (stored) {
          const uiData = JSON.parse(stored);
          delete uiData[id];
          localStorage.setItem('tags-ui-data', JSON.stringify(uiData));
        }
        await refetch();
        setSelectedRows(selectedRows.filter((rowId) => rowId !== id));
        setDeleteDialog({ open: false, type: 'single' });
        toast.success("Tag o'chirildi");
      } else {
        toast.error(result.error || "Tag o'chirishda xatolik");
      }
    } catch (err) {
      console.error('Delete error:', err);
      toast.error('Xatolik yuz berdi');
    }
  };

  const handleDeleteMultiple = async () => {
    try {
      const deletePromises = selectedRows.map((id) => deleteTag(id));
      const results = await Promise.all(deletePromises);

      const failed = results.filter((r) => !r.success);
      if (failed.length > 0) {
        toast.error(`${failed.length} ta tag o'chirishda xatolik`);
      } else {
        // Remove UI data from localStorage
        const stored = localStorage.getItem('tags-ui-data');
        if (stored) {
          const uiData = JSON.parse(stored);
          selectedRows.forEach((id) => delete uiData[id]);
          localStorage.setItem('tags-ui-data', JSON.stringify(uiData));
        }
        await refetch();
        setSelectedRows([]);
        setDeleteDialog({ open: false, type: 'multiple' });
        toast.success(`${selectedRows.length} ta tag o'chirildi`);
      }
    } catch (err) {
      console.error('Delete multiple error:', err);
      toast.error('Xatolik yuz berdi');
    }
  };

  // Filter and display data with editing
  const displayData = useMemo(() => {
    let filtered = localTags;

    // Client-side search filter
    if (searchText) {
      const searchLower = searchText.toLowerCase();
      filtered = filtered.filter((tag) =>
        tag.name.toLowerCase().includes(searchLower)
      );
    }

    // Client-side type filter
    if (filterType) {
      filtered = filtered.filter((tag) => tag.type === filterType);
    }

    // Apply editing data
    return filtered.map((tag) => {
      const edited = editingData[tag.id];
      return edited ? { ...tag, ...edited } : tag;
    });
  }, [localTags, editingData, searchText, filterType]);

  // Table Config
  const tableConfig: DataTableConfig<TagItem> = {
    columns: [
      {
        id: 'name',
        label: 'Nomi',
        accessor: 'name',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.name ?? row.name;
          return isEditing ? (
            <Input
              value={editValue}
              onChange={(e) => handleCellEdit(row.id, 'name', e.target.value)}
              className="w-full"
              placeholder="Тег номи"
            />
          ) : (
            <div className="flex items-center gap-2">
              <span className="font-medium">{row.name || '-'}</span>
            </div>
          );
        },
      },
    ],
    actions: [
      {
        label: 'Saqlash',
        icon: <Save className="w-4 h-4" />,
        onClick: (row) => handleSave(row.id),
        variant: 'default',
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: 'Bekor qilish',
        icon: <X className="w-4 h-4" />,
        onClick: (row) => handleCancel(row.id),
        variant: 'outline',
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "O'chirish",
        icon: <Trash2 className="w-4 h-4" />,
        onClick: (row) =>
          setDeleteDialog({ open: true, type: 'single', id: row.id }),
        variant: 'destructive',
        show: (row) => !modifiedRows.includes(row.id),
      },
    ],
    enableSelection: false,
    enablePagination: false, // We use custom pagination
    onRowClick: handleRowEdit,
  };

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 40,
    }
  );

  if (loading && localTags.length === 0) {
    return (
      <div className="w-full h-full flex flex-col bg-white p-4">
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <Button onClick={() => refetch()}>Qayta urinish</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* Toolbar */}
      <div
        ref={filtersRef}
        className="flex items-center justify-between gap-4 p-1 flex-shrink-0"
      >
        <div className="flex items-center gap-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Tag qidirish..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleAddNew} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Tag qo'shish
          </Button>
        </div>
      </div>

      {/* Table */}
      <div
        className="flex-1 overflow-hidden flex flex-col min-h-0"
        style={{ height: tableHeight }}
      >
        <div className="flex-1 overflow-auto">
          <DataTable
            data={displayData}
            config={tableConfig}
            selectedRows={selectedRows}
            onSelectRow={(id) => {
              const numId = typeof id === 'string' ? parseInt(id) : id;
              setSelectedRows((prev) =>
                prev.includes(numId)
                  ? prev.filter((rowId) => rowId !== numId)
                  : [...prev, numId]
              );
            }}
            onSelectAll={(select) => {
              setSelectedRows(select ? displayData.map((t) => t.id) : []);
            }}
            selectAll={
              selectedRows.length === displayData.length &&
              displayData.length > 0
            }
            modifiedRows={modifiedRows}
          />
        </div>

        {/* Pagination */}
        {metadata.total > 0 && (
          <div className="flex items-center justify-between gap-4 p-4 border-t flex-shrink-0 bg-white">
            <div className="text-sm text-gray-600">
              {page * size + 1}-{Math.min((page + 1) * size, metadata.total)} /{' '}
              {metadata.total}
            </div>

            <div className="flex items-center gap-3">
              {/* Page Size Selector */}
              <Select
                value={String(size)}
                onValueChange={(value) => {
                  setSize(Number(value));
                  setPage(0);
                }}
              >
                <SelectTrigger className="w-[70px] h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>

              {/* Navigation Buttons */}
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={(page + 1) * size >= metadata.total}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Delete Dialogs */}
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === 'single'}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={() => deleteDialog.id && handleDelete(deleteDialog.id)}
        title="Tagni o'chirish"
        description="Haqiqatan ham bu tagni o'chirmoqchimisiz?"
      />
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === 'multiple'}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={handleDeleteMultiple}
        title="Taglarni o'chirish"
        description={`Haqiqatan ham ${selectedRows.length} ta tagni o'chirmoqchimisiz?`}
      />
    </div>
  );
};

export default Tags;
