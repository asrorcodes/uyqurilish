import * as React from "react";
import {
  Building2,
  Users,
  MapPin,
  ClipboardList,
  Database,
  FileSpreadsheet,
  ArrowLeftRight,
  Shield,
  FileText,
  Handshake,
  Settings,
  LogOut,
  ChevronDown,
  ChevronRight,
  CalendarCheck,
  ListChecks,
  Boxes,
  Wrench,
  Cpu,
  Banknote,
  Layers,
  PackageSearch,
  Package,
  DollarSign,
  Ruler,
  Tag,
  Warehouse,
  LayoutDashboard,
  UserCog,
  Columns3,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  NavLink,
  useLocation,
  useSearchParams,
  useNavigate,
} from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { filterMenuItemsByRole } from "@/shared/config/routePermissions";
import { useMemo, useState, useCallback, memo, useEffect } from "react";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { ChangePasswordDialog } from "@/features/auth/components/ChangePasswordDialog";
import { getRequisitionsCounts } from "@/features/requests/api/requisitionsApi";
import { permissions } from "@/shared/common/permissionApi";

// Rol nomlarini o'zbek tiliga tarjima qilish
const getRoleNameUz = (role: string): string => {
  const roleMap: Record<string, string> = {
    ADMIN: "Админ",
    PTO: "ПТО",
    ACCOUNTANT: "Бухгалтер",
    FOREMAN: "Прораб",
    SUPPLIER: "Таъминотчи",
    CHIEF: "Бригадир",
    WAREHOUSEMAN: "Омборчи",
  };
  return roleMap[role.toUpperCase()] || role;
};

// ERP тизими учун меню маълумотлари
const allMenuItems = [
  { title: "Ташкилотлар", url: "/organizations", icon: Building2 },
  { title: "Админлар", url: "/admins", icon: UserCog },
  { title: "Тарифлар", url: "/tariffs", icon: DollarSign },
  { title: "Ишлар доскаси", url: "/tasks/board", icon: LayoutDashboard },
  {
    title: "Ресурс борд",
    url: "/resource-board",
    icon: Columns3,
  },
  {
    title: "Пул сўровлари",
    url: "/request-money",
    icon: DollarSign,
  },
  { title: "Ходимлар", url: "/employees", icon: Users },
  { title: "Бригадирлар", url: "/chiefs", icon: Users },
  { title: "Объектлар", url: "/objects", icon: MapPin },
  { title: "Ишлар", url: "/tasks/works", icon: ClipboardList },
  { title: "Ресурслар", url: "/resources", icon: Database },
  {
    title: "Ресурслар сметаси",
    url: "/resource-estimates",
    icon: FileSpreadsheet,
  },
  { title: "Кирим-чиқим", url: "/finance", icon: ArrowLeftRight },
  { title: "Рухсатлар", url: "/permissions", icon: Shield },
  { title: "Заявкалар", url: "/requests", icon: FileText },
  //   { title: 'Хисоботлар', url: '/reports', icon: BarChart3 },
  { title: "Контрагентлар", url: "/contractors", icon: Handshake },
  { title: "Созламалар", url: "/settings", icon: Settings },
];

export const AppSidebar = memo(function AppSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const { logout, user } = useAuthStore();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { state, toggleSidebar } = useSidebar();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [requisitionsCount, setRequisitionsCount] = useState<number>(0);
  const [requestsTabCounts, setRequestsTabCounts] = useState<
    Record<string, number>
  >({});
  const [isTasksDropdownOpen, setIsTasksDropdownOpen] = useState(true);
  const [isResourcesDropdownOpen, setIsResourcesDropdownOpen] = useState(true);
  const [isResourceEstimatesDropdownOpen, setIsResourceEstimatesDropdownOpen] =
    useState(true);
  const [isRequestsDropdownOpen, setIsRequestsDropdownOpen] = useState(true);
  const [isSettingsDropdownOpen, setIsSettingsDropdownOpen] = useState(true);
  const [permissionsData, setPermissionsData] = useState<any[]>([]);

  // Tasks dropdown'ni avtomatik ochish agar tasks sahifasida bo'lsa
  useEffect(() => {
    if (location.pathname.startsWith("/tasks/")) {
      setIsTasksDropdownOpen(true);
    }
    if (location.pathname === "/resources") {
      setIsResourcesDropdownOpen(true);
    }
    if (location.pathname === "/resource-estimates") {
      setIsResourceEstimatesDropdownOpen(true);
    }
    if (location.pathname === "/requests") {
      setIsRequestsDropdownOpen(true);
    }
    if (location.pathname === "/settings") {
      setIsSettingsDropdownOpen(true);
    }
  }, [location.pathname]);

  // Requisitions counts ni olish (umumiy va har bir tab uchun)
  // Faqat /requests sahifasida yoki sidebar'da requests dropdown ochiq bo'lganda
  useEffect(() => {
    const fetchCounts = async () => {
      // Faqat tab visible bo'lganda so'rov yuborish
      if (document.visibilityState === "hidden") {
        return;
      }

      // Faqat /requests sahifasida bo'lganda so'rov yuborish
      if (location.pathname !== "/requests") {
        return;
      }

      try {
        // Umumiy count
        const response = await getRequisitionsCounts();
        const totalCount = response.data.reduce((sum, item) => {
          const statusUpper = item.status.toUpperCase();
          if (statusUpper === "SEND" || statusUpper === "PENDING") {
            return sum + item.count;
          }
          return sum;
        }, 0);
        setRequisitionsCount(totalCount);

        // Har bir tab type uchun count'lar
        const tabCounts: Record<string, number> = {};
        const types = ["WORK", "REQUEST_MATERIAL", "REQUEST_MONEY"] as const;

        await Promise.all(
          types.map(async (type) => {
            try {
              const typeResponse = await getRequisitionsCounts(type);
              const typeTotal = typeResponse.data.reduce((sum, item) => {
                const statusUpper = item.status.toUpperCase();
                if (statusUpper === "SEND" || statusUpper === "PENDING") {
                  return sum + item.count;
                }
                return sum;
              }, 0);

              // Har bir type'ga tegishli tab'lar uchun count'ni saqlash
              if (type === "WORK") {
                tabCounts["workrequest"] = typeTotal;
              } else if (type === "REQUEST_MATERIAL") {
                tabCounts["resourcerequest"] = typeTotal;
                tabCounts["requestmoneyfromcounterparties"] = typeTotal;
                tabCounts["paymoneytocounterparties"] = typeTotal;
              } else if (type === "REQUEST_MONEY") {
                tabCounts["moneyrequest"] = typeTotal;
              }
            } catch (error) {
              console.error(
                `Requisitions counts olishda xatolik (${type}):`,
                error,
              );
            }
          }),
        );

        setRequestsTabCounts(tabCounts);
      } catch (error) {
        console.error("Requisitions counts olishda xatolik:", error);
        setRequisitionsCount(0);
        setRequestsTabCounts({});
      }
    };

    if (user && user.roles.find((role) => role !== "SUPER_ADMIN")) {
      // Faqat /requests sahifasida bo'lganda dastlabki yuklash
      if (location.pathname === "/requests") {
        fetchCounts();
      }

      // Har 2 daqiqada yangilash (120000 ms) - faqat /requests sahifasida bo'lganda
      const interval = setInterval(() => {
        if (location.pathname === "/requests") {
          fetchCounts();
        }
      }, 120000);

      // Page Visibility API - tab visible bo'lganda yangilash
      const handleVisibilityChange = () => {
        if (
          document.visibilityState === "visible" &&
          location.pathname === "/requests"
        ) {
          fetchCounts();
        }
      };

      document.addEventListener("visibilitychange", handleVisibilityChange);

      return () => {
        clearInterval(interval);
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange,
        );
      };
    }
  }, [user, location.pathname]);

  // Fetch permissions for requests tabs
  useEffect(() => {
    const fetchPermissions = async () => {
      try {
        const res = await permissions();
        const data = res?.data || [];
        setPermissionsData(data);
      } catch (error) {
        console.error("Failed to fetch permissions:", error);
        setPermissionsData([]);
      }
    };

    fetchPermissions();
  }, []);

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

    const tabIds = [
      "workrequest",
      "resourcerequest",
      "moneyrequest",
      "requestmoneyfromcounterparties",
      "paymoneytocounterparties",
    ];

    const isForeman = user?.roles.includes("FOREMAN");

    tabIds.forEach((tabId) => {
      const permissionItem = permissionsData.find((p: any) => p.name === tabId);

      // Agar tab permissionsData ichida bo'lmasa yoki permission null bo'lsa, false
      permissions[tabId] =
        permissionItem !== undefined &&
        permissionItem !== null &&
        permissionItem.permission !== null &&
        permissionItem.permission !== undefined;
    });

    if (isForeman) {
      permissions["resourcerequest"] = true;
      permissions["workrequest"] = false;
      permissions["moneyrequest"] = true;
      permissions["requestmoneyfromcounterparties"] = false;
      permissions["paymoneytocounterparties"] = false;
    }

    return permissions;
  }, [permissionsData]);

  // Role'ga qarab menu item'larni filtrlash
  // Role'ga qarab menu item'larni filtrlash
  const navMain = useMemo(() => {
    if (!user || !user.roles || user.roles.length === 0) {
      return [];
    }
    const filtered = filterMenuItemsByRole(allMenuItems, user.roles);

    // Warehouseman uchun "Ресурс борд" birinchi bo'lsin
    const isWarehouseman = user.roles.some(
      (r) => String(r).toUpperCase() === "WAREHOUSEMAN",
    );

    if (isWarehouseman) {
      const resourceBoard = filtered.find((i) => i.url === "/resource-board");
      if (resourceBoard) {
        return [
          resourceBoard,
          ...filtered.filter((i) => i.url !== "/resource-board"),
        ];
      }
    }

    // ACCOUNTANT uchun "Пул сўровлари" birinchi bo'lsin
    if (user.roles.some((r) => String(r).toUpperCase() === "ACCOUNTANT")) {
      const requestMoney = filtered.find((i) => i.url === "/request-money");
      if (requestMoney) {
        return [
          requestMoney,
          ...filtered.filter((i) => i.url !== "/request-money"),
        ];
      }
    }

    return filtered;
  }, [user]);

  const handleLogoutClick = useCallback(() => {
    setShowLogoutDialog(true);
  }, []);

  const handleLogoutConfirm = useCallback(() => {
    logout();
    setShowLogoutDialog(false);
  }, [logout]);

  return (
    <Sidebar {...props} collapsible="icon" className="z-50" ref={props.ref}>
      {/* Yuqori qism */}
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              onClick={toggleSidebar}
              className="w-full flex items-center gap-2 hover:bg-sidebar-accent"
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground flex-shrink-0">
                <Building2 className="size-4" />
              </div>
              <div className="flex flex-col leading-tight flex-1 min-w-0">
                <span className="font-semibold truncate">Build ERP</span>
                <span className="text-xs text-muted-foreground">v1.0.0</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* Asosiy menyu */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {navMain.map((item) => {
              const isRequisitions = item.title === "Заявкалар";
              const isTasks = item.title === "Ишлар";
              const isResources = item.title === "Ресурслар";
              const isResourceEstimates = item.title === "Ресурслар сметаси";
              const isResourceBoard = item.url === "/resource-board";
              const isRequests = item.title === "Заявкалар";
              const isSettings = item.title === "Созламалар";
              const Icon = item.icon;

              // Ишлар dropdown
              if (isTasks) {
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      onClick={() => {
                        // Agar sidebar collapsed bo'lsa, to'g'ridan-to'g'ri /tasks/works ga o't
                        if (state === "collapsed") {
                          navigate("/tasks/works");
                        } else {
                          setIsTasksDropdownOpen(!isTasksDropdownOpen);
                        }
                      }}
                      tooltip={item.title}
                      className="w-full flex items-center gap-2 rounded-md px-3 py-3 text-base font-medium transition-colors hover:text-foreground hover:bg-accent"
                    >
                      <ClipboardList size={10} />
                      <span className="flex-1 text-left text-lg font-medium">
                        {item.title}
                      </span>
                      {isTasksDropdownOpen ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )}
                    </SidebarMenuButton>
                    {isTasksDropdownOpen && (
                      <SidebarMenuSub>
                        <SidebarMenuSubItem>
                          <NavLink to="/tasks/works">
                            {({ isActive }) => (
                              <SidebarMenuSubButton asChild isActive={isActive}>
                                <span className="flex items-center gap-2">
                                  <ClipboardList className="size-4" />
                                  <span>Ишлар</span>
                                </span>
                              </SidebarMenuSubButton>
                            )}
                          </NavLink>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <NavLink to="/tasks/work-plan">
                            {({ isActive }) => (
                              <SidebarMenuSubButton asChild isActive={isActive}>
                                <span className="flex items-center gap-2">
                                  <CalendarCheck className="size-4" />
                                  <span>Ишлар режаси</span>
                                </span>
                              </SidebarMenuSubButton>
                            )}
                          </NavLink>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <NavLink to="/tasks/work-types">
                            {({ isActive }) => (
                              <SidebarMenuSubButton asChild isActive={isActive}>
                                <span className="flex items-center gap-2">
                                  <ListChecks className="size-4" />
                                  <span>Иш турлари рўйхати</span>
                                </span>
                              </SidebarMenuSubButton>
                            )}
                          </NavLink>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <NavLink to="/tasks/work-categories">
                            {({ isActive }) => (
                              <SidebarMenuSubButton asChild isActive={isActive}>
                                <span className="flex items-center gap-2">
                                  <Building2 className="size-4" />
                                  <span>Иш бўлимлари</span>
                                </span>
                              </SidebarMenuSubButton>
                            )}
                          </NavLink>
                        </SidebarMenuSubItem>
                      </SidebarMenuSub>
                    )}
                  </SidebarMenuItem>
                );
              }

              // Ресурслар dropdown
              if (isResources) {
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      onClick={() => {
                        // Agar sidebar collapsed bo'lsa, to'g'ridan-to'g'ri /resources?tab=material ga o't
                        if (state === "collapsed") {
                          navigate("/resources?tab=material");
                        } else {
                          setIsResourcesDropdownOpen(!isResourcesDropdownOpen);
                        }
                      }}
                      tooltip={item.title}
                      className="w-full flex items-center gap-2 rounded-md px-3 py-3 text-base font-medium transition-colors hover:text-foreground hover:bg-accent"
                    >
                      <Database className="size-5" />
                      <span className="flex-1 text-left text-lg font-medium">
                        {item.title}
                      </span>
                      {isResourcesDropdownOpen ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )}
                    </SidebarMenuButton>
                    {isResourcesDropdownOpen && (
                      <SidebarMenuSub>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname === "/resources" &&
                              searchParams.get("tab") === "material"
                            }
                          >
                            <NavLink
                              to="/resources?tab=material"
                              className="flex items-center gap-2"
                            >
                              <Boxes className="size-4" />
                              <span>Материаллар</span>
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname === "/resources" &&
                              searchParams.get("tab") === "instrument"
                            }
                          >
                            <NavLink
                              to="/resources?tab=instrument"
                              className="flex items-center gap-2"
                            >
                              <Wrench className="size-4" />
                              <span>Инструментлар</span>
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname === "/resources" &&
                              searchParams.get("tab") === "technique"
                            }
                          >
                            <NavLink
                              to="/resources?tab=technique"
                              className="flex items-center gap-2"
                            >
                              <Cpu className="size-4" />
                              <span>Техникалар</span>
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      </SidebarMenuSub>
                    )}
                  </SidebarMenuItem>
                );
              }

              // Ресурслар сметаси dropdown
              if (isResourceEstimates) {
                // Warehouseman uchun ruxsat berilgan tablar
                const isWarehouseman = user?.roles.some(
                  (role) => String(role).toUpperCase() === "WAREHOUSEMAN",
                );

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      onClick={() => {
                        // Agar sidebar collapsed bo'lsa
                        if (state === "collapsed") {
                          // Warehouseman uchun material tabiga, boshqalar uchun all tabiga yo'naltirish
                          const defaultTab = isWarehouseman
                            ? "material"
                            : "all";
                          navigate(`/resource-estimates?tab=${defaultTab}`);
                        } else {
                          setIsResourceEstimatesDropdownOpen(
                            !isResourceEstimatesDropdownOpen,
                          );
                        }
                      }}
                      tooltip={item.title}
                      className="w-full flex items-center gap-2 rounded-md px-3 py-3 text-base font-medium transition-colors hover:text-foreground hover:bg-accent"
                    >
                      <FileSpreadsheet className="size-5" />
                      <span className="flex-1 text-left text-[18px] font-medium">
                        {item.title}
                      </span>
                      {isResourceEstimatesDropdownOpen ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )}
                    </SidebarMenuButton>
                    {isResourceEstimatesDropdownOpen && (
                      <SidebarMenuSub>
                        {/* Барчаси - Warehouseman uchun yashirin */}
                        {!isWarehouseman && (
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton
                              asChild
                              isActive={
                                location.pathname === "/resource-estimates" &&
                                searchParams.get("tab") === "all"
                              }
                            >
                              <NavLink
                                to="/resource-estimates?tab=all"
                                className="flex items-center gap-2"
                              >
                                <PackageSearch className="size-4" />
                                <span>Барчаси</span>
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        )}

                        {/* Материаллар - Hammaga ko'rinadi */}
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname === "/resource-estimates" &&
                              searchParams.get("tab") === "material"
                            }
                          >
                            <NavLink
                              to="/resource-estimates?tab=material"
                              className="flex items-center gap-2"
                            >
                              <Boxes className="size-4" />
                              <span>Материаллар</span>
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>

                        {/* Инструментлар - Hammaga ko'rinadi */}
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname === "/resource-estimates" &&
                              searchParams.get("tab") === "instrument"
                            }
                          >
                            <NavLink
                              to="/resource-estimates?tab=instrument"
                              className="flex items-center gap-2"
                            >
                              <Wrench className="size-4" />
                              <span>Инструментлар</span>
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>

                        {/* Техникалар - Hammaga ko'rinadi */}
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname === "/resource-estimates" &&
                              searchParams.get("tab") === "technology"
                            }
                          >
                            <NavLink
                              to="/resource-estimates?tab=technology"
                              className="flex items-center gap-2"
                            >
                              <Cpu className="size-4" />
                              <span>Техникалар</span>
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>

                        {/* Маош - Warehouseman uchun yashirin */}
                        {!isWarehouseman && (
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton
                              asChild
                              isActive={
                                location.pathname === "/resource-estimates" &&
                                searchParams.get("tab") === "salary"
                              }
                            >
                              <NavLink
                                to="/resource-estimates?tab=salary"
                                className="flex items-center gap-2"
                              >
                                <Banknote className="size-4" />
                                <span>Маош</span>
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        )}

                        {/* Бошқалар - Warehouseman uchun yashirin */}
                        {!isWarehouseman && (
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton
                              asChild
                              isActive={
                                location.pathname === "/resource-estimates" &&
                                searchParams.get("tab") === "other"
                              }
                            >
                              <NavLink
                                to="/resource-estimates?tab=other"
                                className="flex items-center gap-2"
                              >
                                <Layers className="size-4" />
                                <span>Бошқалар</span>
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        )}
                      </SidebarMenuSub>
                    )}
                  </SidebarMenuItem>
                );
              }

              // Resurs board - oddiy menu item
              if (isResourceBoard) {
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      tooltip={item.title}
                      isActive={location.pathname === item.url}
                    >
                      <NavLink
                        to={item.url}
                        className={({ isActive }) =>
                          `flex items-center gap-2 rounded-md px-3 py-3 transition-colors ${
                            isActive
                              ? "bg-sidebar-primary/10 text-sidebar-primary"
                              : "text-muted-foreground hover:text-foreground hover:bg-accent"
                          }`
                        }
                      >
                        <Columns3 />
                        <span className="flex-1 text-lg font-medium">
                          {item.title}
                        </span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              }

              // Pul so'rovlari - oddiy menu item (request-money sahifasi)
              if (item.url === "/request-money") {
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      tooltip={item.title}
                      isActive={location.pathname === item.url}
                    >
                      <NavLink
                        to={item.url}
                        className={({ isActive }) =>
                          `flex items-center gap-2 rounded-md px-3 py-3 transition-colors ${
                            isActive
                              ? "bg-sidebar-primary/10 text-sidebar-primary"
                              : "text-muted-foreground hover:text-foreground hover:bg-accent"
                          }`
                        }
                      >
                        <DollarSign />
                        <span className="flex-1 text-lg font-medium">
                          {item.title}
                        </span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              }

              // Заявкалар dropdown
              if (isRequests) {
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      onClick={() => {
                        // Agar sidebar collapsed bo'lsa, to'g'ridan-to'g'ri /requests?t=workrequest ga o't
                        if (state === "collapsed") {
                          navigate("/requests?t=workrequest");
                        } else {
                          setIsRequestsDropdownOpen(!isRequestsDropdownOpen);
                        }
                      }}
                      tooltip={item.title}
                      className="w-full flex items-center gap-2 rounded-md px-3 py-3 text-base font-medium transition-colors hover:text-foreground hover:bg-accent"
                    >
                      <FileText className="size-5" />
                      <span className="flex-1 text-left text-lg font-medium">
                        {item.title}
                      </span>
                      {isRequestsDropdownOpen ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )}
                      {requisitionsCount > 0 && (
                        <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-semibold text-white bg-red-500 rounded-full">
                          {requisitionsCount}
                        </span>
                      )}
                    </SidebarMenuButton>
                    {isRequestsDropdownOpen && (
                      <SidebarMenuSub>
                        {hasPermission.workrequest && (
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton
                              asChild
                              isActive={
                                location.pathname === "/requests" &&
                                (searchParams.get("t") === "workrequest" ||
                                  (!searchParams.get("t") &&
                                    location.pathname === "/requests"))
                              }
                            >
                              <NavLink
                                to="/requests?t=workrequest"
                                className="flex items-center gap-2"
                              >
                                <ClipboardList className="size-4" />
                                <span className="flex-1">Иш сўровлари</span>
                                {(requestsTabCounts["workrequest"] ?? 0) >
                                  0 && (
                                  <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-semibold text-white bg-red-500 rounded-full">
                                    {requestsTabCounts["workrequest"]}
                                  </span>
                                )}
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        )}
                        {hasPermission.resourcerequest && (
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton
                              asChild
                              className="h-10"
                              isActive={
                                location.pathname === "/requests" &&
                                searchParams.get("t") === "resourcerequest"
                              }
                            >
                              <NavLink
                                to="/requests?t=resourcerequest"
                                className="flex items-center gap-2"
                              >
                                <Package className="size-4" />
                                <span className="flex-1">Ресурслар сўрови</span>
                                {(requestsTabCounts["resourcerequest"] ?? 0) >
                                  0 && (
                                  <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-semibold text-white bg-red-500 rounded-full">
                                    {requestsTabCounts["resourcerequest"]}
                                  </span>
                                )}
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        )}
                        {hasPermission.moneyrequest && (
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton
                              asChild
                              isActive={
                                location.pathname === "/requests" &&
                                searchParams.get("t") === "moneyrequest"
                              }
                            >
                              <NavLink
                                to="/requests?t=moneyrequest"
                                className="flex items-center gap-2"
                              >
                                <DollarSign className="size-4" />
                                <span className="flex-1">Пул сўровлари</span>
                                {(requestsTabCounts["moneyrequest"] ?? 0) >
                                  0 && (
                                  <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-semibold text-white bg-red-500 rounded-full">
                                    {requestsTabCounts["moneyrequest"]}
                                  </span>
                                )}
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        )}
                        {hasPermission.requestmoneyfromcounterparties && (
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton
                              asChild
                              className="h-10"
                              isActive={
                                location.pathname === "/requests" &&
                                searchParams.get("t") ===
                                  "requestmoneyfromcounterparties"
                              }
                            >
                              <NavLink
                                to="/requests?t=requestmoneyfromcounterparties"
                                className="flex items-center gap-2"
                              >
                                <Layers className="size-4" />
                                <span className="flex-1">
                                  Контрагентларга пул сўрови
                                </span>
                                {(requestsTabCounts[
                                  "requestmoneyfromcounterparties"
                                ] ?? 0) > 0 && (
                                  <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-semibold text-white bg-red-500 rounded-full">
                                    {
                                      requestsTabCounts[
                                        "requestmoneyfromcounterparties"
                                      ]
                                    }
                                  </span>
                                )}
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        )}
                        {hasPermission.paymoneytocounterparties && (
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton
                              asChild
                              isActive={
                                location.pathname === "/requests" &&
                                searchParams.get("t") ===
                                  "paymoneytocounterparties"
                              }
                              className="h-10"
                            >
                              <NavLink
                                to="/requests?t=paymoneytocounterparties"
                                className="flex items-center gap-2 "
                              >
                                <Layers className="size-4" />
                                <span className="flex-1">
                                  Контрагентларга пул бериш
                                </span>
                                {(requestsTabCounts[
                                  "paymoneytocounterparties"
                                ] ?? 0) > 0 && (
                                  <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-semibold text-white bg-red-500 rounded-full">
                                    {
                                      requestsTabCounts[
                                        "paymoneytocounterparties"
                                      ]
                                    }
                                  </span>
                                )}
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        )}
                      </SidebarMenuSub>
                    )}
                  </SidebarMenuItem>
                );
              }

              // Созламалар dropdown
              if (isSettings) {
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      onClick={() => {
                        // Agar sidebar collapsed bo'lsa, to'g'ridan-to'g'ri /settings?tab=currency ga o't
                        if (state === "collapsed") {
                          navigate("/settings?tab=currency");
                        } else {
                          setIsSettingsDropdownOpen(!isSettingsDropdownOpen);
                        }
                      }}
                      tooltip={item.title}
                      className="w-full flex items-center gap-2 rounded-md px-3 py-3 text-base font-medium transition-colors hover:text-foreground hover:bg-accent"
                    >
                      <Settings className="size-5" />
                      <span className="flex-1 text-left text-lg font-medium">
                        {item.title}
                      </span>
                      {isSettingsDropdownOpen ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )}
                    </SidebarMenuButton>

                    {/* 
                    
                    <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname === '/resource-estimates' &&
                              searchParams.get('tab') === 'all'
                            }
                          >
                            <NavLink
                              to="/resource-estimates?tab=all"
                              className="flex items-center gap-2"
                            >
                              <PackageSearch className="size-4" />
                              <span>Барчаси</span>
                            </NavLink>
                          </SidebarMenuSubButton>
                    
                    */}

                    {isSettingsDropdownOpen && (
                      <SidebarMenuSub>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname == "/settings" &&
                              searchParams.get("tab") === "currency"
                            }
                          >
                            <NavLink to="/settings?tab=currency">
                              <DollarSign className="size-4" />
                              <span>Пул турлари</span>
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname == "/settings" &&
                              searchParams.get("tab") === "measurements"
                            }
                          >
                            <NavLink to="/settings?tab=measurements">
                              <Ruler className="size-4" />
                              <span>Бирликлар</span>
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname == "/settings" &&
                              searchParams.get("tab") === "tags"
                            }
                          >
                            <NavLink to="/settings?tab=tags">
                              <Tag className="size-4" />
                              <span>Теглар</span>
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname == "/settings" &&
                              searchParams.get("tab") === "warehouses"
                            }
                          >
                            <NavLink to="/settings?tab=warehouses">
                              <Warehouse className="size-4" />
                              <span>Омборхоналар</span>
                            </NavLink>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      </SidebarMenuSub>
                    )}
                  </SidebarMenuItem>
                );
              }

              // Oddiy menu item'lar
              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    tooltip={item.title}
                    isActive={location.pathname === item.url}
                  >
                    <NavLink
                      to={item.url}
                      className={({ isActive }) =>
                        `flex items-center gap-2 rounded-md px-3 py-3 transition-colors ${
                          isActive
                            ? "bg-sidebar-primary/10 text-sidebar-primary"
                            : "text-muted-foreground hover:text-foreground hover:bg-accent"
                        }`
                      }
                    >
                      <Icon />
                      <span className="flex-1 text-lg font-medium">
                        {item.title}
                      </span>
                      {isRequisitions && requisitionsCount > 0 && (
                        <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-semibold text-white bg-red-500 rounded-full">
                          {requisitionsCount}
                        </span>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      {/* Pastki qism — Foydalanuvchi ma'lumotlari va Logout tugmasi */}
      <SidebarFooter>
        <SidebarMenu>
          {user && (
            <SidebarMenuItem>
              {/* Bitta card ichida foydalanuvchi ma'lumotlari va chiqish tugmasi */}
              <div className="pb-2">
                {/* Bitta qatorda: chapda ma'lumotlar, o'ngda chiqish tugmasi */}
                <div className="flex items-center gap-3">
                  {/* Avatar - rolning birinchi harfi */}
                  <button
                    onClick={() => setShowPasswordDialog(true)}
                    className="flex aspect-square size-10 items-center justify-center rounded-full bg-blue-600 text-white font-semibold flex-shrink-0 hover:bg-blue-700 transition-colors cursor-pointer"
                    title="Parolni o'zgartirish"
                  >
                    {user.roles && user.roles.length > 0
                      ? user.roles[0].charAt(0).toUpperCase()
                      : "U"}
                  </button>
                  {/* Foydalanuvchi ma'lumotlari */}
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="font-semibold text-sm truncate">
                      {user.username || "Foydalanuvchi"}
                    </span>
                    {user.roles && user.roles.length > 0 && (
                      <span className="text-xs text-muted-foreground truncate">
                        {user.roles.map(getRoleNameUz).join(", ")}
                      </span>
                    )}
                  </div>
                  {/* Chiqish tugmasi - faqat icon */}
                  {state === "expanded" && (
                    <button
                      onClick={handleLogoutClick}
                      className="flex items-center justify-center size-8 rounded-md text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors flex-shrink-0"
                      title="Чиқиш"
                    >
                      <LogOut className="size-4" />
                    </button>
                  )}
                </div>
              </div>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarFooter>

      {/* Collapsed versiya */}
      <SidebarRail />

      {/* Chiqish tasdiqlash dialogi */}
      <ConfirmDialog
        open={showLogoutDialog}
        onOpenChange={setShowLogoutDialog}
        onConfirm={handleLogoutConfirm}
        title="Ростан чиқишни хоҳлайсизми?"
        description="Тизимдан чиқишни тасдиқлайсизми?"
        confirmText="Тасдиқлаш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />

      {/* Parol o'zgartirish dialogi */}
      <ChangePasswordDialog
        open={showPasswordDialog}
        onOpenChange={setShowPasswordDialog}
      />
    </Sidebar>
  );
});
