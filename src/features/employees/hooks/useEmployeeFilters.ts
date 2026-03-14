import { useState, useEffect } from "react";

const STORAGE_KEY = "employees-page-filters";

interface EmployeeFilters {
  searchText: string;
  filterStatus: string | null;
  filterBuildingId: number | null;
  filterRole: string | null;
}

const getInitialFilters = (): EmployeeFilters => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        searchText: parsed.searchText || "",
        filterStatus: parsed.filterStatus || null,
        filterBuildingId: parsed.filterBuildingId
          ? Number(parsed.filterBuildingId)
          : null,
        filterRole: parsed.filterRole || null,
      };
    }
  } catch (error) {
    console.error("Filterlarni yuklashda xatolik:", error);
  }
  return {
    searchText: "",
    filterStatus: null,
    filterBuildingId: null,
    filterRole: null,
  };
};

export const useEmployeeFilters = () => {
  const initialFilters = getInitialFilters();
  const [searchText, setSearchText] = useState(initialFilters.searchText);
  const [filterStatus, setFilterStatus] = useState<string | null>(
    initialFilters.filterStatus,
  );
  const [filterBuildingId, setFilterBuildingId] = useState<number | null>(
    initialFilters.filterBuildingId,
  );
  const [filterRole, setFilterRole] = useState<string | null>(
    initialFilters.filterRole,
  );

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        searchText,
        filterStatus,
        filterBuildingId,
        filterRole,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtersToSave));
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [searchText, filterStatus, filterBuildingId, filterRole]);

  const clearFilters = () => {
    setSearchText("");
    setFilterStatus(null);
    setFilterBuildingId(null);
    setFilterRole(null);
  };

  const hasActiveFilters = !!(
    filterStatus ||
    filterBuildingId ||
    filterRole ||
    searchText.trim()
  );

  return {
    searchText,
    setSearchText,
    filterStatus,
    setFilterStatus,
    filterBuildingId,
    setFilterBuildingId,
    filterRole,
    setFilterRole,
    clearFilters,
    hasActiveFilters,
  };
};
