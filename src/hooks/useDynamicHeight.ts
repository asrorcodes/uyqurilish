import { useLayoutEffect, useState } from 'react';

export function useDynamicHeight<T extends HTMLElement>(
  targetRef: React.RefObject<T>,
  options?: {
    minHeight?: number;
    topOffset?: number;
  }
) {
  const minHeight = options?.minHeight ?? 400;
  const topOffset = options?.topOffset ?? 40;

  const [height, setHeight] = useState(`${minHeight}px`);

  useLayoutEffect(() => {
    let rafId: number | null = null;

    const calculateHeight = () => {
      const el = targetRef.current;
      if (!el) return;

      const filtersHeight = el.offsetHeight;
      const available = window.innerHeight - topOffset - filtersHeight;

      setHeight(`${Math.max(minHeight, available - 50)}px`);
    };

    const waitForRef = () => {
      if (!targetRef.current) {
        rafId = requestAnimationFrame(waitForRef);
      } else {
        calculateHeight();
      }
    };

    rafId = requestAnimationFrame(waitForRef);

    window.addEventListener('resize', calculateHeight);

    const resizeObserver = new ResizeObserver(calculateHeight);
    if (targetRef.current) resizeObserver.observe(targetRef.current);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', calculateHeight);
      resizeObserver.disconnect();
    };
  }, [minHeight, topOffset]); // refni dependencyga qo‘ymaymiz

  return height;
}