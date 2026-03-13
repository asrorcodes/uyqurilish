import { useState, useEffect, useMemo, useCallback } from "react";
import { useBrigadirs } from "../../../../../work-plan/hooks/useWorkPlan";
import { chiefCreate } from "@/features/chiefs/api/chiefApi";
import { useRoles } from "@/features/chiefs/hooks/useChiefs";
import type { ChiefCreateRequest } from "@/features/chiefs/types";
import { useAppToast } from "@/components/common/Toast";
import type { BoardWorkItem, BrigadirItem } from "../types";

export interface UseMoveToProgressBrigadirParams {
  work: BoardWorkItem | null;
  open: boolean;
  buildingId: number | null;
  bossId: number | null;
  setBossId: (id: number | null) => void;
}

const defaultNewBrigadirData: ChiefCreateRequest = {
  fullName: "",
  phoneNumber: "",
  password: "default123@",
  buildingIds: [],
  salary: null,
  moneyTypeId: 1,
  jobTitle: "",
  roles: [],
  comment: null,
};

/**
 * MoveToProgressModal brigadir bo'limi: ro'yxat, qidiruv, yangi birgador qo'shish.
 */
export function useMoveToProgressBrigadir({
  work,
  open,
  buildingId,
  bossId,
  setBossId,
}: UseMoveToProgressBrigadirParams) {
  const toast = useAppToast();
  const { brigadirs, refetch: refetchBrigadirs } = useBrigadirs(
    work?.requiredWorkId,
  );
  const { chiefRole } = useRoles();

  const [brigadirOpen, setBrigadirOpen] = useState(false);
  const [brigadirSearch, setBrigadirSearch] = useState("");
  const [showCreateBrigadir, setShowCreateBrigadir] = useState(false);
  const [creatingBrigadir, setCreatingBrigadir] = useState(false);
  const [newBrigadirData, setNewBrigadirData] =
    useState<ChiefCreateRequest>(defaultNewBrigadirData);

  useEffect(() => {
    if (buildingId != null) {
      setNewBrigadirData((prev) => ({
        ...prev,
        buildingIds: [buildingId],
      }));
    }
  }, [buildingId]);

  useEffect(() => {
    if (!open) {
      setBrigadirOpen(false);
      setBrigadirSearch("");
      setShowCreateBrigadir(false);
      setNewBrigadirData({
        ...defaultNewBrigadirData,
        buildingIds: buildingId ? [buildingId] : [],
      });
    }
  }, [open, buildingId]);

  const handleCreateBrigadir = useCallback(async () => {
    if (!newBrigadirData.fullName?.trim()) {
      toast.error("Xatolik", "F.I.SH majburiy");
      return;
    }
    if (!newBrigadirData.phoneNumber?.trim()) {
      toast.error("Xatolik", "Telefon raqam majburiy");
      return;
    }
    if (!/^\+998\d{9}$/.test(newBrigadirData.phoneNumber)) {
      toast.error("Xatolik", "Telefon raqam formati: +998XXXXXXXXX");
      return;
    }
    if (!newBrigadirData.jobTitle?.trim()) {
      toast.error("Xatolik", "Kasbi majburiy");
      return;
    }

    setCreatingBrigadir(true);
    try {
      const createdChief = await chiefCreate({
        ...newBrigadirData,
        roles: chiefRole ? [chiefRole] : [],
      });
      toast.success("Muvaffaqiyatli", "Birгадир қўшилди");
      // Yangi birгадирни tanlangan qilish
      setBossId(createdChief.id);
      // Create formni yopib, asosiy ro'yxatga qaytamiz, lekin popoverni yopmaymiz
      setShowCreateBrigadir(false);
      setBrigadirSearch("");
      setNewBrigadirData({
        ...defaultNewBrigadirData,
        buildingIds: buildingId ? [buildingId] : [],
      });
      await refetchBrigadirs();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(
        "Xatolik",
        err?.response?.data?.message || "Birgador qo'shishda xatolik",
      );
    } finally {
      setCreatingBrigadir(false);
    }
  }, [
    newBrigadirData,
    chiefRole,
    buildingId,
    toast,
    refetchBrigadirs,
    setBossId,
  ]);

  const filteredBrigadirs = useMemo(() => {
    const list = (brigadirs ?? []) as BrigadirItem[];
    if (!brigadirSearch.trim()) return list;
    const searchLower = brigadirSearch.toLowerCase();
    return list.filter((chief) => {
      const name = (chief.fullName || chief.name || "").toLowerCase();
      const jobTitle = (chief.jobTitle || "").toLowerCase();
      const phone = (chief.phoneNumber || "").toLowerCase();
      return (
        name.includes(searchLower) ||
        jobTitle.includes(searchLower) ||
        phone.includes(searchLower)
      );
    });
  }, [brigadirs, brigadirSearch]);

  const selectedBrigadir = useMemo(() => {
    const list = (brigadirs ?? []) as BrigadirItem[];
    return bossId != null ? list.find((c) => c.id === bossId) ?? null : null;
  }, [brigadirs, bossId]);

  return {
    brigadirs: (brigadirs ?? []) as BrigadirItem[],
    filteredBrigadirs,
    selectedBrigadir,
    brigadirOpen,
    setBrigadirOpen,
    brigadirSearch,
    setBrigadirSearch,
    showCreateBrigadir,
    setShowCreateBrigadir,
    creatingBrigadir,
    newBrigadirData,
    setNewBrigadirData,
    handleCreateBrigadir,
    refetchBrigadirs,
  };
}
