import { units } from "@/shared/common/unitsApi";
import { useEffect, useState } from "react";

export const useUnits = () => {
  const [unit, setUnit] = useState<
    { id: number; name: string; code: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        const res = await units();
        setUnit(res.data);
      } catch (err: any) {
        setError(err.message || "Xatolik yuz berdi");
      } finally {
        setLoading(false);
      }
    };

    fetchUnits();
  }, []);

  return { unit, loading, error };
};
