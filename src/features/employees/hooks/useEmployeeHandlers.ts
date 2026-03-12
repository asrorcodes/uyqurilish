import { useCallback, useState } from "react";
import { useAppToast } from "@/components/common/Toast";
import { copyToClipboard } from "../utils/clipboardUtils";
import {
  validateEmployee,
  prepareCreateRequest,
  prepareUpdateRequest,
} from "../utils/employeeValidation";
import { getRoleNameCyrillic } from "../utils/employeeUtils";
import type { EmployeeItem, RoleItem } from "../types";

interface UseEmployeeHandlersProps {
  employees: EmployeeItem[];
  editingData: Record<number, Partial<EmployeeItem>>;
  modifiedRows: number[];
  roles: RoleItem[];
  setEditingData: React.Dispatch<
    React.SetStateAction<Record<number, Partial<EmployeeItem>>>
  >;
  setModifiedRows: React.Dispatch<React.SetStateAction<number[]>>;
  createEmployee: (data: any) => Promise<{
    success: boolean;
    message?: string;
    data?: any;
    status: number;
  }>;
  updateEmployee: (
    id: number,
    data: any,
  ) => Promise<{ success: boolean; error?: string }>;
  deleteEmployee: (id: number) => Promise<{ success: boolean; error?: string }>;
  refetch: () => void;
}

export const useEmployeeHandlers = ({
  employees,
  editingData,
  modifiedRows,
  roles,
  setEditingData,
  setModifiedRows,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  refetch,
}: UseEmployeeHandlersProps) => {
  const toast = useAppToast();
  const [copiedPhone, setCopiedPhone] = useState<number | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<Set<number>>(
    new Set(),
  );
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    id?: number;
    fullName?: string;
  }>({ open: false });

  const handleCellEdit = useCallback(
    (id: number | string, field: keyof EmployeeItem, value: any) => {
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
    },
    [modifiedRows, setEditingData, setModifiedRows],
  );

  const handleRoleChange = useCallback(
    (id: number, roleId: string | number) => {
      const currentData =
        editingData[id] || employees.find((e) => e.id === id) || {};
      const currentRoles = currentData.roles || [];
      const roleExists = currentRoles.find(
        (r: RoleItem) => String(r.id) === String(roleId),
      );

      if (roleExists) {
        const newRoles = currentRoles.filter(
          (r: RoleItem) => String(r.id) !== String(roleId),
        );
        handleCellEdit(id, "roles", newRoles);
        const removedRole = roles.find((r) => String(r.id) === String(roleId));
        toast.info(
          "Rol o'chirildi",
          removedRole ? getRoleNameCyrillic(removedRole) : String(roleId),
        );
      } else {
        const roleToAdd = roles.find((r) => r.id === roleId);
        if (roleToAdd) {
          const newRoles = [
            ...currentRoles,
            { id: roleToAdd.id, name: roleToAdd.name },
          ];
          handleCellEdit(id, "roles", newRoles);
          toast.success("Rol qo'shildi", getRoleNameCyrillic(roleToAdd));
        }
      }
    },
    [editingData, employees, roles, handleCellEdit, toast],
  );

  const handleCopyPhone = useCallback(
    async (phoneNumber: string, employeeId: number, password?: string) => {
      const cleanPhone = phoneNumber.startsWith("+998")
        ? phoneNumber.slice(4)
        : phoneNumber;
      const textToCopy = password
        ? `Телефон: ${cleanPhone}\nПарол: ${password}`
        : `Телефон: ${cleanPhone}`;

      const success = await copyToClipboard(textToCopy);
      if (success) {
        setCopiedPhone(employeeId);
        toast.success("Nusxalandi", textToCopy);
        setTimeout(() => setCopiedPhone(null), 2000);
      } else {
        toast.error("Xatolik", "Nusxalashda xatolik yuz berdi");
      }
    },
    [toast],
  );

  const togglePasswordVisibility = useCallback((employeeId: number) => {
    setVisiblePasswords((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(employeeId)) {
        newSet.delete(employeeId);
      } else {
        newSet.add(employeeId);
      }
      return newSet;
    });
  }, []);

  const handleAddNew = useCallback(() => {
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
      "Ma'lumotlarni to'ldiring va saqlang",
    );
  }, [employees, toast, setEditingData, setModifiedRows]);

  const handleSaveRow = useCallback(
    async (id: number) => {
      const editedData = editingData[id];
      const originalEmployee = employees.find((e) => e.id === id);
      if (!editedData) {
        toast.error("Xatolik", "O'zgarishlar topilmadi");
        return;
      }

      const mergedData = {
        ...originalEmployee,
        ...editedData,
        salary: editedData.salary || null,
      };

      const validation = validateEmployee(mergedData, id < 0);
      if (!validation.isValid) {
        toast.error("Xatolik", validation.error || "Validatsiya xatosi");
        return;
      }

      if (id < 0) {
        const createData = prepareCreateRequest(mergedData);
        const result = await createEmployee(createData);
        if (result.status < 400) {
          toast.success("Muvaffaqiyatli", "Xodim qo'shildi");
          setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
          setEditingData((prev) => {
            const newData = { ...prev };
            delete newData[id];
            return newData;
          });
        } else {
          toast.error("Xatolik", result.message || "Qo'shishda xatolik");
        }
      } else {
        const updateData = prepareUpdateRequest(mergedData, editedData);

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
    },
    [
      editingData,
      employees,
      createEmployee,
      updateEmployee,
      toast,
      setModifiedRows,
      setEditingData,
    ],
  );

  const handleCancelEdit = useCallback(
    (id: number) => {
      setEditingData((prev) => {
        const newData = { ...prev };
        delete newData[id];
        return newData;
      });
      setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
      if (id < 0) {
        refetch();
      }
    },
    [refetch, setEditingData, setModifiedRows],
  );

  const handleDeleteClick = useCallback(
    (id: number) => {
      if (id < 0) {
        handleCancelEdit(id);
        toast.success("O'chirildi", "Yangi qator bekor qilindi");
        return;
      }
      const emp = employees.find((e) => e.id === id);
      setDeleteDialog({ open: true, id, fullName: emp?.fullName });
    },
    [handleCancelEdit, toast, employees],
  );

  const confirmDelete = useCallback(async () => {
    if (deleteDialog.id) {
      const result = await deleteEmployee(deleteDialog.id);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Xodim o'chirildi");
      } else {
        toast.error("Xatolik", result.error || "O'chirishda xatolik");
      }
    }
    setDeleteDialog({ open: false });
  }, [deleteDialog, deleteEmployee, toast]);

  //   const handleRowEdit = useCallback(
  //     (row: EmployeeItem) => {
  //       if (modifiedRows.includes(row.id) || row.id < 0) return;
  //       setModifiedRows((prev) => [...prev, row.id]);
  //       setEditingData((prev) => ({
  //         ...prev,
  //         [row.id]: { ...row },
  //       }));
  //     },
  //     [modifiedRows, setModifiedRows, setEditingData]
  //   );

  const handleRowEdit = useCallback(
    (row: EmployeeItem) => {
      if (modifiedRows.includes(row.id) || row.id < 0) return;
      setModifiedRows(() => [row.id]);
      setEditingData(() => ({ [row.id]: { ...row } }));
    },
    [modifiedRows, setModifiedRows, setEditingData],
  );

  return {
    handleCellEdit,
    handleRoleChange,
    handleCopyPhone,
    togglePasswordVisibility,
    handleAddNew,
    handleSaveRow,
    handleCancelEdit,
    handleDeleteClick,
    confirmDelete,
    handleRowEdit,
    copiedPhone,
    visiblePasswords,
    deleteDialog,
    setDeleteDialog,
  };
};
