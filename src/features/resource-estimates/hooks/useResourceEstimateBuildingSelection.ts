import { useEffect } from 'react';

export const useResourceEstimateBuildingSelection = (
  buildings: Array<{ id: number; name: string }>,
  buildingId: string | null,
  setBuildingId: (id: string | null) => void
) => {
  useEffect(() => {
    if (buildings.length > 0 && buildingId === null) {
      const savedBuildingId = localStorage.getItem(
        'resource-estimates-selected-building-id'
      );
      if (savedBuildingId) {
        const buildingExists = buildings.some(
          (b) => String(b.id) === savedBuildingId
        );
        if (buildingExists) {
          setBuildingId(savedBuildingId);
          return;
        }
      }
      setBuildingId(String(buildings[0].id));
    }
  }, [buildings, buildingId, setBuildingId]);
};

