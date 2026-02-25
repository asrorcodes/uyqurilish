import { useState, useCallback, useEffect } from "react";
import type { BoardFilters } from "../types";

const STORAGE_KEY = "board-filters";

/**
 * Доска фильтрлари: стейт ва localStorage синхронизацияси.
 * Саҳифа очилганда localStorage дан ўқилади, ўзгарганда ёзилади.
 */
export function useBoardFiltersState() {
  const [filters, setFilters] = useState<BoardFilters>({});

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as BoardFilters;
        setFilters(parsed);
      }
    } catch (error) {
      console.error("Error reading board filters from localStorage:", error);
    }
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
    setFilters(nextFilters);
  }, []);

  return { filters, setFilters, handleFiltersChange };
}
