/**
 * Brigadir yaratish/tahrirlash modali: ochish, yopish, edit uchun ma'lumot yuklash.
 * Submit (create/update) sahifada qoladi, chunki handleCreate va updateChief kerak.
 */
import { useState, useCallback } from 'react';
import { useAppToast } from '@/components/common/Toast';
import { getOneChief } from '../api/chiefApi';
import type { ChiefCreateRequest, ChiefDisplayItem, ChiefItem } from '../types';

const INITIAL_MODAL_DATA: ChiefCreateRequest = {
  fullName: '',
  phoneNumber: '',
  password: 'default123@',
  buildingIds: [],
  salary: null,
  moneyTypeId: 1,
  jobTitle: '',
  roles: [],
  comment: null,
};

interface UseChiefsPageModalProps {
  buildings: Array<{ id: number; name: string }>;
  setOriginalData: React.Dispatch<React.SetStateAction<ChiefItem | null>>;
  setEditingData: React.Dispatch<React.SetStateAction<Partial<ChiefItem>>>;
}

export const useChiefsPageModal = ({
  buildings,
  setOriginalData,
  setEditingData,
}: UseChiefsPageModalProps) => {
  const toast = useAppToast();
  const [open, setOpen] = useState(false);
  const [modalData, setModalData] = useState<ChiefCreateRequest>(INITIAL_MODAL_DATA);
  const [isEditing, setIsEditing] = useState(false);

  const openModal = useCallback(() => {
    const defBuildingId = buildings?.[0]?.id;
    setModalData({
      ...INITIAL_MODAL_DATA,
      buildingIds: defBuildingId ? [defBuildingId] : [],
    });
    setIsEditing(false);
    setOpen(true);
  }, [buildings]);

  const closeModal = useCallback(() => {
    setOpen(false);
    setIsEditing(false);
    setModalData(INITIAL_MODAL_DATA);
    setOriginalData(null);
    setEditingData({});
  }, [setOriginalData, setEditingData]);

  const openEditModal = useCallback(
    async (row: ChiefDisplayItem) => {
      try {
        const res = await getOneChief(row.id);
        setModalData({
          fullName: res.fullName,
          phoneNumber: res.phoneNumber,
          password: res.password || '',
          buildingIds: res.buildings?.map((b) => b.id) || [],
          salary: res.salary,
          moneyTypeId: res.moneyTypeId,
          jobTitle: res.jobTitle,
          roles: res.roles,
          comment: res.comment,
          status: res.status,
        });
        setOriginalData(res);
        setEditingData(res);
        setIsEditing(true);
        setOpen(true);
      } catch {
        toast.error("Ma'lumot yuklanmadi");
      }
    },
    [setOriginalData, setEditingData, toast]
  );

  return {
    open,
    setOpen,
    modalData,
    setModalData,
    isEditing,
    openModal,
    closeModal,
    openEditModal,
  };
};
