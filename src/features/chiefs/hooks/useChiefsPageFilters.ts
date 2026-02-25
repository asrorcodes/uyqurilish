/**
 * Brigadirlar sahifasi filterlari: qidiruv, bino, kasb, sana oralig'i.
 */
import { useState, useMemo, useCallback } from "react";

export const useChiefsPageFilters = () => {
  const [searchText, setSearchText] = useState("");
  const [filterBuildingId, setFilterBuildingId] = useState<number[] | null>(
    null,
  );
  const [filterJob, setFilterJob] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const hasActiveFilters = useMemo(
    () =>
      !!searchText.trim() ||
      (!!filterBuildingId && filterBuildingId.length > 0) ||
      filterJob.length > 0 ||
      !!dateFrom ||
      !!dateTo,
    [searchText, filterBuildingId, filterJob, dateFrom, dateTo],
  );

  const clearFilters = useCallback(() => {
    setSearchText("");
    setFilterBuildingId(null);
    setFilterJob([]);
    setDateFrom("");
    setDateTo("");
  }, []);

  return {
    searchText,
    setSearchText,
    filterBuildingId,
    setFilterBuildingId,
    filterJob,
    setFilterJob,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    hasActiveFilters,
    clearFilters,
  };
};
