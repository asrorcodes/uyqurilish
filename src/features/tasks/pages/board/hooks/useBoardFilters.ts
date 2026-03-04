import { useQuery } from '@tanstack/react-query';
import { buildingsGet } from '@/features/objects/api/buildingApi';
import { workCategoriesGet } from '@/features/tasks/pages/work-categories/api/workCategoryApi';
import { getBrigadirs } from '../../work-plan/api/workplanApi';
import { units } from '@/shared/common/unitsApi';
import type { BuildingItem } from '@/features/employees/types';
import type { WorkCategoryItem } from '../../work-categories/types/workCategory';
import {
  getBuildingsForWarehouseman,
  getStaffSelectionsForWarehouseman,
} from '../api/boardApi';

// Query keys
export const boardFilterKeys = {
  all: ['boardFilters'] as const,
  buildings: () => [...boardFilterKeys.all, 'buildings'] as const,
  categories: () => [...boardFilterKeys.all, 'categories'] as const,
  brigadirs: () => [...boardFilterKeys.all, 'brigadirs'] as const,
  units: () => [...boardFilterKeys.all, 'units'] as const,
};

// Buildings hook – WAREHOUSEMAN da /buildings, бошқа rollarda /pto/buildings
export const useBuildings = (forWarehouseman?: boolean) => {
  return useQuery<BuildingItem[]>({
    queryKey: [...boardFilterKeys.buildings(), forWarehouseman ? 'warehouseman' : 'default'],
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

// Categories hook
export const useWorkCategories = () => {
  return useQuery<WorkCategoryItem[]>({
    queryKey: boardFilterKeys.categories(),
    queryFn: async () => {
      const res = await workCategoriesGet({ page: 0, size: 1000 });
      return res.data;
    },
    staleTime: 10 * 60 * 1000, // 10 minut - categories kam o'zgaradi
  });
};

// Brigadirs hook – WAREHOUSEMAN da /hr/staffs/selections?role=WAREHOUSEMAN, бошқа rollarda /me/staffs?role=CHIEF
export const useBrigadirsQuery = (requiredWorkId?: number, forWarehouseman?: boolean) => {
  return useQuery({
    queryKey: [...boardFilterKeys.brigadirs(), requiredWorkId, forWarehouseman ? 'warehouseman' : 'default'],
    queryFn: async () => {
      if (forWarehouseman) {
        const res = await getStaffSelectionsForWarehouseman({ page: 0, size: 100 });
        return res.data ?? [];
      }
      const res = await getBrigadirs(requiredWorkId);
      return res.data || [];
    },
    staleTime: 5 * 60 * 1000, // 5 minut
  });
};

// Units hook – board modallarida bitta so'rov (React Query cache)
export const useUnitsQuery = () => {
  return useQuery({
    queryKey: boardFilterKeys.units(),
    queryFn: async () => {
      const res = await units(10);
      return res.data ?? [];
    },
    staleTime: 10 * 60 * 1000, // 10 minut
  });
};

