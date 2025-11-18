import { useState, lazy, Suspense, useMemo, useCallback } from "react";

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
  const [inventar, setInventar] = useState<"material" | "instrument" | "technique">("material");

  // Button className'larini memoize qilish
  const materialButtonClass = useMemo(
    () =>
      `px-6 py-2 w-full rounded-md font-medium border border-gray-300 ${
        inventar === "material" ? "bg-white shadow" : "bg-gray-200"
      }`,
    [inventar]
  );

  const instrumentButtonClass = useMemo(
    () =>
      `px-6 py-2 w-full rounded-md font-medium border border-gray-300 ${
        inventar === "instrument" ? "bg-white shadow" : "bg-gray-200"
      }`,
    [inventar]
  );

  const techniqueButtonClass = useMemo(
    () =>
      `px-6 py-2 w-full rounded-md font-medium border border-gray-300 ${
        inventar === "technique" ? "bg-white shadow" : "bg-gray-200"
      }`,
    [inventar]
  );

  // Handler funksiyalarni memoize qilish
  const handleMaterialClick = useCallback(() => setInventar("material"), []);
  const handleInstrumentClick = useCallback(() => setInventar("instrument"), []);
  const handleTechniqueClick = useCallback(() => setInventar("technique"), []);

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
      <div className=" flex justify-between items-center w-full p-1 gap-2 rounded-md">
        <button onClick={handleMaterialClick} className={materialButtonClass}>
          Материаллар
        </button>
        <button onClick={handleInstrumentClick} className={instrumentButtonClass}>
          Инструментлар
        </button>
        <button onClick={handleTechniqueClick} className={techniqueButtonClass}>
          Техникалар
        </button>
      </div>

      {renderContent}
    </div>
  );
};

export default ResourcesPage;
