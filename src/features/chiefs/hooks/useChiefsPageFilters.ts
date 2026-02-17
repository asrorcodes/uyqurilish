/**
 * Brigadirlar sahifasi filterlari: qidiruv, status, bino, sana oralig'i.
 * hasActiveFilters va clearFilters ham qaytariladi.
 */
import { useState, useMemo, useCallback } from 'react';

export const useChiefsPageFilters = () => {
  const [searchText, setSearchText] = useState('');
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [filterBuildingId, setFilterBuildingId] = useState<number[] | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const hasActiveFilters = useMemo(
    () =>
      !!searchText.trim() ||
      (!!filterBuildingId && filterBuildingId.length > 0) ||
      !!filterStatus ||
      !!dateFrom ||
      !!dateTo,
    [searchText, filterStatus, filterBuildingId, dateFrom, dateTo]
  );

  const clearFilters = useCallback(() => {
    setSearchText('');
    setFilterBuildingId(null);
    setFilterStatus(null);
    setDateFrom('');
    setDateTo('');
  }, []);

  return {
    searchText,
    setSearchText,
    filterStatus,
    setFilterStatus,
    filterBuildingId,
    setFilterBuildingId,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    hasActiveFilters,
    clearFilters,
  };
};
