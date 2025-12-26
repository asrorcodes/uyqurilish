import { useState, lazy, Suspense, useMemo, memo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";

// Lazy load komponentlar - faqat kerak bo'lganda yuklanadi
const All = lazy(() => import("@/features/resource-estimates/pages/all/components/All"));
const Materials = lazy(() => import("@/features/resource-estimates/pages/materials/components/Materials"));
const Instruments = lazy(() => import("@/features/resource-estimates/pages/instruments/components/Instruments"));
const Technologies = lazy(() => import("@/features/resource-estimates/pages/technologies/components/Technologies"));
const Salaries = lazy(() => import("@/features/resource-estimates/pages/salaries/components/Salaries"));
const Others = lazy(() => import("@/features/resource-estimates/pages/other/components/Others"));

// Loading fallback komponenti
const ComponentLoader = memo(() => (
  <div className="flex items-center justify-center p-8 min-h-[400px]">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <div className="text-gray-600 text-sm">Юкланмоқда...</div>
    </div>
  </div>
));
ComponentLoader.displayName = "ComponentLoader";

type TabId = "all" | "material" | "instrument" | "technology" | "salary" | "other";

const ResourceEstimatesPage = () => {
  const [searchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab') as TabId | null;
  const [activeTab, setActiveTab] = useState<TabId>(tabFromUrl || "all");

  // URL o'zgarganda state'ni yangilash
  useEffect(() => {
    if (tabFromUrl && ['all', 'material', 'instrument', 'technology', 'salary', 'other'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
  }, [tabFromUrl]);


  // Render content ni memoize qilish
  const renderContent = useMemo(() => {
    switch (activeTab) {
      case "all":
        return (
          <Suspense fallback={<ComponentLoader />}>
            <All />
          </Suspense>
        );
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
      case "technology":
        return (
          <Suspense fallback={<ComponentLoader />}>
            <Technologies />
          </Suspense>
        );
      case "salary":
        return (
          <Suspense fallback={<ComponentLoader />}>
            <Salaries />
          </Suspense>
        );
      case "other":
        return (
          <Suspense fallback={<ComponentLoader />}>
            <Others />
          </Suspense>
        );
      default:
        return null;
    }
  }, [activeTab]);

  return (
    <div className="bg-white h-full">
      {/* Dynamic content */}
      <div className="rounded-lg shadow-sm">{renderContent}</div>
    </div>
  );
};

export default ResourceEstimatesPage;
