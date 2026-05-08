import { useState, useEffect } from "react";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import type { BoardWorkItem } from "../types";

export type { MoveToProgressFormState, MoveToProgressFormForSubmit } from "../types";

export interface UseMoveToProgressFormParams {
  work: BoardWorkItem | null;
  open: boolean;
}

/**
 * MoveToProgressModal форма стейти: work дан инициализация, бино/бўлим синхронизация.
 */
export function useMoveToProgressForm({
  work,
  open,
}: UseMoveToProgressFormParams) {
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [buildingSectionId, setBuildingSectionId] = useState<number | null>(
    null,
  );
  const [categoryName, setCategoryName] = useState("");
  const [workTypeName, setWorkTypeName] = useState("");
  const [workCode, setWorkCode] = useState("");
  const [unit, setUnit] = useState("");
  const [amount, setAmount] = useState(0);
  const [unitPrice, setUnitPrice] = useState(0);
  const [moneyTypeId, setMoneyTypeId] = useState<number | null>(null);
  const [bossId, setBossId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [comment, setComment] = useState("");
  const [createdWorkOrderId, setCreatedWorkOrderId] = useState<number | null>(
    null,
  );
  /** Қаватлар бўйича тақсимот: { [floor]: amount }. */
  const [floors, setFloors] = useState<Record<number, number>>({});

  const { buildings } = useUserBuildings();
  const { buildingSection } = useBuildingSection(buildingId);

  useEffect(() => {
    if (!work || !open) return;
    setCategoryName(work.categoryName || "");
    setWorkTypeName(work.workType || "");
    setWorkCode(work.workCode || "");
    setUnit(work.unit || "");
    const remainingAmount =
      (work.amount || 0) - (work.completedAmount ?? 0);
    const initialAmount = Math.max(0, remainingAmount);
    setAmount(initialAmount);
    setUnitPrice(work.unitPrice || 0);
    setMoneyTypeId(work.moneyTypeId || 1);
    setBuildingSectionId(null);
    setBossId(null);
    const today = new Date().toISOString().split("T")[0];
    setStartDate(today);
    setEndDate("");
    setComment("");
    setCreatedWorkOrderId(null);
    setFloors({});

    if (work.buildingName && buildings.length > 0) {
      const building = buildings.find((b) => b.name === work.buildingName);
      if (building) {
        setBuildingId(building.id);
      } else {
        setBuildingId(null);
      }
    } else {
      setBuildingId(null);
    }
  }, [work, open, buildings]);

  useEffect(() => {
    if (!work?.buildingSectionName || !buildingId || buildingSection.length === 0)
      return;
    const section = buildingSection.find(
      (s) => s.name === work.buildingSectionName,
    );
    if (section) {
      setBuildingSectionId(section.id);
    }
  }, [work?.buildingSectionName, buildingId, buildingSection]);

  const formForSubmit = {
    buildingId,
    buildingSectionId,
    categoryName,
    workTypeName,
    workCode,
    unit,
    amount,
    unitPrice,
    moneyTypeId,
    bossId,
    startDate,
    endDate,
    comment,
    createdWorkOrderId,
    setCreatedWorkOrderId,
    floors,
  };

  return {
    buildings,
    buildingSection,
    buildingId,
    setBuildingId,
    buildingSectionId,
    setBuildingSectionId,
    categoryName,
    setCategoryName,
    workTypeName,
    setWorkTypeName,
    workCode,
    setWorkCode,
    unit,
    setUnit,
    amount,
    setAmount,
    unitPrice,
    setUnitPrice,
    moneyTypeId,
    setMoneyTypeId,
    bossId,
    setBossId,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    comment,
    setComment,
    createdWorkOrderId,
    setCreatedWorkOrderId,
    floors,
    setFloors,
    formForSubmit,
  };
}
