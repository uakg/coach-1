import { Outlet, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";
import {
  LayoutDashboard,
  Dumbbell,
  Heart,
  TestTubes,
  User,
  MessageCircle,
  LogOut,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useIsMobile } from "@/hooks/use-mobile";

const navItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Training", url: "/training", icon: Dumbbell },
  { title: "Körperdaten", url: "/body", icon: Heart },
  { title: "Blutwerte", url: "/lab", icon: TestTubes },
  { title: "Profil", url: "/profile", icon: User },
  { title: "KI-Coach", url: "/coach", icon: MessageCircle },
];

const mobileNavItems = [
  { title: "Home", url: "/", icon: LayoutDashboard },
  { title: "Training", url: "/training", icon: Dumbbell },
  { title: "Körper", url: "/body", icon: Heart },
  { title: "Labor", url: "/lab", icon: TestTubes },
  { title: "Coach", url: "/coach", icon: MessageCircle },
  { title: "Profil", url: "/profile", icon: User },
];

function DesktopSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { signOut } = useAuth();

  return (
    <Sidebar collapsible="icon">
      <div className="flex h-14 items-center px-4 border-b border-border">
        {!collapsed && (
          <span className="text-xl font-display font-bold text-primary tracking-tight">
            CoachIQ
          </span>
        )}
        {collapsed && (
          <span className="text-lg font-display font-bold text-primary">C</span>
        )}
      </div>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/"}
                      className="hover:bg-accent/50"
                      activeClassName="bg-accent text-primary font-medium"
                    >
                      <item.icon className="mr-2 h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <div className="mt-auto p-2 border-t border-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={signOut} className="text-muted-foreground hover:text-destructive">
              <LogOut className="mr-2 h-4 w-4 shrink-0" />
              {!collapsed && <span>Abmelden</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </div>
    </Sidebar>
  );
}

function MobileBottomNav() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t border-border bg-card/95 backdrop-blur-sm md:hidden">
      {mobileNavItems.map((item) => {
        const isActive =
          item.url === "/"
            ? location.pathname === "/"
            : location.pathname.startsWith(item.url);
        return (
          <NavLink
            key={item.title}
            to={item.url}
            end={item.url === "/"}
            className="flex flex-col items-center gap-0.5 text-muted-foreground transition-colors px-1"
            activeClassName="text-primary"
          >
            <item.icon className="h-5 w-5" />
            <span className="text-[9px] leading-tight">{item.title}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export default function AppLayout() {
  const isMobile = useIsMobile();
  const { user, isReady } = useAuth();

  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        {!isMobile && <DesktopSidebar />}
        <div className="flex-1 flex flex-col min-w-0">
          {!isMobile && (
            <header className="h-14 flex items-center border-b border-border px-4">
              <SidebarTrigger />
            </header>
          )}
          <main className="flex-1 p-4 md:p-6 pb-20 md:pb-6 overflow-auto">
            <Outlet />
          </main>
          {isMobile && <MobileBottomNav />}
        </div>
      </div>
    </SidebarProvider>
  );
}
