import {
  getWorkCategories,
  type WorkCategoryItem,
} from "@/shared/common/categoriesApi";
import { useEffect, useState } from "react";

export const useWorkCategory = () => {
  const [workCategory, setWorkCategory] = useState<WorkCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchWorkCategories = async () => {
      try {
        const res = await getWorkCategories({
          page: 0,
          size: 10,
        });
        setWorkCategory(res.data);
      } catch (err: any) {
        setError(err.message || "Хатолик юз берди");
      } finally {
        setLoading(false);
      }
    };

    fetchWorkCategories();
  }, []);

  return { workCategory, loading, error };
};
