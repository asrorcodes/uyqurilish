import { useQuery } from "@tanstack/react-query";
import { buildingsGet } from "@/features/objects/api/buildingApi";
import { employeesGet } from "@/features/employees/api/employeeApi";
import type { BuildingItem } from "@/features/objects/types/building";
import type { EmployeeItem } from "@/features/employees/types";

const REQUEST_MONEY_KEYS = {
  all: ["requestMoney"] as const,
  buildings: () => [...REQUEST_MONEY_KEYS.all, "buildings"] as const,
  staffs: () => [...REQUEST_MONEY_KEYS.all, "staffs"] as const,
};

/** Buildings – bitta so'rov, RequestMoney va MoneyBoardFilters cache'dan foydalanadi */
export function useRequestMoneyBuildings() {
  return useQuery<BuildingItem[]>({
    queryKey: REQUEST_MONEY_KEYS.buildings(),
    queryFn: async () => {
      const res = await buildingsGet({ page: 0, size: 10 });
      return res.data ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });
}

/** Staffs (xodimlar) – bitta so'rov, MoneyBoardFilters filter uchun */
export function useRequestMoneyStaffs(options?: { enabled?: boolean }) {
  return useQuery<EmployeeItem[]>({
    queryKey: REQUEST_MONEY_KEYS.staffs(),
    queryFn: async () => {
      const res = await employeesGet({ page: 0, size: 1000 });
      return res.data ?? [];
    },
    staleTime: 10 * 60 * 1000,
    ...options,
  });
}
