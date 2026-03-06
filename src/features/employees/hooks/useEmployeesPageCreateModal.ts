/**
 * Xodim yaratish modali uchun state va handlerlar.
 * Modal ochish/yopish va create submit (validatsiya + API) boshqaruvi.
 */
import { useState, useCallback } from "react";
import { useAppToast } from "@/components/common/Toast";
import type { EmployeeCreateRequest, EmployeeItem } from "../types";

const INITIAL_MODAL_DATA: EmployeeCreateRequest = {
  fullName: "",
  phoneNumber: "",
  password: "",
  buildingIds: [],
  salary: null,
  moneyTypeId: 1,
  jobTitle: null,
  roles: [],
  comment: "",
  status: "ACTIVE",
};

interface UseEmployeesPageCreateModalProps {
  createEmployee: (data: EmployeeCreateRequest) => Promise<{
    success: boolean;
    message?: string;
  }>;
  updateEmployee: (
    id: number,
    data: any,
  ) => Promise<{ success: boolean; error?: string }>;
  refetch: () => void;
}

export const useEmployeesPageCreateModal = ({
  createEmployee,
  updateEmployee,
  refetch,
}: UseEmployeesPageCreateModalProps) => {
  const toast = useAppToast();
  const [open, setOpen] = useState(false);
  const [modalData, setModalData] =
    useState<EmployeeCreateRequest>(INITIAL_MODAL_DATA);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingEmployeeId, setEditingEmployeeId] = useState<number | null>(
    null,
  );
  const [editingEmployee, setEditingEmployee] = useState<EmployeeItem | null>(
    null,
  );

  const openModal = useCallback(() => {
    setModalData(INITIAL_MODAL_DATA);
    setIsEditMode(false);
    setEditingEmployeeId(null);
    setOpen(true);
  }, []);

  /** Row bosilganda tahrirlash modali ochiladi */
  const openEditModal = useCallback((employee: EmployeeItem) => {
    setEditingEmployee(employee);
    setModalData({
      fullName: employee.fullName,
      phoneNumber: employee.phoneNumber,
      password: "",
      buildingIds:
        employee.buildingIds ?? employee.buildings?.map((b) => b.id) ?? [],
      salary: employee.salary ?? null,
      moneyTypeId: employee.moneyTypeId ?? 1,
      jobTitle: employee.jobTitle ?? null,
      roles: employee.roles ?? [],
      comment: employee.comment ?? "",
      status: (employee.status === "DELETED" ? "DISABLED" : employee.status) as
        | "ACTIVE"
        | "DISABLED",
    });
    setIsEditMode(true);
    setEditingEmployeeId(employee.id);
    setOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setOpen(false);
    setModalData(INITIAL_MODAL_DATA);
    setIsEditMode(false);
    setEditingEmployeeId(null);
  }, []);

  const submitCreate = useCallback(async () => {
    if (!modalData.fullName?.trim()) {
      toast.error("Xatolik", "F.I.SH majburiy");
      return;
    }
    if (!modalData.phoneNumber?.trim()) {
      toast.error("Xatolik", "Telefon raqam majburiy");
      return;
    }
    if (!/^\+998\d{9}$/.test(modalData.phoneNumber)) {
      toast.error("Xatolik", "Telefon raqam formati: +998XXXXXXXXX");
      return;
    }
    if (!modalData.password?.trim()) {
      toast.error("Xatolik", "Parol majburiy");
      return;
    }
    if (!modalData.roles?.length) {
      toast.error("Xatolik", "Kamida bitta rol majburiy");
      return;
    }

    const result = await createEmployee(modalData);
    if (result.success) {
      closeModal();
      toast.success("Muvaffaqiyatli", "Yangi xodim yaratildi");
      refetch();
    } else {
      toast.error(
        "Xatolik",
        `Xodim yaratishda xatolik! ${result.message ?? ""}`,
      );
    }
  }, [modalData, createEmployee, closeModal, refetch, toast]);

  const submitEdit = useCallback(async () => {
    if (editingEmployeeId === null) return;

    if (!modalData.fullName?.trim()) {
      toast.error("Xatolik", "F.I.SH majburiy");
      return;
    }
    if (!modalData.phoneNumber?.trim()) {
      toast.error("Xatolik", "Telefon raqam majburiy");
      return;
    }
    if (!/^\+998\d{9}$/.test(modalData.phoneNumber)) {
      toast.error("Xatolik", "Telefon raqam formati: +998XXXXXXXXX");
      return;
    }
    if (!modalData.roles?.length) {
      toast.error("Xatolik", "Kamida bitta rol majburiy");
      return;
    }

    const updateData = {
      fullName: modalData.fullName,
      phoneNumber: modalData.phoneNumber,
      buildingIds: modalData.buildingIds,
      salary: modalData.salary ?? null,
      moneyTypeId: modalData.moneyTypeId ?? 1,
      jobTitle: modalData.jobTitle ?? "",
      roles: modalData.roles,
      comment: modalData.comment ?? null,
      status: modalData.status,
      ...(modalData.password?.trim()
        ? { password: modalData.password }
        : { password: editingEmployee?.password }),
    };

    const result = await updateEmployee(editingEmployeeId, updateData);
    if (result.success) {
      closeModal();
      toast.success("Muvaffaqiyatli", "Xodim yangilandi");
      refetch();
    } else {
      toast.error("Xatolik", result.error || "Yangilashda xatolik");
    }
  }, [
    editingEmployeeId,
    modalData,
    updateEmployee,
    closeModal,
    refetch,
    toast,
  ]);

  return {
    open,
    setOpen,
    modalData,
    setModalData,
    isEditMode,
    editingEmployeeId,
    openModal,
    openEditModal,
    closeModal,
    submitCreate,
    submitEdit,
  };
};
