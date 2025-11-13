import { useMemo } from "react";

interface UseWorkPlanOptionsProps {
  categoriesAll: any[];
  units: any[];
}

export function useWorkPlanOptions({ categoriesAll, units }: UseWorkPlanOptionsProps) {
  const categoryOptions = useMemo(
    () =>
      categoriesAll.map((cat: any) => ({
        label: cat.name,
        value: cat.name,
      })),
    [categoriesAll]
  );

  const unitOptions = useMemo(
    () =>
      units.map((unit) => ({
        label: unit.name ? `${unit.name} (${unit.code})` : unit.code,
        value: unit.code,
      })),
    [units]
  );

  return {
    categoryOptions,
    unitOptions,
  };
}

