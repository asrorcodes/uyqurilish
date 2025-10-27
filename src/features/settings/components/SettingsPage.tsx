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
  { id: "currency", label: "Currency", icon: <DollarSign className="w-4 h-4" /> },
  { id: "measurements", label: "Measurement Units", icon: <Ruler className="w-4 h-4" /> },
  { id: "tags", label: "Tags", icon: <Tag className="w-4 h-4" /> },
  { id: "warehouses", label: "Warehouses", icon: <Warehouse className="w-4 h-4" /> },
  { id: "privacy", label: "Privacy", icon: <Shield className="w-4 h-4" /> },
];

const SettingsPage = () => {
  const [activeTab, setActiveTab] = useState<
    "currency" | "measurements" | "privacy" | "tags" | "warehouses"
  >("currency");

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
          <Settings className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500">Manage your system configurations</p>
        </div>
      </div>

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

      {/* Dynamic content */}
      <div className="border rounded-lg bg-white p-4 shadow-sm">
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
