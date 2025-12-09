import {
  useEffect,
  useMemo,
  useState,
  Suspense,
  lazy,
  useCallback,
  memo,
  startTransition,
} from 'react';
import { ClipboardList, Package, DollarSign, Layers } from 'lucide-react';

import { useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { permissions } from '@/shared/common/permissionApi';
import { getRequisitionsCounts } from '../api/requisitionsApi';

// Lazy-loaded tab pages
const WorkRequest = lazy(() =>
  import('../pages').then((m) => ({ default: m.WorkRequest }))
);
const InventarRequest = lazy(() =>
  import('../pages').then((m) => ({ default: m.InventarRequest }))
);
const RequestMoney = lazy(() =>
  import('../pages').then((m) => ({ default: m.RequestMoney }))
);
const CounterpartiesRequest = lazy(() =>
  import('../pages').then((m) => ({ default: m.CounterpartiesRequest }))
);
const CounterpartiesPay = lazy(() =>
  import('../pages').then((m) => ({ default: m.CounterpartiesPay }))
);

const tabs = [
  {
    id: 'workrequest',
    label: 'Иш сўровлари',
    icon: ClipboardList,
    type: 'WORK' as const,
  },
  {
    id: 'resourcerequest',
    label: 'Ресурслар сўрови',
    icon: Package,
    type: 'REQUEST_MATERIAL' as const,
  },
  {
    id: 'moneyrequest',
    label: 'Пул сўровлари',
    icon: DollarSign,
    type: 'REQUEST_MONEY' as const,
  },
  {
    id: 'requestmoneyfromcounterparties',
    label: 'Контрагентларга пул сўрови',
    icon: Layers,
    type: 'REQUEST_MATERIAL' as const,
  },
  {
    id: 'paymoneytocounterparties',
    label: 'Контрагентларга пул бериш',
    icon: Layers,
    type: 'REQUEST_MATERIAL' as const,
  },
] as const;

type TabId = (typeof tabs)[number]['id'];

// Permissions cache key
const PERMISSIONS_CACHE_KEY = 'requests:permissions:cache';
const PERMISSIONS_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const RequestsPage = memo(function RequestsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('t') as TabId | null;
  const [activeTab, setActiveTab] = useState<TabId>(tabFromUrl || 'workrequest');
  const [permissionsData, setPermissionsData] = useState<any[]>([]);
  const { user } = useAuthStore();
  const [activeTabStatusCounts, setActiveTabStatusCounts] = useState<
    Array<{ status: string; count: number }>
  >([]);

  const storageKey = useMemo(() => {
    const suffix = (user && user.username) || 'anon';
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
      console.error('Failed to fetch permissions:', error);
      setPermissionsData([]);
    }
  }, []);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);


  // Memoize allowedNameSet and allowedTabs
  const allowedNameSet = useMemo(() => {
    return new Set(permissionsData.map((p: any) => p.name));
  }, [permissionsData]);

  const allowedTabs = useMemo(() => {
    return tabs.filter((tab) => allowedNameSet.has(tab.id));
  }, [allowedNameSet]);

  // Har bir tab uchun permission mavjudligini tekshirish
  const hasPermission = useMemo(() => {
    // Agar permissionsData hali yuklanmagan bo'lsa, barcha tab'lar uchun false qaytarish
    if (!permissionsData || permissionsData.length === 0) {
      return {
        workrequest: false,
        resourcerequest: false,
        moneyrequest: false,
        requestmoneyfromcounterparties: false,
        paymoneytocounterparties: false,
      };
    }
    
    // Har bir tab uchun permission mavjudligini tekshirish
    const permissions: Record<string, boolean> = {};
    
    tabs.forEach((tab) => {
      const permissionItem = permissionsData.find(
        (p: any) => p.name === tab.id
      );
      
      // Agar tab permissionsData ichida bo'lmasa yoki permission null bo'lsa, false
      permissions[tab.id] = 
        permissionItem !== undefined && 
        permissionItem !== null &&
        permissionItem.permission !== null && 
        permissionItem.permission !== undefined;
    });
    
    return permissions;
  }, [permissionsData]);

  // Initial tab from URL (?t=tabId) or localStorage - faqat bir marta
  useEffect(() => {
    const tParam = searchParams.get('t') as TabId | null;
    const saved = (typeof window !== 'undefined' &&
      localStorage.getItem(storageKey)) as TabId | null;
    
    if (tParam && ['workrequest', 'resourcerequest', 'moneyrequest', 'requestmoneyfromcounterparties', 'paymoneytocounterparties'].includes(tParam)) {
      startTransition(() => {
        setActiveTab(tParam);
      });
    } else if (saved && ['workrequest', 'resourcerequest', 'moneyrequest', 'requestmoneyfromcounterparties', 'paymoneytocounterparties'].includes(saved)) {
      startTransition(() => {
        setActiveTab(saved);
        // localStorage'dan o'qilganda URL'ni yangilash
        const next = new URLSearchParams(searchParams);
        next.set('t', saved);
        setSearchParams(next, { replace: true });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Faqat bir marta ishlaydi

  // URL o'zgarganda state'ni yangilash (sidebar'dan kelgan o'zgarishlar uchun)
  useEffect(() => {
    if (tabFromUrl && ['workrequest', 'resourcerequest', 'moneyrequest', 'requestmoneyfromcounterparties', 'paymoneytocounterparties'].includes(tabFromUrl) && tabFromUrl !== activeTab) {
      startTransition(() => {
        setActiveTab(tabFromUrl);
      });
    }
  }, [tabFromUrl, activeTab]);

  // permissionsData kelgach, faqat name bor bo'limlardan birinchisini tanlash
  useEffect(() => {
    if (!permissionsData || permissionsData.length === 0) return;
    if (allowedTabs.length > 0) {
      // Agar joriy activeTab ro'yxatda bo'lmasa, birinchi ruxsat etilganga o'tkazamiz
      const isCurrentAllowed = allowedNameSet.has(activeTab);
      if (!isCurrentAllowed) {
        startTransition(() => {
          setActiveTab(allowedTabs[0].id);
          // URL'ni yangilash
          const next = new URLSearchParams(searchParams);
          next.set('t', allowedTabs[0].id);
          setSearchParams(next, { replace: true });
        });
      }
    }
  }, [permissionsData, activeTab, allowedNameSet, allowedTabs, searchParams, setSearchParams]);

  // localStorage'ni yangilash (URL'ni yangilash emas, chunki bu infinite loop yaratadi)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(storageKey, activeTab);
    }
  }, [activeTab, storageKey]);

  // Active tab uchun status counts ni olish
  useEffect(() => {
    const fetchActiveTabStatusCounts = async () => {
      const activeTabData = tabs.find((tab) => tab.id === activeTab);
      if (!activeTabData || !user) {
        setActiveTabStatusCounts([]);
        return;
      }

      try {
        const response = await getRequisitionsCounts(activeTabData.type);
        setActiveTabStatusCounts(response.data || []);
      } catch (error) {
        console.error(`Active tab status counts olishda xatolik:`, error);
        setActiveTabStatusCounts([]);
      }
    };

    fetchActiveTabStatusCounts();
    // Har 30 soniyada yangilash
    const interval = setInterval(fetchActiveTabStatusCounts, 30000);
    return () => clearInterval(interval);
  }, [activeTab, user]);


  // Status nomlarini o'zbek tiliga tarjima qilish
  const getStatusLabel = (status: string): string => {
    const statusMap: Record<string, string> = {
      SEND: 'Жўнатилди',
      PENDING: 'Кўтилмоқда',
      ACCEPTED: 'Тасдиқланди',
      REJECTED: 'Рад этилди',
    };
    return statusMap[status.toUpperCase()] || status;
  };

  // Status rangini olish
  const getStatusColor = (status: string): string => {
    const statusUpper = status.toUpperCase();
    if (statusUpper === 'SEND') return 'text-blue-500';
    if (statusUpper === 'PENDING') return 'text-yellow-500';
    if (statusUpper === 'ACCEPTED') return 'text-green-500';
    if (statusUpper === 'REJECTED') return 'text-red-500';
    return 'text-gray-500';
  };


  return (
    <div className="space-y-1">
      {/* Status Counts - Active tab uchun */}
      {activeTabStatusCounts.length > 0 && (
        <div className="flex flex-wrap gap-2 px-2">
          {activeTabStatusCounts.map(({ status, count }) => (
            <div
              key={status}
              className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-white`}
            >
              <span className={`${getStatusColor(status)}`}>
                {getStatusLabel(status)}
              </span>
              <span className={`${getStatusColor(status)}`} font-bold>
                : {count}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Dynamic Content */}
      <div className="border rounded-lg bg-white p-1 shadow-sm">
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-12">
              <div className="text-sm text-muted-foreground">Юкланмоқда...</div>
            </div>
          }
        >
          {activeTab === 'workrequest' && hasPermission.workrequest && (
            <WorkRequest />
          )}
          {activeTab === 'resourcerequest' && hasPermission.resourcerequest && (
            <InventarRequest />
          )}
          {activeTab === 'moneyrequest' && hasPermission.moneyrequest && (
            <RequestMoney />
          )}
          {activeTab === 'requestmoneyfromcounterparties' &&
            hasPermission.requestmoneyfromcounterparties && (
              <CounterpartiesRequest />
            )}
          {activeTab === 'paymoneytocounterparties' &&
            hasPermission.paymoneytocounterparties && (
              <CounterpartiesPay />
            )}
        </Suspense>
      </div>
    </div>
  );
});

export default RequestsPage;
