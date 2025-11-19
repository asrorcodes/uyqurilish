import { useEffect } from 'react';

export const useResourceEstimateBuildingSelection = (
  buildings: Array<{ id: number; name: string }>,
  buildingId: string | null,
  setBuildingId: (id: string | null) => void,
  storageKey: string = 'resource-estimates-selected-building-id'
) => {
  useEffect(() => {
    // Faqat localStorage'dan o'qish, avto tanlash yo'q
    if (buildings.length > 0 && buildingId === null) {
      const savedBuildingId = localStorage.getItem(storageKey);
      if (savedBuildingId) {
        const buildingExists = buildings.some(
          (b) => String(b.id) === savedBuildingId
        );
        if (buildingExists) {
          setBuildingId(savedBuildingId);
        }
      }
    }
  }, [buildings, buildingId, setBuildingId, storageKey]);
};
