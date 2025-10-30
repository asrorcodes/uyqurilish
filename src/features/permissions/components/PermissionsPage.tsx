import { Plus, X, Check, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/DataTable";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePermissions } from "../hooks/usePermissions";
import type { PermissionItem, RequisitionType, SourceType, RoleType } from "../types/index";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";

// Type mapping: UI -> API
const mapUITypeToAPI = (
  type: "ISH" | "MATERIAL" | "MATERIAL_WAREHOUSE" | "PUL"
): RequisitionType => {
  switch (type) {
    case "ISH":
      return "WORK";
    case "MATERIAL":
      return "REQUEST_MATERIAL";
    case "MATERIAL_WAREHOUSE":
      return "REQUEST_MATERIAL_WAREHOUSE";
    case "PUL":
      return "REQUEST_MONEY";
    default:
      return "WORK";
  }
};

// Type mapping: API -> UI
const mapAPITypeToUI = (
  type: RequisitionType
): "ISH" | "MATERIAL" | "MATERIAL_WAREHOUSE" | "PUL" => {
  switch (type) {
    case "WORK":
      return "ISH";
    case "REQUEST_MATERIAL":
      return "MATERIAL";
    case "REQUEST_MATERIAL_WAREHOUSE":
      return "MATERIAL_WAREHOUSE";
    case "REQUEST_MONEY":
      return "PUL";
    default:
      return "ISH";
  }
};

// PermissionItem with UI types (for display)
interface UIPermissionItem {
  id: number;
  type: "ISH" | "MATERIAL" | "MATERIAL_WAREHOUSE" | "PUL";
  fromRole: RoleType;
  toRole: RoleType;
  sourceType: SourceType;
  moneyRequest: RoleType | null;
  materialRequestFrom: RoleType | null;
  materialRequestTo: RoleType | null;
  materialReturnFrom: RoleType | null;
  materialReturnTo: RoleType | null;
}

// Available roles
const roles: RoleType[] = [
  "ADMIN",
  "EMPLOYEE",
  "PTO",
  "HR",
  "DRIVER",
  "ACCOUNTANT",
  "STAFF",
  "MECHANIC",
  "SUPPLIER",
  "FOREMAN",
  "DIRECTOR",
  "SUPER_ADMIN",
  "CHIEF",
  "WAREHOUSEMAN",
];

// Role labels for display
const roleLabels: Record<RoleType, string> = {
  ADMIN: "Administrator",
  EMPLOYEE: "Xodim",
  PTO: "PTO",
  HR: "HR",
  DRIVER: "Haydovchi",
  ACCOUNTANT: "Buxgalter",
  STAFF: "Xodimlar",
  MECHANIC: "Mexanik",
  SUPPLIER: "Yetkazib beruvchi",
  FOREMAN: "Ustoz",
  DIRECTOR: "Direktor",
  SUPER_ADMIN: "Super Administrator",
  CHIEF: "Boshliq",
  WAREHOUSEMAN: "Omborchi",
};

// Source type labels
const sourceTypeLabels: Record<"WAREHOUSE" | "BUILDING", string> = {
  WAREHOUSE: "Ombor",
  BUILDING: "Bino",
};

const PermissionsPage = () => {
  const { toast } = useToast();
  const { permissions, loading, error, createPermission, updatePermission, deletePermission } = usePermissions();
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Inline editing states
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newPermissionType, setNewPermissionType] = useState<"ISH" | "MATERIAL" | "MATERIAL_WAREHOUSE" | "PUL" | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<Partial<UIPermissionItem> | null>(null);

  // New permission data
  const [newPermission, setNewPermission] = useState<Partial<UIPermissionItem>>({
    fromRole: undefined,
    toRole: undefined,
    sourceType: null,
    moneyRequest: null,
    materialRequestFrom: null,
    materialRequestTo: null,
    materialReturnFrom: null,
    materialReturnTo: null,
  });

  // Convert API PermissionItem to UI PermissionItem
  const convertToUIItem = (item: PermissionItem): UIPermissionItem => {
    return {
      id: item.id,
      type: mapAPITypeToUI(item.requisitionType),
      fromRole: item.roleFrom,
      toRole: item.roleTo,
      sourceType: item.sourceType,
      moneyRequest: item.requestMoney,
      materialRequestFrom: item.requestMaterialFrom,
      materialRequestTo: item.requestMaterialTo,
      materialReturnFrom: item.returnMaterialFrom,
      materialReturnTo: item.returnMaterialTo,
    };
  };

  // Convert UI PermissionItem to API format
  const convertToAPIItem = (item: Partial<UIPermissionItem> & { type: "ISH" | "MATERIAL" | "MATERIAL_WAREHOUSE" | "PUL" }) => {
    return {
      requisitionType: mapUITypeToAPI(item.type),
      roleFrom: item.fromRole || roles[0],
      roleTo: item.toRole || roles[0],
      sourceType: item.sourceType || null,
      requestMoney: item.moneyRequest || null,
      requestMaterialFrom: item.materialRequestFrom || null,
      requestMaterialTo: item.materialRequestTo || null,
      returnMaterialFrom: item.materialReturnFrom || null,
      returnMaterialTo: item.materialReturnTo || null,
    };
  };

  const uiPermissions: UIPermissionItem[] = permissions.map(convertToUIItem);

  const handleAddNew = () => {
    setNewPermissionType("ISH");
    setIsAddingNew(true);
    setNewPermission({
      type: "ISH",
      fromRole: undefined,
      toRole: undefined,
      sourceType: null,
      moneyRequest: null,
      materialRequestFrom: null,
      materialRequestTo: null,
      materialReturnFrom: null,
      materialReturnTo: null,
    });
  };

  const handleStartEdit = (row: UIPermissionItem) => {
    setEditingId(row.id);
    setEditingData({ ...row });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingData(null);
  };

  const handleCancelNew = () => {
    setIsAddingNew(false);
    setNewPermissionType(null);
    setNewPermission({
      fromRole: undefined,
      toRole: undefined,
      sourceType: null,
      moneyRequest: null,
      materialRequestFrom: null,
      materialRequestTo: null,
      materialReturnFrom: null,
      materialReturnTo: null,
    });
  };

  const handleSaveNew = async () => {
    if (!newPermission.fromRole || !newPermission.toRole || !newPermissionType) {
      toast({
        title: "Xatolik",
        description: "Kimdan roli va Kimga roli majburiy!",
        variant: "destructive",
      });
      return;
    }

    const apiData = convertToAPIItem({ ...newPermission, type: newPermissionType });
    const result = await createPermission(apiData);

    if (result.success) {
      toast({
        title: "Muvaffaqiyatli",
        description: "Ruxsat muvaffaqiyatli qo'shildi",
      });
      handleCancelNew();
    } else {
      toast({
        title: "Xatolik",
        description: result.error || "Qo'shishda xatolik yuz berdi",
        variant: "destructive",
      });
    }
  };

  const handleSaveEdit = async () => {
    if (!editingData?.fromRole || !editingData?.toRole || !editingId || !editingData.type) {
      toast({
        title: "Xatolik",
        description: "Kimdan roli va Kimga roli majburiy!",
        variant: "destructive",
      });
      return;
    }

    const apiData = convertToAPIItem(editingData as UIPermissionItem);
    const result = await updatePermission(editingId, apiData);

    if (result.success) {
      toast({
        title: "Muvaffaqiyatli",
        description: "Ruxsat muvaffaqiyatli yangilandi",
      });
      handleCancelEdit();
    } else {
      toast({
        title: "Xatolik",
        description: result.error || "Yangilashda xatolik yuz berdi",
        variant: "destructive",
      });
    }
  };

  const handleDeleteClick = (id: number) => {
    setDeletingId(id);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingId) return;

    const result = await deletePermission(deletingId);

    if (result.success) {
      toast({
        title: "Muvaffaqiyatli",
        description: "Ruxsat muvaffaqiyatli o'chirildi",
      });
    } else {
      toast({
        title: "Xatolik",
        description: result.error || "O'chirishda xatolik yuz berdi",
        variant: "destructive",
      });
    }

    setDeleteDialogOpen(false);
    setDeletingId(null);
  };

  const handleSelectRow = (id: number | string) => {
    const numId = typeof id === "string" ? parseInt(id) : id;
    if (numId === ("new" as any)) return;
    
    setSelectedRows((prev) =>
      prev.includes(numId)
        ? prev.filter((rowId) => rowId !== numId)
        : [...prev, numId]
    );
  };

  const handleSelectAll = (select: boolean) => {
    setSelectedRows(select ? uiPermissions.map((p) => p.id) : []);
  };

  // Create table data with new row if adding
  const tableData = isAddingNew
    ? ([
        {
          id: "new" as any,
          type: newPermissionType!,
          fromRole: newPermission.fromRole || roles[0],
          toRole: newPermission.toRole || roles[0],
          sourceType: newPermission.sourceType || null,
          moneyRequest: newPermission.moneyRequest || null,
          materialRequestFrom: newPermission.materialRequestFrom || null,
          materialRequestTo: newPermission.materialRequestTo || null,
          materialReturnFrom: newPermission.materialReturnFrom || null,
          materialReturnTo: newPermission.materialReturnTo || null,
        } as unknown as UIPermissionItem,
        ...uiPermissions,
      ] as UIPermissionItem[])
    : uiPermissions;

  const tableConfig: DataTableConfig<UIPermissionItem> = {
    columns: [
      {
        id: "type",
        label: "TURЪ",
        accessor: "type",
        width: 8,
        render: (value, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === row.id;
          
          if (isNew || isEditing) {
            const currentType = isNew ? newPermissionType : editingData?.type;
            return (
              <Select
                value={currentType || ""}
                onValueChange={(val) => {
                  if (isNew) {
                    setNewPermissionType(val as "ISH" | "MATERIAL" | "MATERIAL_WAREHOUSE" | "PUL");
                    setNewPermission({ ...newPermission, type: val as "ISH" | "MATERIAL" | "MATERIAL_WAREHOUSE" | "PUL" });
                  } else {
                    setEditingData({ ...editingData, type: val as "ISH" | "MATERIAL" | "MATERIAL_WAREHOUSE" | "PUL" });
                  }
                }}
              >
                <SelectTrigger className="h-8" onClick={(e) => e.stopPropagation()}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ISH">Ish</SelectItem>
                  <SelectItem value="MATERIAL">Material</SelectItem>
                  <SelectItem value="MATERIAL_WAREHOUSE">Material (Ombor)</SelectItem>
                  <SelectItem value="PUL">Pul</SelectItem>
                </SelectContent>
              </Select>
            );
          }

          const typeColors = {
            ISH: "bg-blue-100 text-blue-700",
            MATERIAL: "bg-purple-100 text-purple-700",
            MATERIAL_WAREHOUSE: "bg-pink-100 text-pink-700",
            PUL: "bg-green-100 text-green-700",
          };

          const typeLabels = {
            ISH: "Ish",
            MATERIAL: "Material",
            MATERIAL_WAREHOUSE: "Material (Ombor)",
            PUL: "Pul",
          };

          return (
            <span
              className={`px-3 py-1 rounded-md text-xs font-medium ${
                typeColors[value as keyof typeof typeColors]
              }`}
            >
              {typeLabels[value as keyof typeof typeLabels]}
            </span>
          );
        },
      },
      {
        id: "fromRole",
        label: "KIMDAN ROLI",
        accessor: "fromRole",
        width: 10,
        render: (value, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === row.id;
          
          if (isNew || isEditing) {
            const currentValue = isNew ? newPermission.fromRole : editingData?.fromRole;
            return (
              <Select
                value={currentValue || ""}
                onValueChange={(val) => {
                  if (isNew) {
                    setNewPermission({ ...newPermission, fromRole: val as RoleType });
                  } else {
                    setEditingData({ ...editingData, fromRole: val as RoleType });
                  }
                }}
              >
                <SelectTrigger className="h-8" onClick={(e) => e.stopPropagation()}>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {roleLabels[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            );
          }
          return <span className="text-green-600 font-medium">{roleLabels[value as RoleType] || value}</span>;
        },
      },
      {
        id: "toRole",
        label: "KIMGA ROLI",
        accessor: "toRole",
        width: 10,
        render: (value, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === row.id;
          
          if (isNew || isEditing) {
            const currentValue = isNew ? newPermission.toRole : editingData?.toRole;
            return (
              <Select
                value={currentValue || ""}
                onValueChange={(val) => {
                  if (isNew) {
                    setNewPermission({ ...newPermission, toRole: val as RoleType });
                  } else {
                    setEditingData({ ...editingData, toRole: val as RoleType });
                  }
                }}
              >
                <SelectTrigger className="h-8" onClick={(e) => e.stopPropagation()}>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {roleLabels[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            );
          }
          return <span className="text-purple-600 font-medium">{roleLabels[value as RoleType] || value}</span>;
        },
      },
      {
        id: "sourceType",
        label: "MANBA TURЪ",
        accessor: "sourceType",
        width: 8,
        render: (value, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === row.id;
          
          // Show for all types now
          if (isNew || isEditing) {
            const currentValue = isNew ? newPermission.sourceType : editingData?.sourceType;
            return (
              <Select
                value={currentValue || ""}
                onValueChange={(val) => {
                  const sourceValue = val === "" ? null : (val as SourceType);
                  if (isNew) {
                    setNewPermission({ ...newPermission, sourceType: sourceValue });
                  } else {
                    setEditingData({ ...editingData, sourceType: sourceValue });
                  }
                }}
              >
                <SelectTrigger className="h-8" onClick={(e) => e.stopPropagation()}>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="WAREHOUSE">{sourceTypeLabels.WAREHOUSE}</SelectItem>
                  <SelectItem value="BUILDING">{sourceTypeLabels.BUILDING}</SelectItem>
                </SelectContent>
              </Select>
            );
          }
          return (
            <span className="text-orange-600 font-medium">
              {value ? sourceTypeLabels[value as "WAREHOUSE" | "BUILDING"] : "-"}
            </span>
          );
        },
      },
      {
        id: "moneyRequest",
        label: "PUL SU'RASH",
        accessor: "moneyRequest",
        width: 8,
        render: (value, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === row.id;
          
          // Show for all types now
          if (isNew || isEditing) {
            const currentValue = isNew ? newPermission.moneyRequest : editingData?.moneyRequest;
            return (
              <Select
                value={currentValue || ""}
                onValueChange={(val) => {
                  const roleValue = val === "" ? null : (val as RoleType);
                  if (isNew) {
                    setNewPermission({ ...newPermission, moneyRequest: roleValue });
                  } else {
                    setEditingData({ ...editingData, moneyRequest: roleValue });
                  }
                }}
              >
                <SelectTrigger className="h-8" onClick={(e) => e.stopPropagation()}>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {roleLabels[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            );
          }
          return (
            <span className="text-blue-600 font-medium">
              {value ? roleLabels[value as RoleType] : "-"}
            </span>
          );
        },
      },
      {
        id: "materialRequestFrom",
        label: "MATERIAL SU'RASH (KIMDAN)",
        accessor: "materialRequestFrom",
        width: 12,
        render: (value, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === row.id;
          
          // Show for all types now
          if (isNew || isEditing) {
            const currentValue = isNew ? newPermission.materialRequestFrom : editingData?.materialRequestFrom;
            return (
              <Select
                value={currentValue || ""}
                onValueChange={(val) => {
                  const roleValue = val === "" ? null : (val as RoleType);
                  if (isNew) {
                    setNewPermission({ ...newPermission, materialRequestFrom: roleValue });
                  } else {
                    setEditingData({ ...editingData, materialRequestFrom: roleValue });
                  }
                }}
              >
                <SelectTrigger className="h-8" onClick={(e) => e.stopPropagation()}>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {roleLabels[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            );
          }
          return (
            <span className="text-blue-600 font-medium">
              {value ? roleLabels[value as RoleType] : "-"}
            </span>
          );
        },
      },
      {
        id: "materialRequestTo",
        label: "MATERIAL SU'RASH (KIMGA)",
        accessor: "materialRequestTo",
        width: 12,
        render: (value, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === row.id;
          
          // Show for all types now
          if (isNew || isEditing) {
            const currentValue = isNew ? newPermission.materialRequestTo : editingData?.materialRequestTo;
            return (
              <Select
                value={currentValue || ""}
                onValueChange={(val) => {
                  const roleValue = val === "" ? null : (val as RoleType);
                  if (isNew) {
                    setNewPermission({ ...newPermission, materialRequestTo: roleValue });
                  } else {
                    setEditingData({ ...editingData, materialRequestTo: roleValue });
                  }
                }}
              >
                <SelectTrigger className="h-8" onClick={(e) => e.stopPropagation()}>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {roleLabels[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            );
          }
          return (
            <span className="text-blue-600 font-medium">
              {value ? roleLabels[value as RoleType] : "-"}
            </span>
          );
        },
      },
      {
        id: "materialReturnFrom",
        label: "MATERIAL ҚАЙТАРИШ (KIMDAN)",
        accessor: "materialReturnFrom",
        width: 12,
        render: (value, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === row.id;
          
          // Show for all types now
          if (isNew || isEditing) {
            const currentValue = isNew ? newPermission.materialReturnFrom : editingData?.materialReturnFrom;
            return (
              <Select
                value={currentValue || ""}
                onValueChange={(val) => {
                  const roleValue = val === "" ? null : (val as RoleType);
                  if (isNew) {
                    setNewPermission({ ...newPermission, materialReturnFrom: roleValue });
                  } else {
                    setEditingData({ ...editingData, materialReturnFrom: roleValue });
                  }
                }}
              >
                <SelectTrigger className="h-8" onClick={(e) => e.stopPropagation()}>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {roleLabels[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            );
          }
          return (
            <span className="text-blue-600 font-medium">
              {value ? roleLabels[value as RoleType] : "-"}
            </span>
          );
        },
      },
      {
        id: "materialReturnTo",
        label: "MATERIAL ҚАЙТАРИШ (KIMGA)",
        accessor: "materialReturnTo",
        width: 12,
        render: (value, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === row.id;
          
          // Show for all types now
          if (isNew || isEditing) {
            const currentValue = isNew ? newPermission.materialReturnTo : editingData?.materialReturnTo;
            return (
              <Select
                value={currentValue || ""}
                onValueChange={(val) => {
                  const roleValue = val === "" ? null : (val as RoleType);
                  if (isNew) {
                    setNewPermission({ ...newPermission, materialReturnTo: roleValue });
                  } else {
                    setEditingData({ ...editingData, materialReturnTo: roleValue });
                  }
                }}
              >
                <SelectTrigger className="h-8" onClick={(e) => e.stopPropagation()}>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {roleLabels[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            );
          }
          return (
            <span className="text-blue-600 font-medium">
              {value ? roleLabels[value as RoleType] : "-"}
            </span>
          );
        },
      },
    ],
    actions: [
      {
        label: "Saqlash",
        icon: <Check className="w-4 h-4 text-green-600" />,
        onClick: () => handleSaveNew(),
        show: (row) => (row as any).id === ("new" as any),
        variant: "ghost",
      },
      {
        label: "Bekor qilish",
        icon: <X className="w-4 h-4 text-red-600" />,
        onClick: () => handleCancelNew(),
        show: (row) => (row as any).id === ("new" as any),
        variant: "ghost",
      },
      {
        label: "Saqlash",
        icon: <Check className="w-4 h-4 text-green-600" />,
        onClick: () => handleSaveEdit(),
        show: (row) => editingId === row.id,
        variant: "ghost",
      },
      {
        label: "Bekor qilish",
        icon: <X className="w-4 h-4 text-red-600" />,
        onClick: () => handleCancelEdit(),
        show: (row) => editingId === row.id,
        variant: "ghost",
      },
      {
        label: "O'chirish",
        icon: <Trash2 className="w-4 h-4" />,
        onClick: (row) => handleDeleteClick(row.id),
        show: (row) => editingId !== row.id && (row as any).id !== ("new" as any),
        variant: "destructive",
      },
    ],
    enableSelection: true,
    enablePagination: false,
    emptyMessage: "Hech qanday ruxsat topilmadi",
    onRowClick: (row) => {
      if ((row as any).id === ("new" as any)) return;
      if (editingId === null && !isAddingNew) {
        handleStartEdit(row);
      }
    },
  };

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-gray-500">Yuklanmoqda...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-red-500">Xatolik: {error}</div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col">
      {/* Header with Buttons */}
      <div className="bg-white border-b shadow-sm py-3 px-4 flex-shrink-0">
        <div className="flex justify-end items-center gap-3 flex-wrap">
          <Button
            onClick={handleAddNew}
            className="flex items-center gap-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white h-9"
          >
            <Plus size={16} />
            Ruxsat yaratish
          </Button>
        </div>
      </div>

      {/* Table - Full Height */}
      <div className="flex-1 overflow-auto">
        <DataTable
          data={tableData}
          config={tableConfig}
          selectedRows={selectedRows}
          onSelectRow={handleSelectRow}
          onSelectAll={handleSelectAll}
        />
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleConfirmDelete}
        title="Ruxsatni o'chirish"
        description="Bu ruxsatni o'chirishni xohlaysizmi? Bu amalni qaytarib bo'lmaydi."
      />
    </div>
  );
};

export default PermissionsPage;
