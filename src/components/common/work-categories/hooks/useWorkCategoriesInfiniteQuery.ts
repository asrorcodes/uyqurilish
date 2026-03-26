import { useInfiniteQuery } from "@tanstack/react-query";
import { getWorkCategories } from "../api";
import { workCategoryQueryKeys } from "../constants";
import { getNextPageParamForWorkCategories } from "../utils/getNextCategoryPageParam";
import type { WorkCategoryItem } from "@/types/categories";

export type WorkCategoriesInfiniteScope = "global" | "board";

export interface UseWorkCategoriesInfiniteQueryOptions {
  /** Server qidiruv (odatda debounce qilingan) */
  search?: string;
  /** `global` — umumiy; `board` — kanban filtri uchun alohida cache */
  scope?: WorkCategoriesInfiniteScope;
}

/**
 * Kategoriyalar: sahifalash + server qidiruv (size=10).
 */
export function useWorkCategoriesInfiniteQuery(
  options?: UseWorkCategoriesInfiniteQueryOptions,
) {
  const scope = options?.scope ?? "global";
  const searchKey = options?.search?.trim() ?? "";
  const queryKey =
    scope === "board"
      ? workCategoryQueryKeys.infiniteBoard(searchKey)
      : workCategoryQueryKeys.infiniteGlobal(searchKey);

  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const res = await getWorkCategories({
        page: pageParam,
        search: searchKey || undefined,
      });
      return res;
    },
    getNextPageParam: getNextPageParamForWorkCategories,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  return {
    ...query,
    categories:
      query.data?.pages.flatMap((page) => page.data ?? []) ??
      ([] as WorkCategoryItem[]),
  };
}
