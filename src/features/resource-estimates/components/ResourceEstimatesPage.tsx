import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Materials,
  Instruments,
  Technologies,
  Salaries,
  Others,
  All,
} from "../pages";
import {
  Wrench,
  Cpu,
  Banknote,
  Boxes,
  Layers,
  PackageSearch,
} from "lucide-react";

const tabs = [
  { id: "all", label: "Барчаси", icon: <PackageSearch className="w-4 h-4" /> },
  { id: "material", label: "Материаллар", icon: <Boxes className="w-4 h-4" /> },
  { id: "instrument", label: "Инструментлар", icon: <Wrench className="w-4 h-4" /> },
  { id: "technology", label: "Техникалар", icon: <Cpu className="w-4 h-4" /> },
  { id: "salary", label: "Маош", icon: <Banknote className="w-4 h-4" /> },
  { id: "other", label: "Бошқалар", icon: <Layers className="w-4 h-4" /> },
];

const ResourceEstimatesPage = () => {
  const [activeTab, setActiveTab] = useState<
    "all" | "material" | "instrument" | "technology" | "salary" | "other"
  >("all");

  return (
    <div className="px-4 bg-white h-full">
      {/* Tabs */}
      <div className="w-fit flex flex-wrap gap-2 bg-gray-100 p-2 rounded-lg border">
        {tabs.map((tab) => (
          <Button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 transition-all duration-200 ${
              activeTab === tab.id
                ? "bg-blue-600 text-white shadow-md hover:bg-blue-700"
                : "bg-white text-gray-700 border hover:bg-gray-100"
            }`}
          >
            {tab.icon}
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Dynamic content */}
      <div className="rounded-lg pt-4 shadow-sm">
        {activeTab === "all" && <All />}
        {activeTab === "material" && <Materials />}
        {activeTab === "instrument" && <Instruments />}
        {activeTab === "technology" && <Technologies />}
        {activeTab === "salary" && <Salaries />}
        {activeTab === "other" && <Others />}
      </div>
    </div>
  );
};

export default ResourceEstimatesPage;
