import { useState, useLayoutEffect, useRef } from 'react';

export const useTableHeight = () => {
  const filtersRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState<string>('calc(100vh - 250px)');

  useLayoutEffect(() => {
    const calculateHeight = () => {
      if (!filtersRef.current) {
        const defaultHeight = window.innerHeight - 250;
        setTableHeight(`${Math.max(400, defaultHeight)}px`);
        return;
      }

      const headerHeight = 56;
      const filtersHeight = filtersRef.current.offsetHeight;
      const padding = 32;

      const availableHeight =
        window.innerHeight - headerHeight - filtersHeight - padding;
      setTableHeight(`${Math.max(400, availableHeight)}px`);
      console.log('availableHeight', availableHeight);
      
    };

    const timeoutId = setTimeout(() => {
      calculateHeight();
    }, 0);

    window.addEventListener('resize', calculateHeight);

    const resizeObserver = new ResizeObserver(() => {
      calculateHeight();
    });

    const observeTimeoutId = setTimeout(() => {
      if (filtersRef.current) {
        resizeObserver.observe(filtersRef.current);
      }
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      clearTimeout(observeTimeoutId);
      window.removeEventListener('resize', calculateHeight);
      resizeObserver.disconnect();
    };
  }, []);

  return { filtersRef, tableHeight };
};

