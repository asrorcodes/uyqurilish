import { useState, useCallback, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import type { BoardFilters } from "../types";

const STORAGE_KEY = "board-filters";

const idsEqual = (a?: string[], b?: string[]) => {
  const aa = a ?? [];
  const bb = b ?? [];
  if (aa.length !== bb.length) return false;
  return aa.every((v, i) => v === bb[i]);
};

const filtersEqual = (a: BoardFilters, b: BoardFilters) =>
  (a.search ?? "") === (b.search ?? "") &&
  idsEqual(a.buildingIds, b.buildingIds) &&
  idsEqual(a.buildingSectionIds, b.buildingSectionIds) &&
  idsEqual(a.workCategoryIds, b.workCategoryIds) &&
  idsEqual(a.categoryIds, b.categoryIds) &&
  idsEqual(a.bossId, b.bossId) &&
  (a.startDate ?? null) === (b.startDate ?? null) &&
  (a.endDate ?? null) === (b.endDate ?? null);

/**
 * Доска фильтрлари: стейт ва localStorage синхронизацияси.
 * Саҳифа очилганда localStorage дан ўқилади, ўзгарганда ёзилади.
 * Агар URL да ?buildingId=X бўлса, у localStorage дан устун туради.
 */
export function useBoardFiltersState() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<BoardFilters>({});

  useEffect(() => {
    if (typeof window === "undefined") return;

    // URL dan buildingId o'qiymiz
    const urlBuildingId = searchParams.get("buildingId");

    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      const parsed: BoardFilters = stored
        ? (JSON.parse(stored) as BoardFilters)
        : {};

      if (urlBuildingId) {
        // URL parametri bor — shu obyektni filterlarga qo'shamiz
        setFilters({ ...parsed, buildingIds: [urlBuildingId] });
        // URL parametrini tozalaymiz (faqat bir marta ishlashi uchun)
        setSearchParams({}, { replace: true });
      } else {
        setFilters(parsed);
      }
    } catch (error) {
      console.error("Error reading board filters from localStorage:", error);
      if (urlBuildingId) {
        setFilters({ buildingIds: [urlBuildingId] });
        setSearchParams({}, { replace: true });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const hasFilters = Object.keys(filters).length > 0;
      if (hasFilters) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      console.error("Error saving board filters to localStorage:", error);
    }
  }, [filters]);

  const handleFiltersChange = useCallback((nextFilters: BoardFilters) => {
    setFilters((prev) => (filtersEqual(prev, nextFilters) ? prev : nextFilters));
  }, []);

  return { filters, setFilters, handleFiltersChange };
}
