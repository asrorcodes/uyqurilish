import { useState, useEffect, useMemo, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useBrigadirs } from "../../../../../work-plan/hooks/useWorkPlan";
import { chiefCreate } from "@/features/chiefs/api/chiefApi";
import { useRoles } from "@/features/chiefs/hooks/useChiefs";
import type { ChiefCreateRequest } from "@/features/chiefs/types";
import { useAppToast } from "@/components/common/toast";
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
  const queryClient = useQueryClient();
  const [brigadirOpen, setBrigadirOpen] = useState(false);
  const [brigadirSearch, setBrigadirSearch] = useState("");
  const [showCreateBrigadir, setShowCreateBrigadir] = useState(false);
  const [creatingBrigadir, setCreatingBrigadir] = useState(false);
  const [newBrigadirData, setNewBrigadirData] =
    useState<ChiefCreateRequest>(defaultNewBrigadirData);
  const {
    brigadirs,
    refetch: refetchBrigadirs,
    hasMore,
    loadingMore,
    loadMore,
  } = useBrigadirs(work?.requiredWorkId, brigadirSearch);
  const { chiefRole } = useRoles();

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
      toast.error("Хатолик", "Ф.И.Ш мажбурий");
      return;
    }
    if (!newBrigadirData.phoneNumber?.trim()) {
      toast.error("Хатолик", "Телефон рақам мажбурий");
      return;
    }
    if (!/^\+998\d{9}$/.test(newBrigadirData.phoneNumber)) {
      toast.error("Хатолик", "Телефон рақам формати: +998XXXXXXXXX");
      return;
    }
    if (!newBrigadirData.jobTitle?.trim()) {
      toast.error("Хатолик", "Касби мажбурий");
      return;
    }

    setCreatingBrigadir(true);
    try {
      const createdChief = await chiefCreate({
        ...newBrigadirData,
        roles: chiefRole ? [chiefRole] : [],
      });
      toast.success("Муваффақиятли", "Биргадир қўшилди");
      // Yangi birгадирни tanlangan qilish
      setBossId(createdChief.id);
      // Create formni yopib, asosiy ro'yxatga qaytamiz, lekin popoverni yopmaymiz
      setShowCreateBrigadir(false);
      setBrigadirSearch("");
      setNewBrigadirData({
        ...defaultNewBrigadirData,
        buildingIds: buildingId ? [buildingId] : [],
      });
      // Hamma brigadirlar keshlangan ro'yxatini yangilashga majbur qilamiz
      await queryClient.invalidateQueries({ queryKey: ["workPlan", "brigadirs"] });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Биргадор қўшишда хатолик",
      );
    } finally {
      setCreatingBrigadir(false);
    }
  }, [
    newBrigadirData,
    chiefRole,
    buildingId,
    toast,
    queryClient,
    setBossId,
  ]);

  const filteredBrigadirs = useMemo(
    () => (brigadirs ?? []) as BrigadirItem[],
    [brigadirs],
  );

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
    hasMore,
    loadingMore,
    loadMore,
    newBrigadirData,
    setNewBrigadirData,
    handleCreateBrigadir,
    refetchBrigadirs,
  };
}
