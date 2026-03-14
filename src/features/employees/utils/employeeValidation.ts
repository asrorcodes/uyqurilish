import type {
  EmployeeItem,
  EmployeeCreateRequest,
  EmployeeUpdateRequest,
} from "../types/index";
import { getBackendRoleName } from "./employeeUtils";

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Employee ma'lumotlarini validatsiya qilish
 */
export const validateEmployee = (
  data: Partial<EmployeeItem>,
  isNew: boolean = false,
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
  data: Partial<EmployeeItem>,
): EmployeeCreateRequest => {
  return {
    fullName: data.fullName!,
    phoneNumber: data.phoneNumber!,
    password: data.password!,
    buildingIds: data.buildingIds || [],
    salary: data.salary || 0,
    moneyTypeId: data.moneyTypeId || 1,
    jobTitle: data.jobTitle || "",
    roles: (data.roles || []).map((r) => ({
      ...r,
      name: getBackendRoleName(r.name),
    })),
    comment: data.comment || null,
  };
};

/**
 * Update request'ni tayyorlash
 */
export const prepareUpdateRequest = (
  data: Partial<EmployeeItem>,
  editedData: Partial<EmployeeItem>,
): EmployeeUpdateRequest => {
  //   const buildingIds: number[] =
  //     editedData.buildings && editedData.buildings.length > 0
  //       ? editedData.buildings.map((b) => b.id)
  //       : editedData.buildingIds && editedData.buildingIds.length > 0
  //       ? editedData.buildingIds
  //       : data.buildings && data.buildings.length > 0
  //       ? data.buildings.map((b) => b.id)
  //       : data.buildingIds || [];

  return {
    fullName: data.fullName!,
    phoneNumber: data.phoneNumber!,
    buildingIds: data.buildingIds || [],
    salary: data.salary ?? null,
    moneyTypeId: data.moneyTypeId ?? 1,
    jobTitle: data.jobTitle ?? "",
    roles: (data.roles || []).map((r) => ({
      ...r,
      name: getBackendRoleName(r.name),
    })),
    comment: data.comment ?? null,
    ...(editedData.password?.trim() && {
      password: editedData.password,
    }),
    ...(editedData.status &&
      ["ACTIVE", "DISABLED", "DELETED"].includes(editedData.status) && {
        status: editedData.status as "ACTIVE" | "DISABLED" | "DELETED",
      }),
  };
};
