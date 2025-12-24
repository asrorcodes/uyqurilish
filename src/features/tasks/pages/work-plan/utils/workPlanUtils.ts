import type { WorkItem } from "../types/workPlan";

export interface TableWorkItem extends WorkItem {
  isFavorite?: boolean;
  isModified?: boolean;
  usedAmount?: number | null;
}

export const parseNumericValue = (val: any): number => {
  if (val === "" || val === null || typeof val === "undefined") return 0;
  const num = Number(val);
  return Number.isFinite(num) ? num : 0;
};

export const applyFieldUpdateWithTotal = (
  item: TableWorkItem,
  field: keyof TableWorkItem,
  value: any
): TableWorkItem => {
  let updated: TableWorkItem = { ...item, [field]: value, isModified: true };

  if (field === "amount" || field === "unitPrice") {
    const amount = field === "amount" ? parseNumericValue(value) : parseNumericValue(updated.amount);
    const unitPrice = field === "unitPrice" ? parseNumericValue(value) : parseNumericValue(updated.unitPrice);
    updated = {
      ...updated,
      amount: field === "amount" ? amount : parseNumericValue(updated.amount),
      unitPrice: field === "unitPrice" ? unitPrice : parseNumericValue(updated.unitPrice),
      total: amount * unitPrice,
    };
  } else if (typeof updated.total === "undefined") {
    const amount = parseNumericValue(updated.amount);
    const unitPrice = parseNumericValue(updated.unitPrice);
    updated = { ...updated, total: amount * unitPrice };
  }

  return updated;
};

