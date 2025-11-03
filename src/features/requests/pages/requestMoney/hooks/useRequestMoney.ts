import { useState, useEffect } from "react";
import { useAppToast } from "@/components/common/Toast";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import {
  getMoneyRequests,
  createMoneyRequest,
  updateMoneyRequest,
  deleteMoneyRequest,
} from "../api/requestMoneyApi";
import type {
  MoneyRequestItem,
  MoneyRequestCreateRequest,
  MoneyRequestUpdateRequest,
} from "../types";

export const useRequestMoney = (page: number, size: number, searchText: string) => {
  const toast = useAppToast();
  const { moneyTypes } = useMoneyTypes();

  const [moneyRequests, setMoneyRequests] = useState<MoneyRequestItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 20,
    total: 0,
  });
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<Record<number, Partial<MoneyRequestItem>>>({});
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    id?: number;
  }>({ open: false });

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getMoneyRequests({
        page,
        size,
        type: "REQUEST_MONEY",
        search: searchText.trim() || undefined,
      });
      setMoneyRequests(response.data || []);
      setMetadata(response.metadata || { page: 0, size: 20, total: 0 });
    } catch (err: any) {
      console.error("API Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ma'lumot yuklashda xatolik";
      setError(errorMessage);
      setMoneyRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, size, searchText]);

  const handleAddNew = () => {
    const newId = Math.min(...moneyRequests.map((m) => m.id), 0) - 1;
    const newRequest: Partial<MoneyRequestItem> = {
      id: newId,
      requisitionId: 0,
      date: new Date().toISOString().split("T")[0],
      status: "PENDING",
      userName: "",
      type: "REQUEST_MONEY",
      sourceId: 0,
      userId: 0,
      finance: {
        moneyType: "UZS",
        moneyTypeId: 1,
        total: 0,
        made: 0,
        rest: 0,
      },
      comment: null,
    };

    setEditingData((prev) => ({ ...prev, [newId]: newRequest }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success(
      "Yangi qator qo'shildi",
      "Ma'lumotlarni to'ldiring va saqlang"
    );
  };

  const handleCellEdit = (
    id: number | string,
    field: keyof MoneyRequestItem,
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

  const handleSaveRow = async (id: number) => {
    const editedData = editingData[id];
    const originalRequest = moneyRequests.find((m) => m.id === id);

    if (!editedData) {
      toast.error("Xatolik", "O'zgarishlar topilmadi");
      return;
    }

    const mergedData = { ...originalRequest, ...editedData };

    // Validation
    if (!mergedData.finance?.total || mergedData.finance.total <= 0) {
      toast.error("Xatolik", "Summa musbat son bo'lishi kerak");
      return;
    }

    // Create or Update
    if (id < 0) {
      // New request
      const createData: MoneyRequestCreateRequest = {
        type: "REQUEST_MONEY",
        sub: {
          moneyTypeId: mergedData.finance?.moneyTypeId || 1,
          amount: mergedData.finance?.total || 0,
          comment: mergedData.comment || "",
        },
      };

      const result = await handleCreate(createData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Pul sо'rovi qo'shildi");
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
      // Update existing request
      const updateData: MoneyRequestUpdateRequest = {
        amount: mergedData.finance?.total || 0,
        moneyTypeId: mergedData.finance?.moneyTypeId || 1,
        comment: mergedData.comment || null,
      };

      const result = await handleUpdate(
        id,
        mergedData.requisitionId!,
        updateData
      );
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Pul sо'rovi yangilandi");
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
      fetchData();
    }
  };

  const handleDeleteClick = (row: MoneyRequestItem) => {
    if (row.id < 0) {
      handleCancelEdit(row.id);
      toast.success("O'chirildi", "Yangi qator bekor qilindi");
      return;
    }
    setDeleteDialog({ open: true, id: row.requisitionId });
  };

  const confirmDelete = async () => {
    if (deleteDialog.id) {
      const result = await handleDelete(deleteDialog.id);
      if (result.success) {
        toast.success("Muvaffaqiyatli", `Pul sо'rovi o'chirildi`);
      } else {
        toast.error("Xatolik", result.error || "O'chirishda xatolik");
      }
    }
    setDeleteDialog({ open: false });
  };

  const handleRowEdit = (row: MoneyRequestItem) => {
    if (modifiedRows.includes(row.id)) {
      return;
    }
    if (row.id < 0) {
      return;
    }
    setModifiedRows((prev) => [...prev, row.id]);
    setEditingData((prev) => ({
      ...prev,
      [row.id]: { ...row },
    }));
  };

  const handleCreate = async (data: MoneyRequestCreateRequest) => {
    try {
      await createMoneyRequest(data);
      await fetchData();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Pul sо'rovi qo'shishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const handleUpdate = async (
    id: number,
    requisitionId: number,
    data: MoneyRequestUpdateRequest
  ) => {
    try {
      await updateMoneyRequest(id, requisitionId, data);
      await fetchData();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Pul sо'rovi yangilashda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteMoneyRequest(id);
      await fetchData();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Pul sо'rovi o'chirishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  return {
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
    refetch: fetchData,
  };
};

