import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  Package,
  DollarSign,
  Layers,
} from "lucide-react";

import {
  InventarRequest,
  RequestMoney,
  WorkRequest,
  CounterpartiesRequest,
  CounterpartiesPay,
} from "../pages";

const tabs = [
  { id: "workrequest", label: "Ish so'rovlari", icon: ClipboardList },
  { id: "resourcerequest", label: "Resurslar so'rovi", icon: Package },
  { id: "moneyrequest", label: "Pul so'rovlari", icon: DollarSign },
  { id: "requestmoneyfromcounterparties", label: "Kontragentlarga pul so'rash", icon: Layers },
  { id: "paymoneytocounterparties", label: "Kontragentlarga pul berish", icon: Layers },
] as const;

type TabId = (typeof tabs)[number]["id"];

const RequestsPage = () => {
  const [activeTab, setActiveTab] = useState<TabId>("workrequest");

  return (
    <div className="p-6 space-y-6">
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
        {activeTab === "workrequest" && <WorkRequest />}
        {activeTab === "resourcerequest" && <InventarRequest />}
        {activeTab === "moneyrequest" && <RequestMoney />}
        {activeTab === "requestmoneyfromcounterparties" && <CounterpartiesRequest />}
        {activeTab === "paymoneytocounterparties" && <CounterpartiesPay />}
      </div>
    </div>
  );
};

export default RequestsPage;
