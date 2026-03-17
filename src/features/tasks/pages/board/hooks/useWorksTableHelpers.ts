import { useCallback } from "react";
import type { WorksTableItem, WorksTableDetail } from "../api/boardApi";
import type { BoardWorkItem } from "../types";

/**
 * Жадвал учун ҳисобловчилар, ранглар ва WorksTableItem → BoardWorkItem айлантириш.
 * Барча функциялар стабил (useCallback).
 */
export function useWorksTableHelpers() {
  const formatNumber = useCallback((num: number | null) => {
    if (num === null || num === undefined) return "-";
    return new Intl.NumberFormat("ru-RU").format(num);
  }, []);

  const calculateProgress = useCallback((item: WorksTableItem) => {
    if (item.completePercent != null && item.completePercent !== undefined)
      return item.completePercent;
    if (!item.amount || item.amount === 0) return 0;
    const completed = item.completeAmount ?? 0;
    return Math.round((completed / item.amount) * 100);
  }, []);

  const getProgressColor = useCallback((progress: number) => {
    if (progress >= 100) return "bg-green-500";
    if (progress >= 50) return "bg-blue-500";
    if (progress > 0) return "bg-yellow-500";
    return "bg-red-500";
  }, []);

  const getCellBgColor = useCallback((percentage: number) => {
    if (percentage >= 70) return "bg-green-100";
    if (percentage >= 40) return "bg-yellow-100";
    return "bg-red-100";
  }, []);

  const getTextColor = useCallback((percentage: number) => {
    if (percentage >= 70) return "text-green-700";
    if (percentage >= 40) return "text-yellow-700";
    return "text-red-700";
  }, []);

  const calculateCompletePercentage = useCallback((item: WorksTableItem) => {
    if (item.completePercent != null && item.completePercent !== undefined)
      return item.completePercent;
    if (!item.amount || item.amount === 0) return 0;
    const completed = item.completeAmount ?? 0;
    return Math.round((completed / item.amount) * 100);
  }, []);

  const calculateProgressPercentage = useCallback((item: WorksTableItem) => {
    if (!item.restPlanAmount || item.restPlanAmount === 0) return 0;
    const progress = item.progressAmount ?? 0;
    return Math.round((progress / item.restPlanAmount) * 100);
  }, []);

  const calculateRestPercentage = useCallback((item: WorksTableItem) => {
    if (!item.amount || item.amount === 0) return 0;
    const completed = item.completeAmount ?? 0;
    const rest = item.amount - completed;
    return Math.round((rest / item.amount) * 100);
  }, []);

  const transformDetailToBoardWorkItem = useCallback(
    (detail: WorksTableDetail): BoardWorkItem => {
      const progress =
        detail.amount > 0
          ? Math.round((detail.completeAmount / detail.amount) * 100)
          : 0;
      return {
        id: detail.id,
        workType: detail.workType,
        workTypeId: 0,
        workCode: detail.workCode || undefined,
        categoryName: detail.workCategory,
        bossName: detail.username,
        boosId: undefined,
        unit: detail.unit,
        unitId: 0,
        amount: detail.amount,
        moneyType: "",
        moneyTypeId: detail.moneyTypeId,
        unitPrice: detail.unitPrice,
        status: "CREATED",
        buildingName: detail.buildingName,
        buildingId: 0,
        buildingSectionName: detail.buildingSectionName,
        buildingSectionId: 0,
        requisitionId: undefined,
        requiredWorkId: detail.id,
        start: detail.startDate || new Date().toISOString(),
        end: detail.endDate || new Date().toISOString(),
        createdAt: undefined,
        comment: detail.comment,
        progress,
        completedAmount: detail.completeAmount,
        totalAmount: detail.amount,
        totalPrice: detail.amount * detail.unitPrice,
        buildingColor: null,
        files: [],
        images: [],
      };
    },
    [],
  );

  const createPartialBoardWorkItem = useCallback(
    (item: WorksTableItem): BoardWorkItem => {
      const completeAmount = item.completeAmount ?? 0;
      const progress =
        item.completePercent != null && item.completePercent !== undefined
          ? item.completePercent
          : item.amount > 0
            ? Math.round((completeAmount / item.amount) * 100)
            : 0;

      console.log("item", item);

      return {
        id: item.id,
        workType: item.workType,
        workTypeId: 0,
        workCode: item.workCode ?? undefined,
        categoryName: item.workCategory ?? "",
        bossName: item.username ?? "",
        boosId: undefined,
        unit: item.unit,
        unitId: 0,
        amount: item.amount,
        moneyType: "",
        moneyTypeId: item.moneyTypeId ?? 0,
        unitPrice: item.unitPrice ?? 0,
        status: "CREATED",
        buildingName: item.buildingName ?? "",
        buildingId: 0,
        buildingSectionName: item.buildingSectionName ?? "",
        buildingSectionId: 0,
        requisitionId: undefined,
        requiredWorkId: item.id,
        start: item.startDate
          ? new Date(item.startDate).toISOString()
          : new Date().toISOString(),
        end: item.endDate
          ? new Date(item.endDate).toISOString()
          : new Date().toISOString(),
        createdAt: undefined,
        comment: item.comment ?? null,
        progress,
        completedAmount: completeAmount,
        totalAmount: item.amount,
        totalPrice: item.amount * (item.unitPrice ?? 0),
        buildingColor: null,
        files: item.files,
        images: item.images,
      };
    },
    [],
  );

  return {
    formatNumber,
    calculateProgress,
    getProgressColor,
    getCellBgColor,
    getTextColor,
    calculateCompletePercentage,
    calculateProgressPercentage,
    calculateRestPercentage,
    transformDetailToBoardWorkItem,
    createPartialBoardWorkItem,
  };
}
