import { useEffect, useState } from "react";
import { getAllWorkCategories } from "../api";
import type { WorkCategoryItem } from "@/types/categories";

/**
 * Barcha kategoriyalarni ketma-ket sahifalar bilan yuklaydi (getAllWorkCategories).
 */
export function useWorkCategoriesAll() {
  const [categoriesAll, setCategoriesAll] = useState<WorkCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const res = await getAllWorkCategories();
        setCategoriesAll(res);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Хатолик юз берди";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    void fetchAll();
  }, []);

  return { categoriesAll, loading, error };
}
