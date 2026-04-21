import { units } from "@/shared/common/unitsApi";
import { useEffect, useState } from "react";

export const useUnits = (type?: string) => {
  const [unit, setUnit] = useState<
    { id: number; name: string; code: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        const res = await units(1000, type);
        setUnit(res.data);
      } catch (err: any) {
        setError(err.message || "Хатолик юз берди");
      } finally {
        setLoading(false);
      }
    };

    fetchUnits();
  }, [type]);

  return { unit, loading, error };
};
