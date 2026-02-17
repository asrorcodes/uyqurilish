/**
 * Xodim yaratish modali uchun state va handlerlar.
 * Modal ochish/yopish va create submit (validatsiya + API) boshqaruvi.
 */
import { useState, useCallback } from 'react';
import { useAppToast } from '@/components/common/Toast';
import type { EmployeeCreateRequest } from '../types';

const INITIAL_MODAL_DATA: EmployeeCreateRequest = {
  fullName: '',
  phoneNumber: '',
  password: '',
  buildingIds: [],
  salary: null,
  moneyTypeId: 1,
  jobTitle: null,
  roles: [],
  comment: '',
  status: 'ACTIVE',
};

interface UseEmployeesPageCreateModalProps {
  createEmployee: (data: EmployeeCreateRequest) => Promise<{
    success: boolean;
    message?: string;
  }>;
  refetch: () => void;
}

export const useEmployeesPageCreateModal = ({
  createEmployee,
  refetch,
}: UseEmployeesPageCreateModalProps) => {
  const toast = useAppToast();
  const [open, setOpen] = useState(false);
  const [modalData, setModalData] = useState<EmployeeCreateRequest>(INITIAL_MODAL_DATA);

  const openModal = useCallback(() => {
    setModalData(INITIAL_MODAL_DATA);
    setOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setOpen(false);
    setModalData(INITIAL_MODAL_DATA);
  }, []);

  const submitCreate = useCallback(async () => {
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
    if (!modalData.password?.trim()) {
      toast.error('Xatolik', 'Parol majburiy');
      return;
    }
    if (!modalData.roles?.length) {
      toast.error('Xatolik', 'Kamida bitta rol majburiy');
      return;
    }

    const result = await createEmployee(modalData);
    if (result.success) {
      closeModal();
      toast.success('Muvaffaqiyatli', 'Yangi xodim yaratildi');
      refetch();
    } else {
      toast.error('Xatolik', `Xodim yaratishda xatolik! ${result.message ?? ''}`);
    }
  }, [modalData, createEmployee, closeModal, refetch, toast]);

  return {
    open,
    setOpen,
    modalData,
    setModalData,
    openModal,
    closeModal,
    submitCreate,
  };
};
