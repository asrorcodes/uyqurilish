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
  BarChart3,
  Handshake,
  Settings,
  LogOut,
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
} from "@/components/ui/sidebar";
import { NavLink } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { filterMenuItemsByRole } from "@/shared/config/routePermissions";
import { useMemo } from "react";

// ERP тизими учун меню маълумотлари
const allMenuItems = [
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
  { title: "Хисоботлар", url: "/reports", icon: BarChart3 },
  { title: "Контрагентлар", url: "/contractors", icon: Handshake },
  { title: "Созламалар", url: "/settings", icon: Settings },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { logout, user } = useAuthStore();

  // Role'ga qarab menu item'larni filtrlash
  const navMain = useMemo(() => {
    if (!user || !user.roles || user.roles.length === 0) {
      return [];
    }
    return filterMenuItemsByRole(allMenuItems, user.roles);
  }, [user]);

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
            {navMain.map((item) => (
              <SidebarMenuItem key={item.title}>
                <NavLink
                  to={item.url}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-md px-3 py-3 text-base font-medium transition-colors ${
                      isActive
                        ? "bg-sidebar-primary/10 text-sidebar-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    }`
                  }
                >
                  <item.icon className="size-5" />
                  <span>{item.title}</span>
                </NavLink>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      {/* Pastki qism — Logout tugmasi */}
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="text-red-600  hover:text-red-700 hover:bg-red-50">
              <LogOut className="size-4" />
              <span onClick={logout}>Чиқиш</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      {/* Collapsed versiya */}
      <SidebarRail />
    </Sidebar>
  );
}
