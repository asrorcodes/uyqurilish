import { useState, useEffect } from "react";

interface FinanceFilters {
  search: string;
  filterType: string | null;
  filterMoneyTypeId: number | null;
  filterBuildingId: number | null;
  filterUserId: number | null;
  filterStatus: string | null;
  filterFrom: string;
  filterTo: string;
  filterTagId: number | null;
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
        filterUserId: parsed.filterUserId ? Number(parsed.filterUserId) : null,
        filterStatus: parsed.filterStatus || null,
        filterFrom: parsed.filterFrom || "",
        filterTo: parsed.filterTo || "",
        filterTagId: parsed.filterTagId ? Number(parsed.filterTagId) : null,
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
    filterUserId: null,
    filterStatus: null,
    filterFrom: "",
    filterTo: "",
    filterTagId: null,
  };
};

export const useFinanceFilters = () => {
  const initialFilters = getInitialFilters();
  const [search, setSearch] = useState(initialFilters.search);
  const [filterType, setFilterType] = useState<string | null>(
    initialFilters.filterType
  );
  const [filterMoneyTypeId, setFilterMoneyTypeId] = useState<number | null>(
    initialFilters.filterMoneyTypeId
  );
  const [filterBuildingId, setFilterBuildingId] = useState<number | null>(
    initialFilters.filterBuildingId
  );
  const [filterUserId, setFilterUserId] = useState<number | null>(
    initialFilters.filterUserId
  );
  const [filterStatus, setFilterStatus] = useState<string | null>(
    initialFilters.filterStatus
  );
  const [filterFrom, setFilterFrom] = useState(initialFilters.filterFrom);
  const [filterTo, setFilterTo] = useState(initialFilters.filterTo);
  const [filterTagId, setFilterTagId] = useState<number | null>(
    initialFilters.filterTagId
  );

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        search,
        filterType,
        filterMoneyTypeId,
        filterBuildingId,
        filterUserId,
        filterStatus,
        filterFrom,
        filterTo,
        filterTagId,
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
    filterUserId,
    filterStatus,
    filterFrom,
    filterTo,
    filterTagId,
  ]);

  const clearFilters = () => {
    setFilterType(null);
    setFilterMoneyTypeId(null);
    setFilterBuildingId(null);
    setFilterUserId(null);
    setFilterStatus(null);
    setFilterFrom("");
    setFilterTo("");
    setFilterTagId(null);
  };

  const hasActiveFilters = !!(
    filterType ||
    filterMoneyTypeId ||
    filterBuildingId ||
    filterUserId ||
    filterStatus ||
    filterFrom ||
    filterTo ||
    filterTagId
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
    filterUserId,
    setFilterUserId,
    filterStatus,
    setFilterStatus,
    filterFrom,
    setFilterFrom,
    filterTo,
    setFilterTo,
    filterTagId,
    setFilterTagId,
    clearFilters,
    hasActiveFilters,
  };
};

