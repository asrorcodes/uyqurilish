import { useState, lazy, Suspense, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";

// Lazy load komponentlar - faqat kerak bo'lganda yuklanadi
const Materials = lazy(() => import("../pages/materials/components/Materials"));
const Instruments = lazy(() => import("../pages/instruments/components/Instruments"));
const Technologies = lazy(() => import("../pages/technologies/components/Technologies"));

// Loading fallback komponenti
const ComponentLoader = () => (
  <div className="flex items-center justify-center p-8 min-h-[400px]">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <div className="text-gray-600 text-sm">Юкланмоқда...</div>
    </div>
  </div>
);

const ResourcesPage = () => {
  const [searchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab') as "material" | "instrument" | "technique" | null;
  const [inventar, setInventar] = useState<"material" | "instrument" | "technique">(
    tabFromUrl || "material"
  );

  // URL o'zgarganda state'ni yangilash
  useEffect(() => {
    if (tabFromUrl && ['material', 'instrument', 'technique'].includes(tabFromUrl)) {
      setInventar(tabFromUrl);
    }
  }, [tabFromUrl]);


  // Faqat tanlangan komponentni render qilish
  const renderContent = useMemo(() => {
    switch (inventar) {
      case "material":
        return (
          <Suspense fallback={<ComponentLoader />}>
            <Materials />
          </Suspense>
        );
      case "instrument":
        return (
          <Suspense fallback={<ComponentLoader />}>
            <Instruments />
          </Suspense>
        );
      case "technique":
        return (
          <Suspense fallback={<ComponentLoader />}>
            <Technologies />
          </Suspense>
        );
      default:
        return null;
    }
  }, [inventar]);

  return (
    <div className="p-1">
      {renderContent}
    </div>
  );
};

export default ResourcesPage;
