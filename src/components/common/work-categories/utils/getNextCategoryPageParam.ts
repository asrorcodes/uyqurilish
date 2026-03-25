import type { WorkCategoryResponse } from "@/types/categories";

export function getNextPageParamForWorkCategories(
  lastPage: WorkCategoryResponse,
): number | undefined {
  const items = lastPage.data ?? [];
  const { page, size, total } = lastPage.metadata;
  const pageSize = size ?? 10;
  const currentPage = Number(page ?? 0);
  if (items.length === 0) return undefined;
  if (items.length < pageSize) return undefined;
  const nextPage = currentPage + 1;
  if (typeof total === "number" && total > 0 && nextPage * pageSize >= total) {
    return undefined;
  }
  return nextPage;
}
