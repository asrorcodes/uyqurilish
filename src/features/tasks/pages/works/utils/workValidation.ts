import type { WorkItem } from "../types/works";

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export const validateWorkItem = (
  work: Partial<WorkItem>,
  _originalWork: WorkItem
): ValidationResult => {
  if (!work.bossName?.trim()) {
    return {
      isValid: false,
      error: "Mas'ul shaxs nomi majburiy",
    };
  }

  if (!work.unitId) {
    return {
      isValid: false,
      error: "Иш бирлигини танланг",
    };
  }

  if (!work.start) {
    return {
      isValid: false,
      error: "Бошланиш санасини киритинг",
    };
  }

  if (!work.end) {
    return {
      isValid: false,
      error: "Тугаш санасини киритинг",
    };
  }

  return { isValid: true };
};

export const validateMoneyAmount = (amount: string): ValidationResult => {
  const amountNum = Number(amount);
  if (!amountNum || amountNum <= 0) {
    return {
      isValid: false,
      error: "Сумма киритинг",
    };
  }
  return { isValid: true };
};

