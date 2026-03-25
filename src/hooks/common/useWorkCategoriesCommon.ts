import {
  useWorkCategoriesAll,
  useWorkCategoriesInfiniteQuery,
} from "@/components/common/work-categories";

export const useWorkCategoriesCommon = useWorkCategoriesAll;

export function useWorkCategoriesInfiniteCommon(search?: string) {
  return useWorkCategoriesInfiniteQuery({ search, scope: "global" });
}
