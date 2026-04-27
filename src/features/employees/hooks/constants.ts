import type { EmployeesParams } from "../api/employeeApi";

export const EMPLOYEES_CACHE_STALE_TIME = 5 * 60 * 1000;
export const EMPLOYEES_CACHE_GC_TIME = 10 * 60 * 1000;

export const employeesKeys = {
  all: ["employees-infinite"] as const,
  list: (params: Omit<EmployeesParams, "page">) =>
    [
      ...employeesKeys.all,
      params.size ?? 10,
      params.search ?? "",
      params.status ?? "",
      params.buildingId ?? "",
      params.role ?? "",
      JSON.stringify(params.sorts ?? []),
    ] as const,
};

export const employeeMoneyTypesKeys = {
  all: ["moneyTypes"] as const,
};
