import { useEffect, useState } from "react";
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
import { permissions } from "@/shared/common/permissionApi";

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
  const [permissionsData, setPermissionsData] = useState<any[]>([]);

  const fetchPermissions = async () => {
    const res = await permissions();
    setPermissionsData(res?.data || []);
  };

  useEffect(() => {
    fetchPermissions();
  }, []);

  // permissionsData kelgach, faqat name bor bo'limlardan birinchisini tanlash
  useEffect(() => {
    if (!permissionsData || permissionsData.length === 0) return;
    const allowedNameSet = new Set(permissionsData.map((p: any) => p.name));
    const allowed = tabs.filter((tab) => allowedNameSet.has(tab.id));
    if (allowed.length > 0) {
      // Agar joriy activeTab ro'yxatda bo'lmasa, birinchi ruxsat etilganga o'tkazamiz
      const isCurrentAllowed = allowedNameSet.has(activeTab);
      if (!isCurrentAllowed) {
        setActiveTab(allowed[0].id);
      }
    }
  }, [permissionsData]);

  // 🔍 API dan kelgan `name` bo‘yicha filtrlash (permission muhim emas)
  const allowedNameSet = new Set(permissionsData.map((p: any) => p.name));
  const allowedTabs = tabs.filter((tab) => allowedNameSet.has(tab.id));

  return (
    <div className="p-6 space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-gray-50 p-2 rounded-lg border">
        {allowedTabs.map(({ id, label, icon: Icon }) => (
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
