import { Plus, Trash2, Save, X, Search } from 'lucide-react';
import { useRef, useState } from 'react';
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
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';

interface PrivacyItem {
  id: number;
  roleName: string;
  description: string;
  canRead: boolean;
  canWrite: boolean;
  canDelete: boolean;
  canExport: boolean;
  status: 'ACTIVE' | 'INACTIVE';
}

const Privacy = () => {
  const toast = useAppToast();

  // Mock Data
  const [privacyRoles, setPrivacyRoles] = useState<PrivacyItem[]>([
    {
      id: 1,
      roleName: 'Administrator',
      description: "To'liq tizim huquqlari",
      canRead: true,
      canWrite: true,
      canDelete: true,
      canExport: true,
      status: 'ACTIVE',
    },
    {
      id: 2,
      roleName: 'Manager',
      description: "O'qish va yozish huquqlari",
      canRead: true,
      canWrite: true,
      canDelete: false,
      canExport: true,
      status: 'ACTIVE',
    },
    {
      id: 3,
      roleName: 'Viewer',
      description: "Faqat ko'rish huquqi",
      canRead: true,
      canWrite: false,
      canDelete: false,
      canExport: false,
      status: 'ACTIVE',
    },
    {
      id: 4,
      roleName: 'Guest',
      description: 'Cheklangan huquqlar',
      canRead: true,
      canWrite: false,
      canDelete: false,
      canExport: false,
      status: 'INACTIVE',
    },
  ]);

  // States
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<PrivacyItem>>
  >({});
  const [searchText, setSearchText] = useState('');
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: 'single' | 'multiple';
    id?: number;
  }>({ open: false, type: 'single' });

  // Handlers
  const handleAddNew = () => {
    const newId = Math.min(...privacyRoles.map((r) => r.id), 0) - 1;
    const newRole: PrivacyItem = {
      id: newId,
      roleName: '',
      description: '',
      canRead: true,
      canWrite: false,
      canDelete: false,
      canExport: false,
      status: 'ACTIVE',
    };
    setPrivacyRoles([newRole, ...privacyRoles]);
    setModifiedRows([newId, ...modifiedRows]);
    setEditingData({ ...editingData, [newId]: newRole });
  };

  const handleRowEdit = (row: PrivacyItem) => {
    if (!modifiedRows.includes(row.id)) {
      setModifiedRows([...modifiedRows, row.id]);
      setEditingData({ ...editingData, [row.id]: { ...row } });
    }
  };

  const handleCellEdit = (
    id: number,
    field: keyof PrivacyItem,
    value: string | boolean
  ) => {
    setEditingData({
      ...editingData,
      [id]: { ...editingData[id], [field]: value },
    });
  };

  const handleSave = (id: number) => {
    const edited = editingData[id];
    if (!edited) return;

    if (!edited.roleName?.trim()) {
      toast.error('Rol nomini kiriting');
      return;
    }

    setPrivacyRoles((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...edited } : item))
    );

    setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
    const newEditingData = { ...editingData };
    delete newEditingData[id];
    setEditingData(newEditingData);

    toast.success(id < 0 ? "Rol qo'shildi" : 'Rol yangilandi');
  };

  const handleCancel = (id: number) => {
    if (id < 0) {
      setPrivacyRoles(privacyRoles.filter((r) => r.id !== id));
    }
    setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
    const newEditingData = { ...editingData };
    delete newEditingData[id];
    setEditingData(newEditingData);
  };

  const handleDelete = (id: number) => {
    setPrivacyRoles(privacyRoles.filter((r) => r.id !== id));
    setSelectedRows(selectedRows.filter((rowId) => rowId !== id));
    setDeleteDialog({ open: false, type: 'single' });
    toast.success("Rol o'chirildi");
  };

  const handleDeleteMultiple = () => {
    setPrivacyRoles(privacyRoles.filter((r) => !selectedRows.includes(r.id)));
    setSelectedRows([]);
    setDeleteDialog({ open: false, type: 'multiple' });
    toast.success(`${selectedRows.length} ta rol o'chirildi`);
  };

  // Filter
  const filteredRoles = privacyRoles.filter((role) => {
    const searchLower = searchText.toLowerCase();
    return (
      role.roleName.toLowerCase().includes(searchLower) ||
      role.description.toLowerCase().includes(searchLower)
    );
  });

  const displayData = filteredRoles.map((role) => {
    const edited = editingData[role.id];
    return edited ? { ...role, ...edited } : role;
  });

  // Table Config
  const tableConfig: DataTableConfig<PrivacyItem> = {
    columns: [
      {
        id: 'roleName',
        label: 'Rol nomi',
        accessor: 'roleName',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.roleName ?? row.roleName;
          return isEditing ? (
            <Input
              value={editValue}
              onChange={(e) =>
                handleCellEdit(row.id, 'roleName', e.target.value)
              }
              className="w-full"
              placeholder="Рол номи"
            />
          ) : (
            <span className="font-medium">{row.roleName || '-'}</span>
          );
        },
      },
      {
        id: 'description',
        label: 'Tavsif',
        accessor: 'description',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.description ?? row.description;
          return isEditing ? (
            <Input
              value={editValue}
              onChange={(e) =>
                handleCellEdit(row.id, 'description', e.target.value)
              }
              className="w-full"
              placeholder="Тавсиф"
            />
          ) : (
            <span className="text-sm text-gray-600">
              {row.description || '-'}
            </span>
          );
        },
      },
      {
        id: 'canRead',
        label: "O'qish",
        accessor: 'canRead',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.canRead ?? row.canRead;
          return isEditing ? (
            <Checkbox
              checked={editValue}
              onCheckedChange={(checked) =>
                handleCellEdit(row.id, 'canRead', checked as boolean)
              }
            />
          ) : (
            <Badge variant={row.canRead ? 'default' : 'secondary'}>
              {row.canRead ? '✓' : '✗'}
            </Badge>
          );
        },
      },
      {
        id: 'canWrite',
        label: 'Yozish',
        accessor: 'canWrite',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.canWrite ?? row.canWrite;
          return isEditing ? (
            <Checkbox
              checked={editValue}
              onCheckedChange={(checked) =>
                handleCellEdit(row.id, 'canWrite', checked as boolean)
              }
            />
          ) : (
            <Badge variant={row.canWrite ? 'default' : 'secondary'}>
              {row.canWrite ? '✓' : '✗'}
            </Badge>
          );
        },
      },
      {
        id: 'canDelete',
        label: "O'chirish",
        accessor: 'canDelete',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.canDelete ?? row.canDelete;
          return isEditing ? (
            <Checkbox
              checked={editValue}
              onCheckedChange={(checked) =>
                handleCellEdit(row.id, 'canDelete', checked as boolean)
              }
            />
          ) : (
            <Badge variant={row.canDelete ? 'default' : 'secondary'}>
              {row.canDelete ? '✓' : '✗'}
            </Badge>
          );
        },
      },
      {
        id: 'canExport',
        label: 'Eksport',
        accessor: 'canExport',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.canExport ?? row.canExport;
          return isEditing ? (
            <Checkbox
              checked={editValue}
              onCheckedChange={(checked) =>
                handleCellEdit(row.id, 'canExport', checked as boolean)
              }
            />
          ) : (
            <Badge variant={row.canExport ? 'default' : 'secondary'}>
              {row.canExport ? '✓' : '✗'}
            </Badge>
          );
        },
      },
      {
        id: 'status',
        label: 'Holat',
        accessor: 'status',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.status ?? row.status;
          return isEditing ? (
            <Select
              value={editValue}
              onValueChange={(value) => handleCellEdit(row.id, 'status', value)}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">Faol</SelectItem>
                <SelectItem value="INACTIVE">Nofaol</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <Badge variant={row.status === 'ACTIVE' ? 'default' : 'secondary'}>
              {row.status === 'ACTIVE' ? 'Faol' : 'Nofaol'}
            </Badge>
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
    onRowClick: handleRowEdit,
  };

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* Toolbar */}
      <div
        ref={filtersRef}
        className="flex items-center justify-between gap-4 p-1"
      >
        <div className="flex items-center gap-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Рол қидириш..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {selectedRows.length > 0 && (
            <Button
              onClick={() => setDeleteDialog({ open: true, type: 'multiple' })}
              variant="destructive"
              size="sm"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              O'chirish ({selectedRows.length})
            </Button>
          )}
          <Button onClick={handleAddNew} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Rol qo'shish
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto" style={{ height: tableHeight }}>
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
            setSelectedRows(select ? displayData.map((r) => r.id) : []);
          }}
          selectAll={
            selectedRows.length === displayData.length && displayData.length > 0
          }
          modifiedRows={modifiedRows}
        />
      </div>

      {/* Delete Dialogs */}
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === 'single'}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={() => deleteDialog.id && handleDelete(deleteDialog.id)}
        title="Rolni o'chirish"
        description="Haqiqatan ham bu rolni o'chirmoqchimisiz?"
      />
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === 'multiple'}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={handleDeleteMultiple}
        title="Rollarni o'chirish"
        description={`Haqiqatan ham ${selectedRows.length} ta rolni o'chirmoqchimisiz?`}
      />
    </div>
  );
};

export default Privacy;
