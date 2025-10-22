import { building } from "@/shared/common/buildingApi";
import type { Building } from "@/types/buildings";
import { useEffect, useState } from "react";

export const useBuildings = () => {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBuildings = async () => {
      try {
        const res = await building();
        setBuildings(res.data);
      } catch (err: any) {
        setError(err.message || "Xatolik yuz berdi");
      } finally {
        setLoading(false);
      }
    };

    fetchBuildings();
  }, []);

  return { buildings, loading, error };
};
