import { useState, useEffect } from "react";

interface FinanceFilters {
  search: string;
  filterType: string | null;
  filterMoneyTypeIds: number[];
  filterBuildingIds: number[];
  filterStatus: string | null;
  filterFrom: string;
  filterTo: string;
  filterTagIds: number[];
}

const STORAGE_KEY = "finance-page-filters";

const getInitialFilters = (): FinanceFilters => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        search: parsed.search || "",
        filterType: parsed.filterType || null,
        filterMoneyTypeIds: Array.isArray(parsed.filterMoneyTypeIds)
          ? parsed.filterMoneyTypeIds.map(Number)
          : parsed.filterMoneyTypeId
            ? [Number(parsed.filterMoneyTypeId)]
            : [],
        filterBuildingIds: Array.isArray(parsed.filterBuildingIds)
          ? parsed.filterBuildingIds.map(Number)
          : parsed.filterBuildingId
            ? [Number(parsed.filterBuildingId)]
            : [],
        filterStatus: parsed.filterStatus || null,
        filterFrom: parsed.filterFrom || "",
        filterTo: parsed.filterTo || "",
        filterTagIds: Array.isArray(parsed.filterTagIds)
          ? parsed.filterTagIds.map(Number)
          : [],
      };
    }
  } catch (error) {
    console.error("Filterlarni yuklashda xatolik:", error);
  }
  return {
    search: "",
    filterType: null,
    filterMoneyTypeIds: [],
    filterBuildingIds: [],
    filterStatus: null,
    filterFrom: "",
    filterTo: "",
    filterTagIds: [],
  };
};

export const useFinanceFilters = () => {
  const initialFilters = getInitialFilters();
  const [search, setSearch] = useState(initialFilters.search);
  const [filterType, setFilterType] = useState<string | null>(
    initialFilters.filterType,
  );
  const [filterMoneyTypeIds, setFilterMoneyTypeIds] = useState<number[]>(
    initialFilters.filterMoneyTypeIds,
  );
  const [filterBuildingIds, setFilterBuildingIds] = useState<number[]>(
    initialFilters.filterBuildingIds,
  );
  const [filterStatus, setFilterStatus] = useState<string | null>(
    initialFilters.filterStatus,
  );
  const [filterFrom, setFilterFrom] = useState(initialFilters.filterFrom);
  const [filterTo, setFilterTo] = useState(initialFilters.filterTo);
  const [filterTagIds, setFilterTagIds] = useState<number[]>(
    initialFilters.filterTagIds,
  );

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        search,
        filterType,
        filterMoneyTypeIds,
        filterBuildingIds,
        filterStatus,
        filterFrom,
        filterTo,
        filterTagIds,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtersToSave));
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [
    search,
    filterType,
    filterMoneyTypeIds,
    filterBuildingIds,
    filterStatus,
    filterFrom,
    filterTo,
    filterTagIds,
  ]);

  const clearFilters = () => {
    setFilterType(null);
    setFilterMoneyTypeIds([]);
    setFilterBuildingIds([]);
    setFilterStatus(null);
    setFilterFrom("");
    setFilterTo("");
    setFilterTagIds([]);
  };

  const hasActiveFilters = !!(
    filterType ||
    (filterMoneyTypeIds && filterMoneyTypeIds.length > 0) ||
    (filterBuildingIds && filterBuildingIds.length > 0) ||
    filterStatus ||
    filterFrom ||
    filterTo ||
    (filterTagIds && filterTagIds.length > 0)
  );

  return {
    search,
    setSearch,
    filterType,
    setFilterType,
    filterMoneyTypeIds,
    setFilterMoneyTypeIds,
    filterBuildingIds,
    setFilterBuildingIds,
    filterStatus,
    setFilterStatus,
    filterFrom,
    setFilterFrom,
    filterTo,
    setFilterTo,
    filterTagIds,
    setFilterTagIds,
    clearFilters,
    hasActiveFilters,
  };
};
