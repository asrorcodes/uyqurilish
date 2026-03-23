import { useState, useEffect } from "react";

interface InventarTarixiFiltersState {
  search: string;
  filterBuildingIds: number[];
  filterFrom: string;
  filterTo: string;
}

const STORAGE_KEY = "inventar-tarixi-filters";

const getInitialFilters = (): InventarTarixiFiltersState => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const p = JSON.parse(saved);
      return {
        search: p.search || "",
        filterBuildingIds: Array.isArray(p.filterBuildingIds)
          ? p.filterBuildingIds.map(Number)
          : [],
        filterFrom: p.filterFrom || "",
        filterTo: p.filterTo || "",
      };
    }
  } catch (e) {
    console.error("Филтерларни юклашда хатолик:", e);
  }
  return { search: "", filterBuildingIds: [], filterFrom: "", filterTo: "" };
};

export const useInventarTarixiFilters = () => {
  const initial = getInitialFilters();

  const [search, setSearch] = useState(initial.search);
  const [filterBuildingIds, setFilterBuildingIds] = useState<number[]>(
    initial.filterBuildingIds,
  );
  const [filterFrom, setFilterFrom] = useState(initial.filterFrom);
  const [filterTo, setFilterTo] = useState(initial.filterTo);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ search, filterBuildingIds, filterFrom, filterTo }),
      );
    } catch (e) {
      console.error("Филтерларни сақлашда хатолик:", e);
    }
  }, [search, filterBuildingIds, filterFrom, filterTo]);

  const clearFilters = () => {
    setSearch("");
    setFilterBuildingIds([]);
    setFilterFrom("");
    setFilterTo("");
  };

  const hasActiveFilters = !!(
    search ||
    filterBuildingIds.length > 0 ||
    filterFrom ||
    filterTo
  );

  return {
    search,
    setSearch,
    filterBuildingIds,
    setFilterBuildingIds,
    filterFrom,
    setFilterFrom,
    filterTo,
    setFilterTo,
    clearFilters,
    hasActiveFilters,
  };
};
