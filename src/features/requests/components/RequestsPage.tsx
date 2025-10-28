import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  Wrench,
  Package,
  DollarSign,
  Layers,
} from "lucide-react";

import {
  InventarRequest,
  ResourcesName,
  RequestMoney,
  WorkRequest,
} from "../pages";

const tabs = [
  { id: "work", label: "Work Requests", icon: ClipboardList },
  { id: "inventar", label: "Inventory Requests", icon: Package },
  { id: "money", label: "Money Requests", icon: DollarSign },
  { id: "resources", label: "Resources", icon: Layers },
] as const;

type TabId = (typeof tabs)[number]["id"];

const RequestsPage = () => {
  const [activeTab, setActiveTab] = useState<TabId>("work");

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
          <Wrench className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Requests</h1>
          <p className="text-sm text-gray-500">
            Manage work, money, and inventory requests
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-gray-50 p-2 rounded-lg border">
        {tabs.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            onClick={() => setActiveTab(id)}
            variant={activeTab === id ? "default" : "outline"}
            className={`flex items-center gap-2 
               ${
                 activeTab === id
                   ? "bg-blue-600 text-white shadow-md hover:bg-blue-700"
                   : "text-gray-700 hover:bg-gray-100"
               }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </Button>
        ))}
      </div>

      {/* Dynamic Content */}
      <div className="border rounded-lg bg-white p-6 shadow-sm">
        {activeTab === "work" && <WorkRequest />}
        {activeTab === "inventar" && <InventarRequest />}
        {activeTab === "money" && <RequestMoney />}
        {activeTab === "resources" && <ResourcesName />}
      </div>
    </div>
  );
};

export default RequestsPage;
