import {
  buildingSectionApi,
  getBuildingSectionsByBuildingId,
} from "@/shared/common/buildingSectionApi";
import type { BuildingSection } from "@/types/buildSection";
import { useCallback, useEffect, useState } from "react";

export const useBuildingSection = (buildingId?: number | null) => {
  const [buildingSection, setBuildingSection] = useState<BuildingSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBuildings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let res;
      if (buildingId) {
        // Agar buildingId bo'lsa, faqat shu obyektga tegishli bo'limlarni olish
        res = await getBuildingSectionsByBuildingId(buildingId);
      } else {
        // Agar buildingId bo'lmasa, barcha bo'limlarni olish
        res = await buildingSectionApi();
      }
      setBuildingSection(res.data);
    } catch (err: any) {
      setError(err.message || "Хатолик юз берди");
      setBuildingSection([]);
    } finally {
      setLoading(false);
    }
  }, [buildingId]);

  useEffect(() => {
    fetchBuildings();
  }, [fetchBuildings]);

  return { buildingSection, loading, error, refetch: fetchBuildings };
};
