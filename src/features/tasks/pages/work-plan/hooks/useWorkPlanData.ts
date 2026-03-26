import { useEffect, useState, useCallback } from "react";
import type { WorkItem } from "../types/workPlan";
import type { TableWorkItem } from "../utils/workPlanUtils";
import { parseNumericValue } from "../utils/workPlanUtils";

interface UseWorkPlanDataProps {
  works: WorkItem[] | null;
  getResources: (id: number, start: string, end: string) => Promise<WorkItem[]>;
  start: string;
  end: string;
}

function normalizeWorkRow(work: WorkItem): TableWorkItem {
  const normalizedChildren = work.children?.map((child) => ({
    ...child,
    total:
      typeof child.total === "number" && !Number.isNaN(child.total)
        ? child.total
        : parseNumericValue(child.amount) * parseNumericValue(child.unitPrice),
    isFavorite: child.isFavorite ?? false,
    isModified: child.isModified ?? false,
  }));

  return {
    ...work,
    total:
      typeof work.total === "number" && !Number.isNaN(work.total)
        ? work.total
        : parseNumericValue(work.amount) * parseNumericValue(work.unitPrice),
    children: normalizedChildren,
    isFavorite: false,
    isModified: false,
  };
}

export function useWorkPlanData({
  works,
  getResources,
  start,
  end,
}: UseWorkPlanDataProps) {
  const [data, setData] = useState<TableWorkItem[]>([]);

  // Normalize + infinite scroll: mavjud qatorlarda yuklangan bolalarni saqlash
  useEffect(() => {
    if (!works) return;

    setData((prev) => {
      const prevById = new Map(prev.map((r) => [r.id, r]));
      return works.map((work) => {
        const normalized = normalizeWorkRow(work);
        const old = prevById.get(work.id);
        if (!old) return normalized;

        const serverHasChildren =
          normalized.children != null && normalized.children.length > 0;
        const oldHasChildren = old.children != null && old.children.length > 0;

        const children = serverHasChildren
          ? normalized.children!
          : oldHasChildren
            ? old.children!
            : [];

        return {
          ...normalized,
          children,
          isFavorite: old.isFavorite,
          isModified: old.isModified,
        };
      });
    });
  }, [works]);

  const loadChildren = useCallback(
    async (parentId: number | string) => {
      const numId =
        typeof parentId === "string" ? parseInt(parentId, 10) : parentId;
      try {
        const children = await getResources(numId, start, end);
        setData((prev) =>
          prev.map((item) => {
            if (item.id === parentId || item.id === numId) {
              return { ...item, children: children || [] };
            }
            return item;
          }),
        );
      } catch (error) {
        console.error("loadChildren error:", error);
      }
    },
    [getResources, start, end],
  );

  return {
    data,
    setData,
    loadChildren,
  };
}
