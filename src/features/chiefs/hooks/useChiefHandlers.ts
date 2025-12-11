import { useCallback, useState } from 'react';
import { useAppToast } from '@/components/common/Toast';
import { copyToClipboard } from '../utils/clipboardUtils';
import type {
  ChiefItem,
  ChiefCreateRequest,
  ChiefUpdateRequest,
  RoleItem,
} from '../types';

interface UseChiefHandlersProps {
  editingRowId: number | null;
  editingData: Partial<ChiefItem>;
  originalData: ChiefItem | null;
  chiefRole: RoleItem | null;
  setEditingRowId: React.Dispatch<React.SetStateAction<number | null>>;
  setEditingData: React.Dispatch<React.SetStateAction<Partial<ChiefItem>>>;
  setOriginalData: React.Dispatch<React.SetStateAction<ChiefItem | null>>;
  setShowPasswordEdit: React.Dispatch<React.SetStateAction<boolean>>;
  createChief: (
    data: ChiefCreateRequest
  ) => Promise<{ success: boolean; error?: string }>;
  updateChief: (
    id: number,
    data: ChiefUpdateRequest
  ) => Promise<{ success: boolean; error?: string }>;
  deleteChief: (id: number) => Promise<{ success: boolean; error?: string }>;
}

export const useChiefHandlers = ({
  editingRowId,
  editingData,
  originalData,
  chiefRole,
  setEditingRowId,
  setEditingData,
  setOriginalData,
  setShowPasswordEdit,
  createChief,
  updateChief,
  deleteChief,
}: UseChiefHandlersProps) => {
  const toast = useAppToast();
  const [copiedPhone, setCopiedPhone] = useState<number | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<Set<number>>(
    new Set()
  );
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    id?: number;
  }>({ open: false });

  const handleSortChange = useCallback(() => {
    // Sort state is managed in parent component
  }, []);

  const handleDeleteClick = useCallback((id: number) => {
    setDeleteDialog({ open: true, id });
  }, []);

  const confirmDelete = useCallback(async () => {
    if (deleteDialog.id) {
      const result = await deleteChief(deleteDialog.id);
      if (result.success) {
        toast.success('Muvaffaqiyatli', `Birgador o'chirildi`);
      } else {
        toast.error('Xatolik', result.error || "O'chirishda xatolik");
      }
    }
    setDeleteDialog({ open: false });
  }, [deleteDialog.id, deleteChief, toast]);

  const togglePasswordVisibility = useCallback((chiefId: number) => {
    setVisiblePasswords((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(chiefId)) {
        newSet.delete(chiefId);
      } else {
        newSet.add(chiefId);
      }
      return newSet;
    });
  }, []);

  const handleCopyPhone = useCallback(
    async (phoneNumber: string, chiefId: number, password?: string) => {
      const textToCopy = password ? `${phoneNumber} ${password}` : phoneNumber;

      const success = await copyToClipboard(textToCopy);
      if (success) {
        setCopiedPhone(chiefId);
        if (password) {
          toast.success('Nusxalandi', `${phoneNumber} ${password}`);
        } else {
          toast.success('Nusxalandi', phoneNumber);
        }
        setTimeout(() => {
          setCopiedPhone(null);
        }, 2000);
      } else {
        toast.error('Xatolik', 'Nusxalashda xatolik yuz berdi');
      }
    },
    [toast]
  );

  const handleRowEdit = useCallback(
    (row: ChiefItem) => {
      if (editingRowId === row.id) return;
      setEditingRowId(row.id);
      setOriginalData(row);
      const buildingIds =
        row.buildingIds && row.buildingIds.length > 0
          ? row.buildingIds
          : row.buildings && row.buildings.length > 0
          ? row.buildings.map((b) => b.id)
          : [];
      setEditingData({
        fullName: row.fullName,
        phoneNumber: row.phoneNumber,
        password: row.password || '',
        jobTitle: row.jobTitle,
        buildingIds,
        comment: row.comment || null,
        status: row.status,
      });
      setShowPasswordEdit(false);
    },
    [
      editingRowId,
      setEditingRowId,
      setOriginalData,
      setEditingData,
      setShowPasswordEdit,
    ]
  );

  const handleCellEdit = useCallback(
    (field: keyof ChiefItem, value: any) => {
      if (editingRowId === null) return;
      setEditingData((prev) => ({ ...prev, [field]: value }));
    },
    [editingRowId, setEditingData]
  );

  const handleSaveEdit = useCallback(async () => {
    if (!editingRowId || !originalData) return;

    if (!editingData.fullName) {
      toast.error('Xatolik', 'To‘liq ism majburiy');
      return;
    }

    if (!editingData.phoneNumber) {
      toast.error('Xatolik', 'Telefon raqam majburiy');
      return;
    }

    const buildingIds =
      editingData.buildingIds && editingData.buildingIds.length > 0
        ? editingData.buildingIds
        : originalData.buildingIds && originalData.buildingIds.length > 0
        ? originalData.buildingIds
        : originalData.buildings && originalData.buildings.length > 0
        ? originalData.buildings.map((b) => b.id)
        : [];

    const updateData: ChiefUpdateRequest = {
      fullName: editingData.fullName,
      phoneNumber: editingData.phoneNumber,
      password: originalData.password,
      buildingIds,
      salary: originalData.salary,
      moneyTypeId: originalData.moneyTypeId,
      jobTitle: editingData.jobTitle || '',
      roles: originalData.roles || [],
      comment: editingData.comment || '',
      status:
        editingData.status !== undefined
          ? editingData.status
          : originalData.status,
    };

    const result = await updateChief(editingRowId, updateData);
    if (result.success) {
      toast.success('Muvaffaqiyatli', 'Birgador yangilandi');
      setEditingRowId(null);
      setEditingData({});
      setOriginalData(null);
    } else {
      toast.error('Xatolik', result.error || 'Yangilashda xatolik');
    }
  }, [
    editingRowId,
    originalData,
    editingData,
    updateChief,
    toast,
    setEditingRowId,
    setEditingData,
    setOriginalData,
  ]);

  const handleCancelEdit = useCallback(() => {
    setEditingRowId(null);
    setEditingData({});
    setOriginalData(null);
    setShowPasswordEdit(false);
  }, [setEditingRowId, setEditingData, setOriginalData, setShowPasswordEdit]);

  const handleCreate = useCallback(
    async (modalData: ChiefCreateRequest) => {
      if (!modalData.fullName?.trim()) {
        toast.error('Xatolik', 'F.I.SH majburiy');
        return;
      }

      if (!modalData.phoneNumber?.trim()) {
        toast.error('Xatolik', 'Telefon raqam majburiy');
        return;
      }

      if (!/^\+998\d{9}$/.test(modalData.phoneNumber)) {
        toast.error('Xatolik', 'Telefon raqam formati: +998XXXXXXXXX');
        return;
      }

      if (!modalData.jobTitle?.trim()) {
        toast.error('Xatolik', 'Kasbi majburiy');
        return;
      }

      if (!modalData.password?.trim()) {
        toast.error('Xatolik', 'Parol majburiy');
        return;
      }

      if (!chiefRole) {
        toast.error('Xatolik', 'Chief roli topilmadi');
        return;
      }

      const result = await createChief({
        ...modalData,
        roles: [chiefRole],
      });

      if (result.success) {
        toast.success('Muvaffaqiyatli', "Birgador qo'shildi");
        return true;
      } else {
        toast.error('Xatolik', result.error || "Qo'shishda xatolik");
        return false;
      }
    },
    [chiefRole, createChief, toast]
  );

  return {
    handleSortChange,
    handleDeleteClick,
    confirmDelete,
    togglePasswordVisibility,
    handleCopyPhone,
    handleRowEdit,
    handleCellEdit,
    handleSaveEdit,
    handleCancelEdit,
    handleCreate,
    copiedPhone,
    visiblePasswords,
    deleteDialog,
    setDeleteDialog,
  };
};
