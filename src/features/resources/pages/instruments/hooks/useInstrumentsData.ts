/**
 * Instrumentlar ro'yxati – filtrlash, sahifalash (infinite scroll), instrumentsGet.
 * Filter/sort o'zgarganda page 0. observerRef ni jadval pastidagi sentinel div ga ref qilib bering.
 */
import { useState, useCallback, useRef, useEffect } from "react";
import { instrumentsGet } from "../api/instrumentapi";
import type { InstrumentItem } from "../types/instrumentTypes";

const PAGE_SIZE = 20;

export interface UseInstrumentsDataOptions {
  scrollRootRef?: React.RefObject<HTMLDivElement | null>;
}

export const useInstrumentsData = (options: UseInstrumentsDataOptions = {}) => {
  const { scrollRootRef } = options;
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedUnit, setSelectedUnit] = useState<string>("all");
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: "asc" | "desc" }>
  >([]);
  const [allData, setAllData] = useState<InstrumentItem[]>([]);
  const [page, setPage] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const observerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setPage(0);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchPage = useCallback(
    async (pageNum: number) => {
      const res = await instrumentsGet({
        page: pageNum,
        size: PAGE_SIZE,
        search: debouncedSearchQuery.trim() || undefined,
        type: "INSTRUMENT",
        buildingId:
          selectedBuilding !== "all" ? Number(selectedBuilding) : undefined,
        categoryId:
          selectedCategory !== "all" ? Number(selectedCategory) : undefined,
        unitId: selectedUnit !== "all" ? Number(selectedUnit) : undefined,
        sorts: sorts.length > 0 ? sorts : undefined,
      });
      const dataWithId = (res.data || []).map((item) => ({
        ...item,
        id: item.resourceTypeId,
      }));
      const total = res.metadata?.total ?? 0;
      return { items: dataWithId, total };
    },
    [
      debouncedSearchQuery,
      selectedBuilding,
      selectedCategory,
      selectedUnit,
      sorts,
    ],
  );

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (page === 0) {
        setLoading(true);
        setLoadingMore(false);
      } else {
        setLoadingMore(true);
      }
      try {
        const { items, total } = await fetchPage(page);
        if (cancelled) return;
        setTotalCount(total);
        if (page === 0) {
          setAllData(items);
          setHasMore(items.length < total);
          setLoading(false);
        } else {
          setAllData((prev) => {
            const merged = [...prev, ...items];
            setHasMore(merged.length < total);
            return merged;
          });
          setLoadingMore(false);
        }
      } catch (e: any) {
        if (e?.name === "CanceledError" || e?.name === "AbortError") return;
        if (page === 0) {
          setAllData([]);
          setHasMore(false);
          setLoading(false);
        } else {
          setLoadingMore(false);
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [page, fetchPage, refreshKey]);

  useEffect(() => {
    const el = observerRef.current;
    const root = scrollRootRef?.current ?? null;
    if (!el || !hasMore || loading || loadingMore) return;
    if (scrollRootRef && !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loading && !loadingMore) {
          setPage((p) => p + 1);
        }
      },
      { root, rootMargin: "100px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.unobserve(el);
  }, [hasMore, loading, loadingMore, allData.length, scrollRootRef]);

  const refetch = useCallback(() => {
    setPage((prev) => {
      if (prev === 0) {
        setRefreshKey((k) => k + 1);
      }
      return 0;
    });
  }, []);

  const handleBuildingChange = useCallback((value: string) => {
    setSelectedBuilding(value);
    setPage(0);
  }, []);

  const handleCategoryChange = useCallback((value: string) => {
    setSelectedCategory(value);
    setPage(0);
  }, []);

  const handleUnitChange = useCallback((value: string) => {
    setSelectedUnit(value);
    setPage(0);
  }, []);

  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: "asc" | "desc" }>) => {
      setSorts(newSorts);
      setPage(0);
    },
    [],
  );

  return {
    searchQuery,
    setSearchQuery,
    selectedBuilding,
    selectedCategory,
    selectedUnit,
    sorts,
    setSorts,
    allData,
    loading,
    loadingMore,
    hasMore,
    totalCount,
    observerRef,
    refetch,
    handleBuildingChange,
    handleCategoryChange,
    handleUnitChange,
    handleSortChange,
  };
};
