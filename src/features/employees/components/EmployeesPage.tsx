import { Plus, Trash2, Save, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useAppToast } from "@/components/common/Toast";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { useEmployees, useMoneyTypes } from "../hooks/useEmployees";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useRoles } from "@/hooks/common/useRoles";
import type { EmployeeItem, RoleItem } from "../types/index";
import type { DataTableConfig } from "@/components/common/DataTable/types";

const EmployeesPage = () => {
  const toast = useAppToast();

  // States
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<Record<number, Partial<EmployeeItem>>>({});

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: "single" | "multiple";
    id?: number;
  }>({ open: false, type: "single" });

  // Hooks
  const {
    employees,
    loading,
    error,
    metadata,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    refetch,
  } = useEmployees({
    page,
    size,
  });

  const { buildings } = useBuildings();
  const { moneyTypes } = useMoneyTypes();
  const { roles } = useRoles();

  // ======================================
  // OPTIONS for EditableCombobox
  // ======================================

  const moneyTypeOptions = moneyTypes.map((m) => ({
    label: m.code,
    value: String(m.id),
  }));

  const roleOptions = roles.map((r) => ({
    label: r.name,
    value: String(r.id),
  }));

  // ======================================
  // HANDLERS
  // ======================================

  const handleAddNew = () => {
    const newId = Math.min(...employees.map((e) => e.id), 0) - 1;
    const newEmployee: EmployeeItem = {
      id: newId,
      fullName: "",
      phoneNumber: "",
      password: "",
      buildings: [],
      buildingIds: [],
      jobTitle: "",
      salary: 0,
      moneyType: "UZS",
      moneyTypeId: 1,
      roles: [],
      createdAt: new Date().toISOString(),
      comment: null,
      files: [],
      status: "ACTIVE",
    };

    setEditingData((prev) => ({ ...prev, [newId]: newEmployee }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success(
      "Yangi qator qo'shildi",
      "Ma'lumotlarni to'ldiring va saqlang"
    );
  };

  const handleCellEdit = (
    id: number | string,
    field: keyof EmployeeItem,
    value: any
  ) => {
    const numId = typeof id === "string" ? parseInt(id) : id;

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
  };

  // Special handler for buildingIds (multi-select)
  const handleBuildingToggle = (id: number, buildingId: number) => {
    const currentData =
      editingData[id] || employees.find((e) => e.id === id) || {};
    const currentBuildingIds = currentData.buildingIds || [];

    const newBuildingIds = currentBuildingIds.includes(buildingId)
      ? currentBuildingIds.filter((bid: number) => bid !== buildingId)
      : [...currentBuildingIds, buildingId];

    handleCellEdit(id, "buildingIds", newBuildingIds);
  };

  // Special handler for roles using EditableCombobox
  const handleRoleChange = (id: number, roleId: string) => {
    const currentData =
      editingData[id] || employees.find((e) => e.id === id) || {};
    const currentRoles = currentData.roles || [];

    // Check if role already exists
    const roleExists = currentRoles.find((r: RoleItem) => r.id === roleId);

    if (roleExists) {
      // Remove role
      const newRoles = currentRoles.filter((r: RoleItem) => r.id !== roleId);
      handleCellEdit(id, "roles", newRoles);
      toast.info(
        "Rol o'chirildi",
        roles.find((r) => r.id === roleId)?.name || roleId
      );
    } else {
      // Add role
      const roleToAdd = roles.find((r) => r.id === roleId);
      if (roleToAdd) {
        const newRoles = [
          ...currentRoles,
          { id: roleToAdd.id, name: roleToAdd.name },
        ];
        handleCellEdit(id, "roles", newRoles);
        toast.success("Rol qo'shildi", roleToAdd.name);
      }
    }
  };

  const handleSaveRow = async (id: number) => {
    const editedData = editingData[id];
    const originalEmployee = employees.find((e) => e.id === id);

    if (!editedData) {
      toast.error("Xatolik", "O'zgarishlar topilmadi");
      return;
    }

    const mergedData = { ...originalEmployee, ...editedData };

    // Validation
    if (!mergedData.fullName?.trim()) {
      toast.error("Xatolik", "F.I.O majburiy");
      return;
    }

    if (!mergedData.phoneNumber?.trim()) {
      toast.error("Xatolik", "Telefon raqam majburiy");
      return;
    }

    if (!/^\+998\d{9}$/.test(mergedData.phoneNumber)) {
      toast.error("Xatolik", "Telefon raqam formati: +998XXXXXXXXX");
      return;
    }

    if (!mergedData.jobTitle?.trim()) {
      toast.error("Xatolik", "Lavozim majburiy");
      return;
    }

    if (!mergedData.salary || mergedData.salary <= 0) {
      toast.error("Xatolik", "Maosh musbat son bo'lishi kerak");
      return;
    }

    if (!mergedData.buildingIds || mergedData.buildingIds.length === 0) {
      toast.error("Xatolik", "Kamida bitta bino tanlang");
      return;
    }

    if (!mergedData.roles || mergedData.roles.length === 0) {
      toast.error("Xatolik", "Kamida bitta rol tanlang");
      return;
    }

    // Create or Update
    if (id < 0) {
      // New employee
      if (!mergedData.password?.trim()) {
        toast.error("Xatolik", "Yangi xodim uchun parol majburiy");
        return;
      }

      const createData = {
        fullName: mergedData.fullName,
        phoneNumber: mergedData.phoneNumber,
        password: mergedData.password,
        buildingIds: mergedData.buildingIds,
        salary: mergedData.salary,
        moneyTypeId: mergedData.moneyTypeId,
        jobTitle: mergedData.jobTitle,
        roles: mergedData.roles,
        comment: mergedData.comment || null,
      };

      const result = await createEmployee(createData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Xodim qo'shildi");
        setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
        setEditingData((prev) => {
          const newData = { ...prev };
          delete newData[id];
          return newData;
        });
      } else {
        toast.error("Xatolik", result.error || "Qo'shishda xatolik");
      }
    } else {
      // Update existing employee
      const updateData = {
        fullName: mergedData.fullName,
        phoneNumber: mergedData.phoneNumber,
        buildingIds: mergedData.buildingIds,
        salary: mergedData.salary,
        moneyTypeId: mergedData.moneyTypeId,
        jobTitle: mergedData.jobTitle,
        roles: mergedData.roles,
        comment: mergedData.comment || null,
        ...(editedData.password &&
          editedData.password.trim() && { password: editedData.password }),
      };

      const result = await updateEmployee(id, updateData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Xodim yangilandi");
        setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
        setEditingData((prev) => {
          const newData = { ...prev };
          delete newData[id];
          return newData;
        });
      } else {
        toast.error("Xatolik", result.error || "Yangilashda xatolik");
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

  const handleDeleteClick = (id: number) => {
    if (id < 0) {
      handleCancelEdit(id);
      toast.success("O'chirildi", "Yangi qator bekor qilindi");
      return;
    }
    setDeleteDialog({ open: true, type: "single", id });
  };

  const handleDeleteSelectedClick = () => {
    if (selectedRows.length === 0) {
      toast.error("Xatolik", "Hech narsa tanlanmagan");
      return;
    }
    setDeleteDialog({ open: true, type: "multiple" });
  };

  const confirmDelete = async () => {
    if (deleteDialog.type === "single" && deleteDialog.id) {
      const result = await deleteEmployee(deleteDialog.id);
      if (result.success) {
        toast.success("Muvaffaqiyatli", `Xodim o'chirildi`);
        setSelectedRows([]);
      } else {
        toast.error("Xatolik", result.error || "O'chirishda xatolik");
      }
    } else if (deleteDialog.type === "multiple") {
      let successCount = 0;
      for (const id of selectedRows) {
        if (id > 0) {
          const result = await deleteEmployee(id);
          if (result.success) successCount++;
        }
      }

      if (successCount > 0) {
        toast.success("Muvaffaqiyatli", `${successCount} ta xodim o'chirildi`);
        setSelectedRows([]);
        setSelectAll(false);
      }
    }
    setDeleteDialog({ open: false, type: "single" });
  };

  const handleSelectRow = (id: number | string) => {
    const numId = typeof id === "string" ? parseInt(id) : id;

    setSelectedRows((prev) =>
      prev.includes(numId)
        ? prev.filter((rowId) => rowId !== numId)
        : [...prev, numId]
    );
  };

  const handleSelectAll = (select: boolean) => {
    setSelectAll(select);
    setSelectedRows(select ? employees.map((e) => e.id) : []);
  };

  // Get display data
  const displayData = employees.map((emp) => {
    const edited = editingData[emp.id];
    return edited ? { ...emp, ...edited } : emp;
  });

  const newRows = Object.entries(editingData)
    .filter(([id]) => Number(id) < 0)
    .map(([id, data]) => ({ id: Number(id), ...data } as EmployeeItem));

  const allDisplayData = [...newRows, ...displayData];

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<EmployeeItem> = {
    columns: [
      {
        id: "fullName",
        label: "F.I.O",
        accessor: "fullName",
        width: 15,
        editable: true,
        maxLength: 100,
      },
      {
        id: "phoneNumber",
        label: "Telefon",
        accessor: "phoneNumber",
        width: 12,
        editable: true,
        maxLength: 13,
      },
      {
        id: "password",
        label: "Parol",
        accessor: "password",
        width: 10,
        editable: true,
        render: (_, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const isNew = row.id < 0;

          if (isEditing || isNew) {
            return (
              <Input
                type="password"
                value={editingData[row.id]?.password || ""}
                onChange={(e) => handleCellEdit(row.id, "password", e.target.value)}
                placeholder={isNew ? "Parol kiriting" : "Yangi parol (ixtiyoriy)"}
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          return <span className="text-gray-400">••••••••</span>;
        },
      },
      {
        id: "jobTitle",
        label: "Lavozim",
        accessor: "jobTitle",
        width: 10,
        editable: true,
        maxLength: 50,
      },
      {
        id: "salary",
        label: "Maosh",
        accessor: "salary",
        width: 10,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <Input
                type="number"
                value={editingData[row.id]?.salary ?? value ?? 0}
                onChange={(e) => handleCellEdit(row.id, "salary", Number(e.target.value))}
                placeholder="Maosh"
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          return (
            <span className="font-medium">
              {value ? value.toLocaleString() : "0"}
            </span>
          );
        },
      },
      {
        id: "moneyTypeId",
        label: "Valyuta",
        accessor: "moneyTypeId",
        width: 8,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <EditableCombobox
                value={String(value || 1)}
                options={moneyTypeOptions}
                onChange={(newValue) => {
                  handleCellEdit(row.id, "moneyTypeId", Number(newValue));
                  const money = moneyTypes.find((m) => m.id === Number(newValue));
                  if (money) {
                    handleCellEdit(row.id, "moneyType", money.code);
                  }
                }}
                placeholder="Valyuta"
                allowCustomValue={false}
              />
            );
          }

          return <span>{row.moneyType || "UZS"}</span>;
        },
      },
      {
        id: "buildingIds",
        label: "Binolar",
        accessor: "buildingIds",
        width: 12,
        editable: true,
        render: (value: number[], row) => {
          const isEditing = modifiedRows.includes(row.id);
          const currentBuildingIds = value || [];

          if (isEditing) {
            return (
              <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
                {buildings.map((building) => {
                  const isSelected = currentBuildingIds.includes(building.id);
                  return (
                    <label
                      key={building.id}
                      className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded text-xs"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleBuildingToggle(row.id, building.id)}
                        className="rounded"
                      />
                      <span>{building.name}</span>
                    </label>
                  );
                })}
              </div>
            );
          }

          let buildingNames: string[] = [];

          if (row.buildings && row.buildings.length > 0) {
            buildingNames = row.buildings;
          } else if (currentBuildingIds.length > 0) {
            buildingNames = currentBuildingIds.map(
              (id) => buildings.find((b) => b.id === id)?.name || `Bino #${id}`
            );
          }

          return (
            <div className="flex flex-wrap gap-1">
              {buildingNames.slice(0, 2).map((name, idx) => (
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
        },
      },
      {
        id: "roles",
        label: "Rollar",
        accessor: "roles",
        width: 12,
        editable: true,
        render: (value: RoleItem[], row) => {
          const isEditing = modifiedRows.includes(row.id);
          const currentRoles = value || [];

          if (isEditing) {
            return (
              <div className="flex flex-col gap-1">
                <EditableCombobox
                  value=""
                  options={roleOptions}
                  onChange={(roleId) => handleRoleChange(row.id, roleId)}
                  placeholder="Rol tanlang..."
                  searchPlaceholder="Rol qidirish..."
                  allowCustomValue={false}
                />
                {currentRoles.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {currentRoles.map((role) => (
                      <span
                        key={role.id}
                        className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs flex items-center gap-1"
                      >
                        {role.name}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRoleChange(row.id, role.id);
                          }}
                          className="hover:text-purple-900"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <div className="flex flex-wrap gap-1">
              {currentRoles.slice(0, 2).map((role, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs"
                >
                  {role.name}
                </span>
              ))}
              {currentRoles.length > 2 && (
                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                  +{currentRoles.length - 2}
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "status",
        label: "Status",
        accessor: "status",
        width: 10,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <select
                value={value || "ACTIVE"}
                onChange={(e) => handleCellEdit(row.id, "status", e.target.value)}
                className="w-full border rounded px-2 py-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            );
          }

          const statusColors = {
            ACTIVE: "bg-green-100 text-green-700",
            INACTIVE: "bg-gray-100 text-gray-700",
            SUSPENDED: "bg-red-100 text-red-700",
          };
          return (
            <span
              className={`px-2 py-1 rounded text-xs font-medium ${
                statusColors[value as keyof typeof statusColors]
              }`}
            >
              {value}
            </span>
          );
        },
      },
      {
        id: "comment",
        label: "Izoh",
        accessor: "comment",
        width: 10,
        editable: true,
        maxLength: 500,
      },
    ],
    actions: [
      {
        label: "Saqlash",
        icon: <Save size={16} />,
        variant: "default",
        onClick: (row) => handleSaveRow(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Bekor qilish",
        icon: <X size={16} />,
        variant: "outline",
        onClick: (row) => handleCancelEdit(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "O'chirish",
        icon: <Trash2 size={16} />,
        variant: "destructive",
        onClick: (row) => handleDeleteClick(row.id),
        show: (row) => !modifiedRows.includes(row.id),
      },
    ],
    enableSelection: true,
    enablePagination: true,
    itemsPerPage: size,
  };

  // ======================================
  // RENDER
  // ======================================

  if (loading && employees.length === 0) {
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

            <Button onClick={handleAddNew} className="flex items-center gap-2">
              <Plus size={16} />
              Yangi Xodim
            </Button>
          </div>

          {modifiedRows.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 bg-yellow-100 text-yellow-800 rounded text-sm font-medium">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
              </svg>
              {modifiedRows.length} ta o'zgartirilgan
            </div>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      <div className="bg-gray-50 border-b px-4 py-2 flex items-center gap-4 text-sm">
        <span className="text-gray-600">
          Jami: <span className="font-semibold text-gray-900">{metadata.total}</span>
        </span>
        {selectedRows.length > 0 && (
          <span className="text-blue-600">
            Tanlangan: <span className="font-semibold">{selectedRows.length}</span>
          </span>
        )}
      </div>

      {/* Table */}
      <DataTable
        data={allDisplayData}
        config={tableConfig}
        selectedRows={selectedRows}
        onSelectRow={handleSelectRow}
        onSelectAll={handleSelectAll}
        selectAll={selectAll}
        onCellEdit={handleCellEdit}
        modifiedRows={modifiedRows}
        storageKey="employees-table-widths"
      />

      {/* Pagination */}
      {metadata.total > size && (
        <div className="bg-white border-t px-4 py-3 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            {page * size + 1}-{Math.min((page + 1) * size, metadata.total)} / {metadata.total}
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
        description={
          deleteDialog.type === "single"
            ? `Xodim o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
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