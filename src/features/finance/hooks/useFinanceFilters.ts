import { useState, useEffect } from "react";

interface FinanceFilters {
  search: string;
  filterType: string | null;
  filterMoneyTypeId: number | null;
  filterBuildingId: number | null;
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
        filterMoneyTypeId: parsed.filterMoneyTypeId
          ? Number(parsed.filterMoneyTypeId)
          : null,
        filterBuildingId: parsed.filterBuildingId
          ? Number(parsed.filterBuildingId)
          : null,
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
    filterMoneyTypeId: null,
    filterBuildingId: null,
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
  const [filterMoneyTypeId, setFilterMoneyTypeId] = useState<number | null>(
    initialFilters.filterMoneyTypeId,
  );
  const [filterBuildingId, setFilterBuildingId] = useState<number | null>(
    initialFilters.filterBuildingId,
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
        filterMoneyTypeId,
        filterBuildingId,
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
    filterMoneyTypeId,
    filterBuildingId,
    filterStatus,
    filterFrom,
    filterTo,
    filterTagIds,
  ]);

  const clearFilters = () => {
    setFilterType(null);
    setFilterMoneyTypeId(null);
    setFilterBuildingId(null);
    setFilterStatus(null);
    setFilterFrom("");
    setFilterTo("");
    setFilterTagIds([]);
  };

  const hasActiveFilters = !!(
    filterType ||
    filterMoneyTypeId ||
    filterBuildingId ||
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
    filterMoneyTypeId,
    setFilterMoneyTypeId,
    filterBuildingId,
    setFilterBuildingId,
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
