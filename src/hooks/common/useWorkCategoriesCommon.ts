import { categories } from "@/shared/common/categoriesApi";
import type { WorkCategoryItem } from "@/types/categories";
import { useEffect, useState } from "react";

export const useWorkCategoriesCommon = () => {
  const [categoriesAll, setCategoriesAll] = useState<WorkCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBuildings = async () => {
      try {
        const res = await categories();
        setCategoriesAll(res.data);
      } catch (err: any) {
        setError(err.message || "Хатолик юз берди");
      } finally {
        setLoading(false);
      }
    };

    fetchBuildings();
  }, []);

  return { categoriesAll, loading, error };
};
