/**
 * Har bir obyekt (building) uchun bo'limlar sonini yuklaydi.
 * buildings o'zgarganda barcha building id lar uchun getBuildingSectionsByBuildingId chaqiriladi.
 */
import { useState, useEffect } from 'react';
import { getBuildingSectionsByBuildingId } from '@/shared/common/buildingSectionApi';
import type { BuildingItem } from '../types/building';

export const useBuildingSectionsCounts = (
  buildings: BuildingItem[]
): Record<number, number> => {
  const [sectionsCounts, setSectionsCounts] = useState<Record<number, number>>({});

  useEffect(() => {
    if (buildings.length === 0) {
      setSectionsCounts({});
      return;
    }

    const load = async () => {
      const counts: Record<number, number> = {};
      await Promise.all(
        buildings.map(async (building) => {
          try {
            const res = await getBuildingSectionsByBuildingId(building.id, 0, 1);
            counts[building.id] = res.metadata?.total ?? 0;
          } catch {
            counts[building.id] = 0;
          }
        })
      );
      setSectionsCounts(counts);
    };

    load();
  }, [buildings]);

  return sectionsCounts;
};
