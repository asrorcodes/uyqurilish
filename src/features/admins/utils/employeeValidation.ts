import type { AdminItem, AdminCreateRequest, AdminUpdateRequest } from "../types/index";

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Admin ma'lumotlarini validatsiya qilish
 */
export const validateAdmin = (
  data: Partial<AdminItem>,
  isNew: boolean = false
): ValidationResult => {
  if (!data.fullName?.trim()) {
    return { isValid: false, error: "F.I.O majburiy" };
  }

  if (!data.phoneNumber?.trim()) {
    return { isValid: false, error: "Telefon raqam majburiy" };
  }

  if (!/^\+998\d{9}$/.test(data.phoneNumber)) {
    return { isValid: false, error: "Telefon raqam formati: +998XXXXXXXXX" };
  }

  if (!data.roles || data.roles.length === 0) {
    return { isValid: false, error: "Kamida bitta rol tanlang" };
  }

  if (isNew && !data.password?.trim()) {
    return { isValid: false, error: "Yangi xodim uchun parol majburiy" };
  }

  return { isValid: true };
};

/**
 * Create request'ni tayyorlash
 */
export const prepareCreateRequest = (
  data: Partial<AdminItem>
): AdminCreateRequest => {
  return {
    id: data.id!,
    fullName: data.fullName!,
    phoneNumber: data.phoneNumber!,
    password: data.password!,
    buildingIds: data.buildingIds || [],
    salary: data.salary || 0,
    moneyTypeId: data.moneyTypeId || 1,
    jobTitle: data.jobTitle || "",
    roles: data.roles!,
    comment: data.comment || null,
    orgId: data.organizationId!
  };
};

/**
 * Update request'ni tayyorlash
 */
export const prepareUpdateRequest = (
  data: Partial<AdminItem>,
  editedData: Partial<AdminItem>
): AdminUpdateRequest => {
  return {
    fullName: data.fullName!,
    phoneNumber: data.phoneNumber!,
    buildingIds: data.buildingIds || [],
    salary: data.salary || 0,
    moneyTypeId: data.moneyTypeId || 1,
    jobTitle: data.jobTitle || "",
    roles: data.roles!,
    comment: data.comment || null,
    ...(editedData.password &&
      editedData.password.trim() && { password: editedData.password }),
    ...(editedData.status &&
      (editedData.status === "ACTIVE" || editedData.status === "DISABLED" || editedData.status === "DELETED") &&
      { status: editedData.status as "ACTIVE" | "DISABLED" | "DELETED" }),
  };
};

