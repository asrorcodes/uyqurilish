import { useQuery } from "@tanstack/react-query";
import { getWorkCategories } from "../api";
import { workCategoryQueryKeys } from "../constants";
import type { WorkCategoryItem } from "@/types/categories";

/** Resurs (materiallar va h.k.) filtrlari: bitta so‘rov, ketma-ket sahifalar emas */
const RESOURCE_CATEGORY_PAGE_SIZE = 500;

/**
 * Materiallar / asboblar / texnologiyalar filtrlari va formlar uchun kategoriya ro‘yxati.
 * `getAllWorkCategories` o‘rniga — faqat `page=0` + katta `size` (bir marta yuklash).
 */
export function useWorkCategoriesResourceList() {
  const query = useQuery({
    queryKey: [
      ...workCategoryQueryKeys.root,
      "resourceList",
      RESOURCE_CATEGORY_PAGE_SIZE,
    ] as const,
    queryFn: () =>
      getWorkCategories({ page: 0, size: RESOURCE_CATEGORY_PAGE_SIZE }),
    staleTime: 10 * 60 * 1000,
  });

  const categoriesAll: WorkCategoryItem[] = query.data?.data ?? [];

  return {
    ...query,
    categoriesAll,
  };
}
