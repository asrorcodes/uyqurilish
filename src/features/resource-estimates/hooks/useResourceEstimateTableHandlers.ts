import { useState, useCallback } from 'react';
import type { ResourceEstimateItem } from '@/features/resource-estimates/types/resourcestimateTypes';

export const useResourceEstimateTableHandlers = (
  resources: ResourceEstimateItem[]
) => {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);

  const handleSelectRow = useCallback(
    (id: number | string) => {
      setSelectedIds((prev) => {
        const exists = prev.includes(Number(id));
        const next = exists
          ? prev.filter((x) => x !== Number(id))
          : [...prev, Number(id)];
        setSelectAll(
          next.length > 0 && next.length === resources.length
        );
        return next;
      });
    },
    // (id: number | string) => {
    //   const numId = Number(id);
    //   setSelectedIds([numId]); // faqat eng oxirgi tanlangan
    //   setSelectAll(numId !== undefined && resources.length === 1); // agar kerak bo‘lsa selectAll yangilash
    // },
    [resources.length]
  );

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        const allIds = resources.map((r) => Number(r.id));
        setSelectedIds(allIds);
        setSelectAll(true);
      } else {
        setSelectedIds([]);
        setSelectAll(false);
      }
    },
    [resources]
  );

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
    setSelectAll(false);
  }, []);

  return {
    selectedIds,
    selectAll,
    handleSelectRow,
    handleSelectAll,
    clearSelection,
    setSelectedIds,
  };
};
