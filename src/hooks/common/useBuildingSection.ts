import { buildingSectionApi } from "@/shared/common/buildingSectionApi";
import type { BuildingSection } from "@/types/buildSection";
import { useEffect, useState } from "react";

export const useBuildingSection = () => {
  const [buildingSection, setBuildingSection] = useState<BuildingSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBuildings = async () => {
      try {
        const res = await buildingSectionApi();
        setBuildingSection(res.data);
      } catch (err: any) {
        setError(err.message || "Xatolik yuz berdi");
      } finally {
        setLoading(false);
      }
    };

    fetchBuildings();
  }, []);

  return { buildingSection, loading, error };
};
