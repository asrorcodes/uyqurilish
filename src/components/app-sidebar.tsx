import * as React from "react";
import {
  Building2,
  Users,
  MapPin,
  ClipboardList,
  Database,
  ArrowLeftRight,
  Shield,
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
  DollarSign,
  Ruler,
  Tag,
  Warehouse,
  LayoutDashboard,
  UserCog,
  Columns3,
  History,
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
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { ChangePasswordDialog } from "@/features/auth/components/ChangePasswordDialog";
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
  { title: "Кирим-чиқим", url: "/finance", icon: ArrowLeftRight },
  { title: "Инвентар тарихи", url: "/inventory-history", icon: History },
  { title: "Рухсатлар", url: "/permissions", icon: Shield },
  { title: "Контрагентлар", url: "/contractors", icon: Handshake },
  { title: "Ишчилар", url: "/accountants", icon: Users },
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
  const [isTasksDropdownOpen, setIsTasksDropdownOpen] = useState(true);
  const [isResourcesDropdownOpen, setIsResourcesDropdownOpen] = useState(true);
  const [isSettingsDropdownOpen, setIsSettingsDropdownOpen] = useState(true);
  const [isRequestMoneyDropdownOpen, setIsRequestMoneyDropdownOpen] =
    useState(true);

  // Tasks dropdown'ni avtomatik ochish agar tasks sahifasida bo'lsa
  useEffect(() => {
    if (location.pathname.startsWith("/tasks/")) {
      setIsTasksDropdownOpen(true);
    }
    if (location.pathname === "/resources") {
      setIsResourcesDropdownOpen(true);
    }
    if (location.pathname === "/settings") {
      setIsSettingsDropdownOpen(true);
    }
    if (location.pathname === "/request-money") {
      setIsRequestMoneyDropdownOpen(true);
    }
  }, [location.pathname]);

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
                <span className="text-xs text-muted-foreground">v1.0.4</span>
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
              const isTasks = item.title === "Ишлар";
              const isResources = item.title === "Ресурслар";
              const isSupplier = user?.roles?.some(
                (r) => String(r).toUpperCase() === "SUPPLIER",
              );
              const isResourceBoard = item.url === "/resource-board";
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
                              <SidebarMenuSubButton
                                asChild
                                isActive={isActive}
                                className={
                                  isActive ? "!bg-gray-200 font-semibold" : ""
                                }
                              >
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
                              <SidebarMenuSubButton
                                asChild
                                isActive={isActive}
                                className={
                                  isActive ? "!bg-gray-200 font-semibold" : ""
                                }
                              >
                                <span className="flex items-center gap-2">
                                  <CalendarCheck className="size-4" />
                                  <span>Смета</span>
                                </span>
                              </SidebarMenuSubButton>
                            )}
                          </NavLink>
                        </SidebarMenuSubItem>
                        <SidebarMenuSubItem>
                          <NavLink to="/tasks/work-types">
                            {({ isActive }) => (
                              <SidebarMenuSubButton
                                asChild
                                isActive={isActive}
                                className={
                                  isActive ? "!bg-gray-200 font-semibold" : ""
                                }
                              >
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
                              <SidebarMenuSubButton
                                asChild
                                isActive={isActive}
                                className={
                                  isActive ? "!bg-gray-200 font-semibold" : ""
                                }
                              >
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
                            className={
                              location.pathname === "/resources" &&
                              searchParams.get("tab") === "material"
                                ? "!bg-gray-200 font-semibold"
                                : ""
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
                            className={
                              location.pathname === "/resources" &&
                              searchParams.get("tab") === "instrument"
                                ? "!bg-gray-200 font-semibold"
                                : ""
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
                        {!isSupplier && (
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton
                              asChild
                              isActive={
                                location.pathname === "/resources" &&
                                searchParams.get("tab") === "technique"
                              }
                              className={
                                location.pathname === "/resources" &&
                                searchParams.get("tab") === "technique"
                                  ? "!bg-gray-200 font-semibold"
                                  : ""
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
                      className={
                        location.pathname === item.url
                          ? "!bg-gray-200 font-semibold"
                          : ""
                      }
                    >
                      <NavLink
                        to={item.url}
                        className="flex items-center gap-2 rounded-md px-3 py-3 transition-colors hover:bg-accent"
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

              // Pul so'rovlari
              const isRequestMoney = item.url === "/request-money";
              if (isRequestMoney) {
                const isAccountant = user?.roles?.some(
                  (r) => String(r).toUpperCase() === "ACCOUNTANT",
                );

                if (isAccountant) {
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        onClick={() => {
                          if (state === "collapsed") {
                            navigate("/request-money?type=WORK_ORDER");
                          } else {
                            setIsRequestMoneyDropdownOpen(
                              !isRequestMoneyDropdownOpen,
                            );
                          }
                        }}
                        tooltip={item.title}
                        className="w-full flex items-center gap-2 rounded-md px-3 py-3 text-base font-medium transition-colors hover:text-foreground hover:bg-accent"
                      >
                        <DollarSign className="size-5" />
                        <span className="flex-1 text-left text-lg font-medium">
                          {item.title}
                        </span>
                        {isRequestMoneyDropdownOpen ? (
                          <ChevronDown className="size-4" />
                        ) : (
                          <ChevronRight className="size-4" />
                        )}
                      </SidebarMenuButton>

                      {isRequestMoneyDropdownOpen && (
                        <SidebarMenuSub>
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton
                              asChild
                              isActive={
                                location.pathname === "/request-money" &&
                                searchParams.get("type") === "WORK_ORDER"
                              }
                              className={
                                location.pathname === "/request-money" &&
                                searchParams.get("type") === "WORK_ORDER"
                                  ? "!bg-gray-200 font-semibold"
                                  : ""
                              }
                            >
                              <NavLink
                                to="/request-money?type=WORK_ORDER"
                                className="flex items-center gap-2"
                              >
                                <ClipboardList className="size-4" />
                                <span>Ишлар</span>
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                          <SidebarMenuSubItem>
                            <SidebarMenuSubButton
                              asChild
                              isActive={
                                location.pathname === "/request-money" &&
                                searchParams.get("type") === "COUNTER_PARTY"
                              }
                              className={
                                location.pathname === "/request-money" &&
                                searchParams.get("type") === "COUNTER_PARTY"
                                  ? "!bg-gray-200 font-semibold"
                                  : ""
                              }
                            >
                              <NavLink
                                to="/request-money?type=COUNTER_PARTY"
                                className="flex items-center gap-2"
                              >
                                <Handshake className="size-4" />
                                <span>Контрагентлар</span>
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        </SidebarMenuSub>
                      )}
                    </SidebarMenuItem>
                  );
                }

                // Agar ACCOUNTANT bo'lmasa eski odatiy knopka render bo'ladi
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      tooltip={item.title}
                      isActive={location.pathname === item.url}
                      className={
                        location.pathname === item.url
                          ? "!bg-gray-200 font-semibold"
                          : ""
                      }
                    >
                      <NavLink
                        to={item.url}
                        className="flex items-center gap-2 rounded-md px-3 py-3 transition-colors hover:bg-accent"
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

                    {isSettingsDropdownOpen && (
                      <SidebarMenuSub>
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={
                              location.pathname == "/settings" &&
                              searchParams.get("tab") === "currency"
                            }
                            className={
                              location.pathname == "/settings" &&
                              searchParams.get("tab") === "currency"
                                ? "!bg-gray-200 font-semibold"
                                : ""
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
                            className={
                              location.pathname == "/settings" &&
                              searchParams.get("tab") === "measurements"
                                ? "!bg-gray-200 font-semibold"
                                : ""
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
                            className={
                              location.pathname == "/settings" &&
                              searchParams.get("tab") === "tags"
                                ? "!bg-gray-200 font-semibold"
                                : ""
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
                            className={
                              location.pathname == "/settings" &&
                              searchParams.get("tab") === "warehouses"
                                ? "!bg-gray-200 font-semibold"
                                : ""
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
                    className={
                      location.pathname === item.url
                        ? "!bg-gray-200 font-semibold"
                        : ""
                    }
                  >
                    <NavLink
                      to={item.url}
                      className="flex items-center gap-2 rounded-md px-3 py-3 transition-colors hover:bg-accent"
                    >
                      <Icon />
                      <span className="flex-1 text-lg font-medium">
                        {item.title}
                      </span>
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
