import { useQuery } from "@tanstack/react-query";
import { buildingsGet } from "@/features/objects/api/buildingApi";
import { getBrigadirs } from "../../work-plan/api/workplanApi";
import { units } from "@/shared/common/unitsApi";
import type { BuildingItem } from "@/features/employees/types";
import { getBuildingsForWarehouseman } from "../api/boardApi";

// Query keys
export const boardFilterKeys = {
  all: ["boardFilters"] as const,
  buildings: () => [...boardFilterKeys.all, "buildings"] as const,
  categories: () => [...boardFilterKeys.all, "categories"] as const,
  brigadirs: () => [...boardFilterKeys.all, "brigadirs"] as const,
  units: () => [...boardFilterKeys.all, "units"] as const,
};

// Buildings hook – WAREHOUSEMAN da /buildings, бошқа rollarda /pto/buildings
export const useBuildings = (forWarehouseman?: boolean) => {
  return useQuery<BuildingItem[]>({
    queryKey: [
      ...boardFilterKeys.buildings(),
      forWarehouseman ? "warehouseman" : "default",
    ],
    queryFn: async () => {
      if (forWarehouseman) {
        const res = await getBuildingsForWarehouseman();
        return res.data ?? [];
      }
      const res = await buildingsGet({ page: 0, size: 10 });
      return res.data;
    },
    staleTime: 10 * 60 * 1000, // 10 minut - buildings kam o'zgaradi
  });
};

// Brigadirs hook – WAREHOUSEMAN da /hr/staffs/selections?role=WAREHOUSEMAN, бошқа rollarda /me/staffs?role=CHIEF
export const useBrigadirsQuery = (
  requiredWorkId?: number,
  forWarehouseman?: boolean,
) => {
  return useQuery({
    queryKey: [
      ...boardFilterKeys.brigadirs(),
      requiredWorkId,
      forWarehouseman ? "warehouseman" : "default",
    ],
    queryFn: async () => {
      const list = await getBrigadirs(requiredWorkId);
      return Array.isArray(list) ? list : [];
    },
    staleTime: 5 * 60 * 1000, // 5 minut
  });
};

// Units hook – board modallarida bitta so'rov (React Query cache)
export const useUnitsQuery = (type?: string) => {
  return useQuery({
    queryKey: [...boardFilterKeys.units(), type],
    queryFn: async () => {
      const res = await units(1000, type);
      return res.data ?? [];
    },
    staleTime: 10 * 60 * 1000, // 10 minut
  });
};
