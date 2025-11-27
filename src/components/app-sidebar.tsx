import * as React from 'react';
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
  BarChart3,
  Handshake,
  Settings,
  LogOut,
} from 'lucide-react';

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
} from '@/components/ui/sidebar';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { filterMenuItemsByRole } from '@/shared/config/routePermissions';
import { useMemo, useState, useCallback, memo, useEffect } from 'react';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { ChangePasswordDialog } from '@/features/auth/components/ChangePasswordDialog';
import { getRequisitionsCounts } from '@/features/requests/api/requisitionsApi';

// Rol nomlarini o'zbek tiliga tarjima qilish
const getRoleNameUz = (role: string): string => {
  const roleMap: Record<string, string> = {
    ADMIN: 'Админ',
    PTO: 'ПТО',
    ACCOUNTANT: 'Бухгалтер',
    FOREMAN: 'Прораб',
    SUPPLIER: 'Таъминотчи',
    CHIEF: 'Бригадир',
    WAREHOUSEMAN: 'Омборчи',
  };
  return roleMap[role.toUpperCase()] || role;
};

// ERP тизими учун меню маълумотлари
const allMenuItems = [
  { title: 'Ходимлар', url: '/employees', icon: Users },
  { title: 'Бригадирлар', url: '/chiefs', icon: Users },
  { title: 'Объектлар', url: '/objects', icon: MapPin },
  { title: 'Ишлар', url: '/tasks/works', icon: ClipboardList },
  { title: 'Ресурслар', url: '/resources', icon: Database },
  {
    title: 'Ресурслар сметаси',
    url: '/resource-estimates',
    icon: FileSpreadsheet,
  },
  { title: 'Кирим-чиқим', url: '/finance', icon: ArrowLeftRight },
  { title: 'Рухсатлар', url: '/permissions', icon: Shield },
  { title: 'Заявкалар', url: '/requests', icon: FileText },
  { title: 'Хисоботлар', url: '/reports', icon: BarChart3 },
  { title: 'Контрагентлар', url: '/contractors', icon: Handshake },
  { title: 'Созламалар', url: '/settings', icon: Settings },
];

export const AppSidebar = memo(function AppSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const { logout, user } = useAuthStore();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [requisitionsCount, setRequisitionsCount] = useState<number>(0);

  // Requisitions counts ni olish
  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const response = await getRequisitionsCounts();
        // Faqat SEND va PENDING statuslaridagi countlarni yig'ish
        const totalCount = response.data.reduce((sum, item) => {
          const statusUpper = item.status.toUpperCase();
          if (statusUpper === 'SEND' || statusUpper === 'PENDING') {
            return sum + item.count;
          }
          return sum;
        }, 0);
        setRequisitionsCount(totalCount);
      } catch (error) {
        console.error('Requisitions counts olishda xatolik:', error);
        setRequisitionsCount(0);
      }
    };

    if (user) {
      fetchCounts();
      // Har 30 soniyada yangilash
      const interval = setInterval(fetchCounts, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  // Role'ga qarab menu item'larni filtrlash
  const navMain = useMemo(() => {
    if (!user || !user.roles || user.roles.length === 0) {
      return [];
    }
    return filterMenuItemsByRole(allMenuItems, user.roles);
  }, [user]);

  const handleLogoutClick = useCallback(() => {
    setShowLogoutDialog(true);
  }, []);

  const handleLogoutConfirm = useCallback(() => {
    logout();
    setShowLogoutDialog(false);
  }, [logout]);

  return (
    <Sidebar {...props}>
      {/* Yuqori qism */}
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <span className="flex items-center gap-2">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Building2 className="size-4" />
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="font-semibold">ERP Тизими</span>
                  <span className="text-xs text-muted-foreground">v1.0.0</span>
                </div>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* Asosiy menyu */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {navMain.map((item) => {
              const isRequisitions = item.title === 'Заявкалар';
              return (
                <SidebarMenuItem key={item.title}>
                  <NavLink
                    to={item.url}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-md px-3 py-3 text-base font-medium transition-colors ${
                        isActive
                          ? 'bg-sidebar-primary/10 text-sidebar-primary'
                          : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                      }`
                    }
                  >
                    <item.icon className="size-5" />
                    <span className="flex-1">{item.title}</span>
                    {isRequisitions && requisitionsCount > 0 && (
                      <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-semibold text-white bg-red-500 rounded-full">
                        {requisitionsCount}
                      </span>
                    )}
                  </NavLink>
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
              <div className="p-3">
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
                      : 'U'}
                  </button>
                  {/* Foydalanuvchi ma'lumotlari */}
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="font-semibold text-sm truncate">
                      {user.username || 'Foydalanuvchi'}
                    </span>
                    {user.roles && user.roles.length > 0 && (
                      <span className="text-xs text-muted-foreground truncate">
                        {user.roles.map(getRoleNameUz).join(', ')}
                      </span>
                    )}
                  </div>
                  {/* Chiqish tugmasi - faqat icon */}
                  <button
                    onClick={handleLogoutClick}
                    className="flex items-center justify-center size-8 rounded-md text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors flex-shrink-0"
                    title="Чиқиш"
                  >
                    <LogOut className="size-4" />
                  </button>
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
