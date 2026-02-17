/**
 * Infinite scroll: IntersectionObserver orqali pastga scroll qilganda
 * onLoadMore chaqiriladi. Yangi sahifa yuklash uchun ishlatiladi.
 */
import { useEffect, useRef } from 'react';

interface UseInfiniteScrollOptions {
  /** Yuklash kerakmi (masalan: requisitions.length < totalCount) */
  hasMore: boolean;
  /** Hozir yuklanayaptimi */
  isLoading: boolean;
  /** Yangi sahifa yuklash tugaganda chaqiriladi */
  onLoadMore: () => void;
}

export const useInfiniteScroll = ({
  hasMore,
  isLoading,
  onLoadMore,
}: UseInfiniteScrollOptions) => {
  const observerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sentinel = observerRef.current;
    if (!sentinel || !hasMore || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && hasMore && !isLoading) {
          onLoadMore();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(sentinel);
    return () => observer.unobserve(sentinel);
  }, [hasMore, isLoading, onLoadMore]);

  return observerRef;
};
