import { workCategories } from "@/shared/common/work-categories";
import { useEffect, useState } from "react";

export const useWorkCategory = () => {
  const [workCategory, setWorkCategory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchWorkCategories = async () => {
      try {
        const res = await workCategories();
        setWorkCategory(res.data);
      } catch (err: any) {
        setError(err.message || "Xatolik yuz berdi");
      } finally {
        setLoading(false);
      }
    };

    fetchWorkCategories();
  }, []);

  return { workCategory, loading, error };
};
