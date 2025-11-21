import { useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  Settings, 
  DollarSign, 
  Ruler, 
  Tag, 
  Warehouse, 
  Shield 
} from "lucide-react";

import { Currency, Measurements, Privacy, Tags, Warehouses } from "./index";

const tabs = [
  { id: "currency", label: "Пул турлари", icon: <DollarSign className="w-4 h-4" /> },
  { id: "measurements", label: "Бирликлар", icon: <Ruler className="w-4 h-4" /> },
  { id: "tags", label: "Теглар", icon: <Tag className="w-4 h-4" /> },
  { id: "warehouses", label: "Омборхоналар", icon: <Warehouse className="w-4 h-4" /> },
  { id: "privacy", label: "Махфийлик", icon: <Shield className="w-4 h-4" /> },
];

const SettingsPage = () => {
  const [activeTab, setActiveTab] = useState<
    "currency" | "measurements" | "privacy" | "tags" | "warehouses"
  >("currency");

  return (
    <div className="p-2 bg-white">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 p-2 rounded-lg">
        {tabs.map((tab) => (
          <Button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 t ${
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
      <div className="rounded-lg shadow-sm">
        {activeTab === "currency" && <Currency />}
        {activeTab === "measurements" && <Measurements />}
        {activeTab === "privacy" && <Privacy />}
        {activeTab === "tags" && <Tags />}
        {activeTab === "warehouses" && <Warehouses />}
      </div>
    </div>
  );
};

export default SettingsPage;
