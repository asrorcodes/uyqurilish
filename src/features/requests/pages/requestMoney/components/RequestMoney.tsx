import { Plus, Trash2, Save, X, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { useRequestMoney } from "../hooks/useRequestMoney";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import type { MoneyRequestItem } from "../types";

const formatCurrency = (value: number, moneyType: string = "UZS") =>
  new Intl.NumberFormat("uz-UZ").format(value) + ` ${moneyType}`;

const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
};

const STATUS_OPTIONS = [
  { label: "Kutilmoqda", value: "PENDING" },
  { label: "Tasdiqlandi", value: "APPROVED" },
  { label: "Rad etildi", value: "REJECTED" },
];

const STATUS_CONFIG: Record<string, { color: string; bg: string }> = {
  PENDING: {
    color: "text-amber-700",
    bg: "bg-amber-50",
  },
  APPROVED: {
    color: "text-green-700",
    bg: "bg-green-50",
  },
  REJECTED: {
    color: "text-red-700",
    bg: "bg-red-50",
  },
};

const RequestMoney = () => {
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [searchText, setSearchText] = useState("");

  const {
    moneyRequests,
    loading,
    error,
    metadata,
    modifiedRows,
    editingData,
    moneyTypes,
    deleteDialog,
    setDeleteDialog,
    handleAddNew,
    handleCellEdit,
    handleSaveRow,
    handleCancelEdit,
    handleDeleteClick,
    confirmDelete,
    handleRowEdit,
    refetch,
  } = useRequestMoney(page, size, searchText);

  const moneyTypeOptions = moneyTypes.map((m) => ({
    label: m.code,
    value: String(m.id),
  }));

  // Get display data with edited values
  const displayData = moneyRequests.map((request) => {
    const edited = editingData[request.id];
    return edited ? { ...request, ...edited } : request;
  });

  const newRows = Object.entries(editingData)
    .filter(([id]) => Number(id) < 0)
    .map(([id, data]) => ({ id: Number(id), ...data } as MoneyRequestItem));

  const allDisplayData = [...newRows, ...displayData];

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<MoneyRequestItem> = {
    columns: [
      {
        id: "date",
        label: "Сана",
        accessor: "date",
        width: 10,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.date || value || "";

          if (isEditing) {
            return (
              <Input
                type="date"
                value={editValue}
                onChange={(e) => handleCellEdit(row.id, "date", e.target.value)}
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          return (
            <span
              className="cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block"
              onClick={(e) => {
                e.stopPropagation();
                handleRowEdit(row);
              }}
            >
              {formatDate(value)}
            </span>
          );
        },
      },
      {
        id: "status",
        label: "Статус",
        accessor: "status",
        width: 12,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.status || value || "PENDING";

          if (isEditing) {
            return (
              <select
                value={editValue}
                onChange={(e) =>
                  handleCellEdit(row.id, "status", e.target.value)
                }
                className="w-full border rounded px-2 py-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            );
          }

          const statusValue = value || "PENDING";
          const config = STATUS_CONFIG[statusValue] || STATUS_CONFIG["PENDING"] || { color: "text-gray-700", bg: "bg-gray-50" };
          const label =
            STATUS_OPTIONS.find((opt) => opt.value === statusValue)?.label || statusValue;

          return (
            <span
              className={`px-2 py-1 rounded text-xs font-medium cursor-pointer hover:opacity-80 ${config.color} ${config.bg}`}
              onClick={(e) => {
                e.stopPropagation();
                handleRowEdit(row);
              }}
            >
              {label}
            </span>
          );
        },
      },
      {
        id: "userName",
        label: "Фойдаланувчи",
        accessor: "userName",
        width: 12,
        render: (value) => (
          <span className="text-gray-900 font-medium">{value || "-"}</span>
        ),
      },
      {
        id: "finance",
        label: "Сўралди",
        accessor: "finance",
        width: 12,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const finance = editingData[row.id]?.finance || value;

          if (isEditing) {
            return (
              <div className="flex gap-1">
                <Input
                  type="number"
                  value={finance?.total || 0}
                  onChange={(e) =>
                    handleCellEdit(row.id, "finance", {
                      ...finance,
                      total: Number(e.target.value),
                    })
                  }
                  placeholder="Сумма"
                  className="w-20 h-8 text-xs"
                  onClick={(e) => e.stopPropagation()}
                />
                <EditableCombobox
                  value={
                    moneyTypes
                      .find((m) => m.id === finance?.moneyTypeId)
                      ?.id.toString() || "1"
                  }
                  options={moneyTypeOptions}
                  onChange={(newValue) => {
                    const money = moneyTypes.find(
                      (m) => m.id === Number(newValue)
                    );
                    if (money) {
                      handleCellEdit(row.id, "finance", {
                        ...finance,
                        moneyType: money.code,
                        moneyTypeId: money.id,
                      });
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
                handleRowEdit(row);
              }}
            >
              {formatCurrency(finance?.total || 0, finance?.moneyType)}
            </span>
          );
        },
      },
      {
        id: "made",
        label: "Берилди",
        accessor: "finance",
        width: 12,
        render: (_value, row) => (
          <span className="text-blue-600 font-medium">
            {formatCurrency(row.finance?.made || 0, row.finance?.moneyType)}
          </span>
        ),
      },
      {
        id: "rest",
        label: "Қолди",
        accessor: "finance",
        width: 12,
        render: (_value, row) => (
          <span className="text-green-600 font-medium">
            {formatCurrency(row.finance?.rest || 0, row.finance?.moneyType)}
          </span>
        ),
      },
      {
        id: "comment",
        label: "Изоҳ",
        accessor: "comment",
        width: 15,
        editable: true,
        maxLength: 500,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.comment || value || "";

          if (isEditing) {
            return (
              <Input
                type="text"
                value={editValue}
                onChange={(e) =>
                  handleCellEdit(row.id, "comment", e.target.value)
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
                handleRowEdit(row);
              }}
              title={value || ""}
            >
              {value || "-"}
            </span>
          );
        },
      },
    ],
    actions: [
      {
        label: "Saqlash",
        icon: <Save size={16} className="text-green-600" />,
        variant: "default",
        onClick: (row) => handleSaveRow(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Bekor qilish",
        icon: <X size={16} className="text-red-600" />,
        variant: "outline",
        onClick: (row) => handleCancelEdit(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "O'chirish",
        icon: <Trash2 size={16} className="text-red-600" />,
        variant: "destructive",
        onClick: (row) => handleDeleteClick(row),
        show: (row) => !modifiedRows.includes(row.id),
      },
    ],
    enableSelection: false,
    enablePagination: true,
    itemsPerPage: size,
    onRowClick: handleRowEdit,
  };

  // ======================================
  // RENDER
  // ======================================

  if (loading && moneyRequests.length === 0) {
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
    <div className="w-full">
      {/* Navbar */}
      <div className="bg-white border-b shadow-sm py-3 px-4">
        <div className="flex justify-between items-center gap-3">
          {/* Left side - Search */}
          <div className="flex gap-2 items-center">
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
          </div>

          {/* Right side - Add Button */}
          <div className="flex items-center gap-3">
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
      {modifiedRows.length > 0 && (
        <div className="bg-white border-b shadow-sm py-3 px-4">
          <div className="flex items-center gap-2 px-3 py-2 bg-yellow-100 text-yellow-800 rounded text-sm font-medium">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
            {modifiedRows.length} ta o'zgartirilgan
          </div>
        </div>
      )}

      {/* Table */}
      <DataTable
        data={allDisplayData}
        config={tableConfig}
        onCellEdit={handleCellEdit}
        modifiedRows={modifiedRows}
      />

      {/* Pagination */}
      {metadata.total > size && (
        <div className="bg-white border-t px-4 py-3 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            {page * size + 1}-{Math.min((page + 1) * size, metadata.total)} /{" "}
            {metadata.total}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
            >
              Oldingi
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={(page + 1) * size >= metadata.total}
            >
              Keyingi
            </Button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ishonchingiz komilmi?"
        description="Pul sо'rovi o'chiriladi. Bu amalni qaytarib bo'lmaydi."
        confirmText="O'chirish"
        cancelText="Bekor qilish"
        variant="destructive"
      />
    </div>
  );
};

export default RequestMoney;
