import { useState, useCallback, useRef, useEffect } from "react";
import { materialsGet } from "../api/materialApi";
import type { MaterialItem } from "../types/material";

const PAGE_SIZE = 20;

export interface UseMaterialsDataOptions {
  /** Scroll qilinadigan konteyner (jadval wrapper). Berilmasa viewport ishlatiladi. */
  scrollRootRef?: React.RefObject<HTMLDivElement | null>;
}

export const useMaterialsData = (options: UseMaterialsDataOptions = {}) => {
  const { scrollRootRef } = options;
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedUnit, setSelectedUnit] = useState<string>("all");
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: "asc" | "desc" }>
  >([]);
  const [allData, setAllData] = useState<MaterialItem[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const observerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setPage(0);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchPage = useCallback(
    async (pageNum: number, signal?: AbortSignal) => {
      const res = await materialsGet(
        {
          page: pageNum,
          size: PAGE_SIZE,
          search: debouncedSearchQuery.trim() || undefined,
          type: "MATERIAL",
          sourceId:
            selectedBuilding !== "all" ? Number(selectedBuilding) : undefined,
          workCategoryId:
            selectedCategory !== "all" ? Number(selectedCategory) : undefined,
          unitId: selectedUnit !== "all" ? Number(selectedUnit) : undefined,
          sorts: sorts.length > 0 ? sorts : undefined,
        },
        signal,
      );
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
    const ac = new AbortController();

    const load = async () => {
      setError(null);

      if (page === 0) {
        setLoading(true);
        setLoadingMore(false);
      } else {
        setLoadingMore(true);
      }

      try {
        const { items, total } = await fetchPage(page, ac.signal);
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
        if (cancelled) return;
        if (e?.name === "CanceledError" || e?.name === "AbortError") return;

        const serverMessage = e?.response?.data?.message;
        const status = e?.response?.status;

        const message =
          serverMessage ||
          (status === 500
            ? "Server xatosi. Iltimos, keyinroq urinib ko'ring."
            : status === 403
              ? "Ruxsat yo'q."
              : status === 404
                ? "Ma'lumot topilmadi."
                : "Tarmoq xatosi. Internetni tekshiring.");

        if (page === 0) {
          setError(message);
          setAllData([]);
          setHasMore(false);
          setLoading(false);
        } else {
          setError(message);
          setHasMore(false);
          setLoadingMore(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
      ac.abort();
    };
  }, [page, fetchPage, refreshKey]);

  useEffect(() => {
    const el = observerRef.current;
    const root = scrollRootRef?.current ?? null;
    if (!el || !hasMore || loading || loadingMore || error) return;
    if (scrollRootRef && !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          hasMore &&
          !loading &&
          !loadingMore &&
          !error
        ) {
          setPage((p) => p + 1);
        }
      },
      {
        root: root,
        rootMargin: "100px",
        threshold: 0,
      },
    );

    observer.observe(el);
    return () => observer.unobserve(el);
  }, [hasMore, loading, loadingMore, error, allData.length, scrollRootRef]);

  const refetch = useCallback(() => {
    setError(null);
    setPage((prev) => {
      if (prev === 0) {
        setRefreshKey((k) => k + 1);
      }
      return 0;
    });
  }, []);

  const retryLoadMore = useCallback(() => {
    if (!loadingMore && error) {
      setError(null);
      setHasMore(true);
      setPage((p) => p + 1);
    }
  }, [loadingMore, error]);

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
    error,
    observerRef,
    refetch,
    retryLoadMore,
    handleBuildingChange,
    handleCategoryChange,
    handleUnitChange,
    handleSortChange,
  };
};
