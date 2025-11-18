import { useState, lazy, Suspense, useMemo, useCallback, memo } from "react";
import { Button } from "@/components/ui/button";
import {
  Wrench,
  Cpu,
  Banknote,
  Boxes,
  Layers,
  PackageSearch,
} from "lucide-react";

// Lazy load komponentlar - faqat kerak bo'lganda yuklanadi
const All = lazy(() => import("../pages/all/components/All"));
const Materials = lazy(() => import("../pages/materials/components/Materials"));
const Instruments = lazy(() => import("../pages/instruments/components/Instruments"));
const Technologies = lazy(() => import("../pages/technologies/components/Technologies"));
const Salaries = lazy(() => import("../pages/salaries/components/Salaries"));
const Others = lazy(() => import("../pages/other/components/Others"));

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

// Tab button komponenti - memoized
const TabButton = memo<{
  id: string;
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: (id: string) => void;
}>(({ id, label, icon, isActive, onClick }) => {
  const buttonClass = useMemo(
    () =>
      `flex items-center gap-2 transition-all duration-200 ${
        isActive
          ? "bg-blue-600 text-white shadow-md hover:bg-blue-700"
          : "bg-white text-gray-700 border hover:bg-gray-100"
      }`,
    [isActive]
  );

  const handleClick = useCallback(() => {
    onClick(id);
  }, [id, onClick]);

  return (
    <Button onClick={handleClick} className={buttonClass}>
      {icon}
      {label}
    </Button>
  );
});
TabButton.displayName = "TabButton";

const tabs = [
  { id: "all", label: "Барчаси", icon: <PackageSearch className="w-4 h-4" /> },
  { id: "material", label: "Материаллар", icon: <Boxes className="w-4 h-4" /> },
  { id: "instrument", label: "Инструментлар", icon: <Wrench className="w-4 h-4" /> },
  { id: "technology", label: "Техникалар", icon: <Cpu className="w-4 h-4" /> },
  { id: "salary", label: "Маош", icon: <Banknote className="w-4 h-4" /> },
  { id: "other", label: "Бошқалар", icon: <Layers className="w-4 h-4" /> },
] as const;

type TabId = typeof tabs[number]["id"];

const ResourceEstimatesPage = () => {
  const [activeTab, setActiveTab] = useState<TabId>("all");

  const handleTabChange = useCallback((id: string) => {
    setActiveTab(id as TabId);
  }, []);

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
    <div className="px-4 bg-white h-full">
      {/* Tabs */}
      <div className="w-fit flex flex-wrap gap-2 bg-gray-100 p-2 rounded-lg border">
        {tabs.map((tab) => (
          <TabButton
            key={tab.id}
            id={tab.id}
            label={tab.label}
            icon={tab.icon}
            isActive={activeTab === tab.id}
            onClick={handleTabChange}
          />
        ))}
      </div>

      {/* Dynamic content */}
      <div className="rounded-lg pt-4 shadow-sm">{renderContent}</div>
    </div>
  );
};

export default ResourceEstimatesPage;
