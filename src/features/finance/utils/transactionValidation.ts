import type { TransactionItem } from "../types/index";

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export const validateTransaction = (
  transaction: Partial<TransactionItem>
): ValidationResult => {
  if (!transaction.type) {
    return {
      isValid: false,
      error: "Turi majburiy",
    };
  }

  if (!transaction.date) {
    return {
      isValid: false,
      error: "Sana majburiy",
    };
  }

  if (!transaction.amount || Number(transaction.amount) <= 0) {
    return {
      isValid: false,
      error: "Summa musbat son bo'lishi kerak",
    };
  }

  if (!transaction.moneyTypeId) {
    return {
      isValid: false,
      error: "Valyuta tanlanishi shart",
    };
  }

  if (!transaction.tags || transaction.tags.length === 0) {
    return {
      isValid: false,
      error: "Tag kiritilishi shart",
    };
  }

  return { isValid: true };
};

