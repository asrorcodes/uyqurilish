import { useState } from "react";
import { Input } from "@/components/ui/input";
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
  Search,
  Wrench,
  Cpu,
  Banknote,
  Boxes,
  Layers,
  PackageSearch,
} from "lucide-react";

const tabs = [
  { id: "all", label: "All", icon: <PackageSearch className="w-4 h-4" /> },
  { id: "material", label: "Materials", icon: <Boxes className="w-4 h-4" /> },
  { id: "instrument", label: "Instruments", icon: <Wrench className="w-4 h-4" /> },
  { id: "technology", label: "Technologies", icon: <Cpu className="w-4 h-4" /> },
  { id: "salary", label: "Salaries", icon: <Banknote className="w-4 h-4" /> },
  { id: "other", label: "Others", icon: <Layers className="w-4 h-4" /> },
];

const ResourceEstimatesPage = () => {
  const [activeTab, setActiveTab] = useState<
    "all" | "material" | "instrument" | "technology" | "salary" | "other"
  >("all");

  return (
    <div className="p-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-gray-100 p-2 rounded-lg border mb-6">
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

      {/* Filters */}
      <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-lg border mb-6">
        <Search className="w-4 h-4 text-gray-500" />
        <Input placeholder="Search resources..." className="max-w-sm" />
      </div>

      {/* Dynamic content */}
      <div className="border rounded-lg bg-white p-4 shadow-sm">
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
