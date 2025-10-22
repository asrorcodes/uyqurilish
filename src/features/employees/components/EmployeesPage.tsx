import { Plus, Save, Trash2, Star } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useAppToast } from "@/components/common/Toast";
import { useEmployees } from "../hooks/useEmployees";
import type { RowData } from "../types";
import type { DataTableConfig } from "@/components/common/DataTable/types";

const EmployeesPage = () => {
  const {
    employees: data,
    modifiedRows,
    selectedRows,
    selectAll,
    favoriteCount,
    addNewRow,
    updateCell,
    toggleFavorite,
    selectRow,
    selectAllRows,
    deleteRow,
    deleteSelectedRows,
    saveRow,
  } = useEmployees();

  const toast = useAppToast();
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: 'single' | 'multiple';
    id?: number;
  }>({ open: false, type: 'single' });

  // DataTable konfiguratsiyasi
  const tableConfig: DataTableConfig<RowData> = {
    columns: [
      { id: 'name', label: 'Name', accessor: 'name', width: 20, editable: true },
      { id: 'company', label: 'Company', accessor: 'company', width: 20, editable: true },
      { id: 'role', label: 'Role', accessor: 'role', width: 20, editable: true },
      { id: 'country', label: 'Country', accessor: 'country', width: 20, editable: true },
    ],
    actions: [
      {
        label: 'Saqlash',
        icon: <Save size={16} />,
        variant: 'default',
        onClick: async (row) => {
          const success = await saveRow(row.id);
          if (success) {
            toast.success('Saqlandi', `Xodim ${row.id} muvaffaqiyatli saqlandi`);
          } else {
            toast.error('Xatolik', 'Saqlashda xatolik yuz berdi');
          }
        },
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "O'chirish",
        icon: <Trash2 size={16} />,
        variant: 'default',
        onClick: (row) => {
          setDeleteDialog({ open: true, type: 'single', id: row.id });
        },
      },
    ],
    enableSelection: true,
    enableFavorite: true,
    enablePagination: true,
    itemsPerPage: 16,
  };

  const handleAddNewRow = () => {
    addNewRow();
    toast.success("Xodim qo'shildi", "Yangi xodim muvaffaqiyatli qo'shildi");
  };

  const handleDeleteSelectedClick = () => {
    setDeleteDialog({ open: true, type: 'multiple' });
  };

  const confirmDelete = async () => {
    if (deleteDialog.type === 'single' && deleteDialog.id) {
      const success = await deleteRow(deleteDialog.id);
      if (success) {
        toast.success("O'chirildi", `Xodim ${deleteDialog.id} o'chirildi`);
      }
    } else if (deleteDialog.type === 'multiple') {
      const count = selectedRows.length;
      const success = await deleteSelectedRows();
      if (success) {
        toast.success("O'chirildi", `${count} ta xodim o'chirildi`);
      }
    }
    setDeleteDialog({ open: false, type: 'single' });
  };

  return (
    <div className="w-full">
      {/* Navbar */}
      <div className="bg-white border-b shadow-sm py-2 px-1">
        <div className="flex justify-between items-center">
          <span className="w-[40%]">
            <Input type="search" placeholder="Search..." />
          </span>
          <div className="flex gap-3">
            {selectedRows.length > 0 && (
              <Button variant="destructive" onClick={handleDeleteSelectedClick} className="flex items-center gap-2">
                <Trash2 size={16} />
                Tanlanganlar ({selectedRows.length})
              </Button>
            )}
            <Button onClick={handleAddNewRow} className="flex items-center gap-2">
              <Plus size={16} />
              Yangi Xodim
            </Button>
            {modifiedRows.length > 0 && (
              <div className="flex items-center gap-2 px-3 py-2 bg-yellow-100 text-yellow-800 rounded text-sm font-medium">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
                </svg>
                {modifiedRows.length} ta o'zgartirilgan
              </div>
            )}
            {favoriteCount > 0 && (
              <div className="flex items-center gap-2 px-3 py-2 bg-amber-100 text-amber-800 rounded text-sm font-medium">
                <Star size={16} className="fill-amber-500 text-amber-500" />
                {favoriteCount} ta sevimli
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reusable DataTable */}
      <DataTable
        data={data}
        config={tableConfig}
        selectedRows={selectedRows}
        onSelectRow={selectRow}
        onSelectAll={selectAllRows}
        selectAll={selectAll}
        onToggleFavorite={toggleFavorite}
        onCellEdit={updateCell}
        modifiedRows={modifiedRows}
        storageKey="employees-table-widths"
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ishonchingiz komilmi?"
        description={
          deleteDialog.type === 'single'
            ? `Xodim ${deleteDialog.id} o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
            : `${selectedRows.length} ta xodim o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
        }
        confirmText="O'chirish"
        cancelText="Bekor qilish"
        variant="destructive"
      />
    </div>
  );
};

export default EmployeesPage;