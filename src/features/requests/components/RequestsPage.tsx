import { useEffect, useMemo, useState, Suspense, lazy, useCallback, memo, startTransition } from "react";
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
  { id: "workrequest", label: "Иш сўровлари", icon: ClipboardList },
  { id: "resourcerequest", label: "Ресурслар сўрови", icon: Package },
  { id: "moneyrequest", label: "Пул сўровлари", icon: DollarSign },
  { id: "requestmoneyfromcounterparties", label: "Контрагентларга пул сўрови", icon: Layers },
  { id: "paymoneytocounterparties", label: "Контрагентларга пул бериш", icon: Layers },
] as const;

type TabId = (typeof tabs)[number]["id"];

// Permissions cache key
const PERMISSIONS_CACHE_KEY = "requests:permissions:cache";
const PERMISSIONS_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const RequestsPage = memo(function RequestsPage() {
  const [activeTab, setActiveTab] = useState<TabId>("workrequest");
  const [permissionsData, setPermissionsData] = useState<any[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthStore();

  const storageKey = useMemo(() => {
    const suffix = (user && user.username) || "anon";
    return `requests:lastTab:${suffix}`;
  }, [user]);

  const fetchPermissions = useCallback(async () => {
    // Check cache first
    try {
      const cached = sessionStorage.getItem(PERMISSIONS_CACHE_KEY);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        const now = Date.now();
        if (now - timestamp < PERMISSIONS_CACHE_TTL) {
          setPermissionsData(data || []);
          return;
        }
      }
    } catch (e) {
      // Ignore cache errors
    }

    // Fetch from API
    try {
      const res = await permissions();
      const data = res?.data || [];
      setPermissionsData(data);
      
      // Cache the result
      try {
        sessionStorage.setItem(
          PERMISSIONS_CACHE_KEY,
          JSON.stringify({ data, timestamp: Date.now() })
        );
      } catch (e) {
        // Ignore cache errors
      }
    } catch (error) {
      console.error("Failed to fetch permissions:", error);
      setPermissionsData([]);
    }
  }, []);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  // Initial tab from URL (?t=tabId) or localStorage
  useEffect(() => {
    const tParam = searchParams.get("t") as TabId | null;
    const saved = (typeof window !== "undefined" && localStorage.getItem(storageKey)) as TabId | null;
    if (tParam) {
      startTransition(() => {
        setActiveTab(tParam);
      });
    } else if (saved) {
      startTransition(() => {
        setActiveTab(saved);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  // Memoize allowedNameSet and allowedTabs
  const allowedNameSet = useMemo(() => {
    return new Set(permissionsData.map((p: any) => p.name));
  }, [permissionsData]);

  const allowedTabs = useMemo(() => {
    return tabs.filter((tab) => allowedNameSet.has(tab.id));
  }, [allowedNameSet]);

  // permissionsData kelgach, faqat name bor bo'limlardan birinchisini tanlash
  useEffect(() => {
    if (!permissionsData || permissionsData.length === 0) return;
    if (allowedTabs.length > 0) {
      // Agar joriy activeTab ro'yxatda bo'lmasa, birinchi ruxsat etilganga o'tkazamiz
      const isCurrentAllowed = allowedNameSet.has(activeTab);
      if (!isCurrentAllowed) {
        startTransition(() => {
          setActiveTab(allowedTabs[0].id);
        });
      }
    }
  }, [permissionsData, activeTab, allowedNameSet, allowedTabs]);

  // Keep URL and localStorage in sync with activeTab
  useEffect(() => {
    // URL update
    const current = searchParams.get("t");
    if (current !== activeTab) {
      startTransition(() => {
        const next = new URLSearchParams(searchParams);
        next.set("t", activeTab);
        setSearchParams(next, { replace: true });
      });
    }
    // Persist
    if (typeof window !== "undefined") {
      localStorage.setItem(storageKey, activeTab);
    }
  }, [activeTab, searchParams, setSearchParams, storageKey]);

  // Tab change handler
  const handleTabChange = useCallback((tabId: TabId) => {
    startTransition(() => {
      setActiveTab(tabId);
    });
  }, []);

  // Memoize tab button className
  const getTabClassName = useCallback((isActive: boolean) => {
    return `flex items-center gap-2 ${
      isActive
        ? "bg-blue-600 text-white shadow-md hover:bg-blue-700"
        : "text-gray-700 hover:bg-gray-100"
    }`;
  }, []);

  return (
    <div className="p-6 space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-gray-50 p-2 rounded-lg border">
        {allowedTabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <Button
              key={id}
              onClick={() => handleTabChange(id)}
              variant={isActive ? "default" : "outline"}
              className={getTabClassName(isActive)}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Button>
          );
        })}
      </div>

      {/* Dynamic Content */}
      <div className="border rounded-lg bg-white p-6 shadow-sm">
        <Suspense fallback={
          <div className="flex items-center justify-center py-12">
            <div className="text-sm text-muted-foreground">Юкланмоқда...</div>
          </div>
        }>
          {activeTab === "workrequest" && <WorkRequest />}
          {activeTab === "resourcerequest" && <InventarRequest />}
          {activeTab === "moneyrequest" && <RequestMoney />}
          {activeTab === "requestmoneyfromcounterparties" && <CounterpartiesRequest />}
          {activeTab === "paymoneytocounterparties" && <CounterpartiesPay />}
        </Suspense>
      </div>
    </div>
  );
});

export default RequestsPage;
