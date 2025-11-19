import { buildingSectionApi, getBuildingSectionsByBuildingId } from "@/shared/common/buildingSectionApi";
import type { BuildingSection } from "@/types/buildSection";
import { useEffect, useState } from "react";

export const useBuildingSection = (buildingId?: number | null) => {
  const [buildingSection, setBuildingSection] = useState<BuildingSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBuildings = async () => {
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
        setError(err.message || "Xatolik yuz berdi");
        setBuildingSection([]);
      } finally {
        setLoading(false);
      }
    };

    fetchBuildings();
  }, [buildingId]);

  return { buildingSection, loading, error };
};
