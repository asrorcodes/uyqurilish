import { categories } from "@/shared/common/categoriesApi";
import type { Categories } from "@/types/categories";
import { useEffect, useState } from "react";

export const useCategories = () => {
  const [categoriesAll, setCategoriesAll] = useState<Categories[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBuildings = async () => {
      try {
        const res = await categories();
        setCategoriesAll(res.data);
      } catch (err: any) {
        setError(err.message || "Xatolik yuz berdi");
      } finally {
        setLoading(false);
      }
    };

    fetchBuildings();
  }, []);

  return { categoriesAll, loading, error };
};
