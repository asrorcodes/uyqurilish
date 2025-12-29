import { useEffect, useState, useCallback } from 'react';
import type { WorkItem } from '../types/workPlan';
import type { TableWorkItem } from '../utils/workPlanUtils';
import { parseNumericValue } from '../utils/workPlanUtils';

interface UseWorkPlanDataProps {
  works: WorkItem[] | null;
  getResources: (id: number, start: string, end: string) => Promise<WorkItem[]>;
  start: string;
  end: string;
}

export function useWorkPlanData({
  works,
  getResources,
  start,
  end,
}: UseWorkPlanDataProps) {
  const [data, setData] = useState<TableWorkItem[]>([]);

  // Normalize works data
  useEffect(() => {
    if (works) {
      setData(
        works.map((work) => {
          const normalizedChildren = work.children?.map((child) => ({
            ...child,
            total:
              typeof child.total === 'number' && !Number.isNaN(child.total)
                ? child.total
                : parseNumericValue(child.amount) *
                  parseNumericValue(child.unitPrice),
            isFavorite: child.isFavorite ?? false,
            isModified: child.isModified ?? false,
          }));

          return {
            ...work,
            total:
              typeof work.total === 'number' && !Number.isNaN(work.total)
                ? work.total
                : parseNumericValue(work.amount) *
                  parseNumericValue(work.unitPrice),
            children: normalizedChildren,
            isFavorite: false,
            isModified: false,
          };
        })
      );
    }
  }, [works]);

  // Load children function
  const loadChildren = useCallback(
    async (parentId: number | string) => {
      const numId =
        typeof parentId === 'string' ? parseInt(parentId) : parentId;
      try {
        const children = await getResources(numId, start, end);
        setData((prev) =>
          prev.map((item) => {
            if (item.id === parentId) {
              return { ...item, children: children || [] };
            }
            return item;
          })
        );
      } catch (error) {
        console.error('loadChildren error:', error);
      }
    },
    [getResources]
  );

  return {
    data,
    setData,
    loadChildren,
  };
}
