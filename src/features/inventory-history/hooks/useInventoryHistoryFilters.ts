import { useState, useEffect } from "react";

interface InventoryHistoryFiltersState {
  search: string;
  filterBuildingIds: number[];
  filterCounterPartyIds: number[];
  filterFrom: string;
  filterTo: string;
}

const STORAGE_KEY = "inventory-history-filters";

const getInitialFilters = (): InventoryHistoryFiltersState => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const p = JSON.parse(saved);
      return {
        search: p.search || "",
        filterBuildingIds: Array.isArray(p.filterBuildingIds)
          ? p.filterBuildingIds.map(Number)
          : [],
        filterCounterPartyIds: Array.isArray(p.filterCounterPartyIds)
          ? p.filterCounterPartyIds.map(Number)
          : [],
        filterFrom: p.filterFrom || "",
        filterTo: p.filterTo || "",
      };
    }
  } catch (e) {
    console.error("Филтерларни юклашда хатолик:", e);
  }
  return {
    search: "",
    filterBuildingIds: [],
    filterCounterPartyIds: [],
    filterFrom: "",
    filterTo: "",
  };
};

export const useInventoryHistoryFilters = () => {
  const initial = getInitialFilters();

  const [search, setSearch] = useState(initial.search);
  const [filterBuildingIds, setFilterBuildingIds] = useState<number[]>(
    initial.filterBuildingIds,
  );
  const [filterCounterPartyIds, setFilterCounterPartyIds] = useState<number[]>(
    initial.filterCounterPartyIds,
  );
  const [filterFrom, setFilterFrom] = useState(initial.filterFrom);
  const [filterTo, setFilterTo] = useState(initial.filterTo);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          search,
          filterBuildingIds,
          filterCounterPartyIds,
          filterFrom,
          filterTo,
        }),
      );
    } catch (e) {
      console.error("Филтерларни сақлашда хатолик:", e);
    }
  }, [search, filterBuildingIds, filterCounterPartyIds, filterFrom, filterTo]);

  const clearFilters = () => {
    setSearch("");
    setFilterBuildingIds([]);
    setFilterCounterPartyIds([]);
    setFilterFrom("");
    setFilterTo("");
  };

  const hasActiveFilters = !!(
    search ||
    filterBuildingIds.length > 0 ||
    filterCounterPartyIds.length > 0 ||
    filterFrom ||
    filterTo
  );

  return {
    search,
    setSearch,
    filterBuildingIds,
    setFilterBuildingIds,
    filterCounterPartyIds,
    setFilterCounterPartyIds,
    filterFrom,
    setFilterFrom,
    filterTo,
    setFilterTo,
    clearFilters,
    hasActiveFilters,
  };
};
