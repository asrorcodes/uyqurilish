import { useEffect, useMemo, useState, Suspense, lazy } from "react";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  Package,
  DollarSign,
  Layers,
} from "lucide-react";

import { useSearchParams } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { permissions } from "@/shared/common/permissionApi";

// Lazy-loaded tab pages
const WorkRequest = lazy(() => import("../pages").then((m) => ({ default: m.WorkRequest })));
const InventarRequest = lazy(() => import("../pages").then((m) => ({ default: m.InventarRequest })));
const RequestMoney = lazy(() => import("../pages").then((m) => ({ default: m.RequestMoney })));
const CounterpartiesRequest = lazy(() => import("../pages").then((m) => ({ default: m.CounterpartiesRequest })));
const CounterpartiesPay = lazy(() => import("../pages").then((m) => ({ default: m.CounterpartiesPay })));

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
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthStore();

  const storageKey = useMemo(() => {
    const suffix = (user && user.username) || "anon";
    return `requests:lastTab:${suffix}`;
  }, [user]);

  const fetchPermissions = async () => {
    const res = await permissions();
    setPermissionsData(res?.data || []);
  };

  useEffect(() => {
    fetchPermissions();
  }, []);

  // Initial tab from URL (?t=tabId) or localStorage
  useEffect(() => {
    const tParam = searchParams.get("t") as TabId | null;
    const saved = (typeof window !== "undefined" && localStorage.getItem(storageKey)) as TabId | null;
    if (tParam) {
      setActiveTab(tParam);
    } else if (saved) {
      setActiveTab(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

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
  }, [permissionsData, activeTab]);

  // Keep URL and localStorage in sync with activeTab
  useEffect(() => {
    // URL update
    const current = searchParams.get("t");
    if (current !== activeTab) {
      const next = new URLSearchParams(searchParams);
      next.set("t", activeTab);
      setSearchParams(next, { replace: true });
    }
    // Persist
    if (typeof window !== "undefined") {
      localStorage.setItem(storageKey, activeTab);
    }
  }, [activeTab, searchParams, setSearchParams, storageKey]);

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
        <Suspense fallback={<div className="text-sm text-muted-foreground">Юкланмоқда...</div>}>
          {activeTab === "workrequest" && <WorkRequest />}
          {activeTab === "resourcerequest" && <InventarRequest />}
          {activeTab === "moneyrequest" && <RequestMoney />}
          {activeTab === "requestmoneyfromcounterparties" && <CounterpartiesRequest />}
          {activeTab === "paymoneytocounterparties" && <CounterpartiesPay />}
        </Suspense>
      </div>
    </div>
  );
};

export default RequestsPage;
