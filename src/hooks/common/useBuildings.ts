import { useQuery } from "@tanstack/react-query";
import { building } from "@/shared/common/buildingApi";
import type { Building } from "@/types/buildings";

const BUILDINGS_QUERY_KEY = ["pto", "buildings"] as const;

/** React Query – bitta so'rov, cache (/pto/buildings?page=0&size=10) */
export const useBuildingsQuery = () => {
  return useQuery<Building[]>({
    queryKey: BUILDINGS_QUERY_KEY,
    queryFn: async () => {
      const res = await building(10);
      return res.data ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });
};

/** useBuildingsQuery orqali – backward compatible */
export const useBuildings = () => {
  const { data: buildings = [], isLoading: loading, error: queryError } = useBuildingsQuery();
  return {
    buildings,
    loading,
    error: queryError ? (queryError as Error)?.message ?? "Xatolik yuz berdi" : null,
  };
};
