import { 
  LayoutDashboard, 
  CalendarPlus, 
  BookOpen, 
  BedDouble, 
  Settings,
  Crown,
  LogOut,
  Building2,
  MonitorSmartphone,
  SprayCan,
  DollarSign,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useProperty } from '@/hooks/useProperty';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useState, useEffect, useRef } from 'react';
import { useUserSettings } from '@/hooks/useUserSettings';

const mainNavItems = [
  { title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard },
  { title: 'Front Desk', url: '/front-desk', icon: MonitorSmartphone },
  { title: 'New Booking', url: '/bookings/new', icon: CalendarPlus },
  { title: 'Bookings', url: '/bookings', icon: BookOpen },
  { title: 'Room Status', url: '/rooms', icon: BedDouble },
  { title: 'Housekeeping', url: '/housekeeping', icon: SprayCan },
  { title: 'Availability', url: '/availability', icon: CalendarPlus },
  { title: 'Rate Calendar', url: '/rate-calendar', icon: DollarSign },
];

const systemNavItems = [
  { title: 'Properties', url: '/properties', icon: Building2, adminOnly: true },
];

export const SIDEBAR_PIN_EVENT = 'palma:sidebar-pin';
const SIDEBAR_PIN_KEY = 'palma-sidebar-pinned';
export function getSidebarPinned() {
  return typeof localStorage !== 'undefined' && localStorage.getItem(SIDEBAR_PIN_KEY) === '1';
}

export function AppSidebar() {
  const { state, isMobile, setOpenMobile, toggleSidebar, setOpen } = useSidebar();
  const collapsed = state === 'collapsed';
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, profile, role, isAdmin } = useAuth();
  const { selectedProperty } = useProperty();
  const { settings: userSettings } = useUserSettings();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [pinned, setPinned] = useState(getSidebarPinned);

  useEffect(() => {
    const h = (e: Event) => {
      const v = Boolean((e as CustomEvent).detail);
      localStorage.setItem(SIDEBAR_PIN_KEY, v ? '1' : '0');
      setPinned(v);
    };
    window.addEventListener(SIDEBAR_PIN_EVENT, h);
    return () => window.removeEventListener(SIDEBAR_PIN_EVENT, h);
  }, []);

  // Auto-expand on hover (desktop only); stays open while pinned or the account menu is open
  useEffect(() => {
    if (!isMobile) {
      setOpen(pinned || isHovered || popoverOpen);
    }
  }, [isHovered, isMobile, setOpen, pinned, popoverOpen]);

  useEffect(() => () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
  }, []);

  const handleMouseEnter = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setIsHovered(false);
    }, 100);
  };

  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    if (path === '/bookings') return location.pathname === '/bookings';
    return location.pathname.startsWith(path);
  };

  const handleNavClick = (url: string) => {
    navigate(url);
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleSignOut = async () => {
    setPopoverOpen(false);
    await signOut();
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleSettingsClick = () => {
    setPopoverOpen(false);
    setIsHovered(false);
    navigate('/settings');
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const filteredSystemNavItems = systemNavItems.filter(
    (item) => !item.adminOnly || isAdmin
  );

  const initials = (profile?.full_name || 'S')
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <Sidebar 
      variant="floating"
      collapsible="icon" 
      className="hidden md:flex"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Header with Logo */}
      <SidebarHeader className={cn(
        "border-b border-sidebar-border p-2 overflow-hidden"
      )}>
        <div className={cn(
          "flex items-center gap-3 min-h-14 px-2 transition-[gap,padding] duration-200 ease-sidebar motion-reduce:transition-none",
          collapsed && !isMobile && "justify-center gap-0 px-0"
        )}>
          <div className={cn(
            "shrink-0 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground flex h-8 w-8"
          )}>
            <Crown className="h-4 w-4" />
          </div>
          <div className={cn(
            "flex flex-col min-w-0 max-w-40 overflow-hidden transition-[opacity,max-width] duration-200 ease-sidebar motion-reduce:transition-none",
            collapsed && !isMobile && "max-w-0 opacity-0 pointer-events-none"
          )} aria-hidden={collapsed && !isMobile}>
              <span className="font-semibold text-sidebar-foreground truncate">
                Palma PMS
              </span>
              <span className="text-xs text-sidebar-foreground/60 capitalize">
                {selectedProperty?.name || 'Property Management'}
              </span>
            </div>
        </div>
      </SidebarHeader>

      <div className="h-px bg-gradient-to-r from-transparent via-sidebar-ring/30 to-transparent" />

      {/* Main Navigation */}
      <SidebarContent className="scrollbar-thin">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.filter(item => !userSettings.hidden_pages.includes(item.url)).map((item) => {
                const active = isActive(item.url);
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.title}
                      onClick={() => handleNavClick(item.url)}
                      className={cn(
                        "cursor-pointer relative gap-3",
                        active && "font-semibold"
                      )}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-sidebar-ring" />
                      )}
                      <item.icon className={cn("!h-5 !w-5 shrink-0", active && "text-sidebar-ring")} />
                      <span className="text-base whitespace-nowrap">{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* System Navigation */}
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              {filteredSystemNavItems.map((item) => {
                const active = isActive(item.url);
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.title}
                      onClick={() => handleNavClick(item.url)}
                      className={cn(
                        "cursor-pointer relative gap-3",
                        active && "font-semibold"
                      )}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-sidebar-ring" />
                      )}
                      <item.icon className={cn("!h-5 !w-5 shrink-0", active && "text-sidebar-ring")} />
                      <span className="text-base whitespace-nowrap">{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer with User Popover */}
      <SidebarFooter className="border-t border-sidebar-border p-3">
        <Separator className="mb-3 bg-sidebar-border" />
        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" aria-label="Account menu" className={cn(
              "flex items-center justify-start gap-3 px-1 w-full h-12 rounded-lg hover:bg-sidebar-accent overflow-hidden transition-[gap,padding] duration-200 ease-sidebar motion-reduce:transition-none",
              collapsed && !isMobile && "justify-center gap-0 px-0"
            )}>
              <div className={cn(
                "shrink-0 flex items-center justify-center rounded-full bg-sidebar-accent text-sidebar-accent-foreground text-xs font-semibold h-8 w-8"
              )}>
                {initials}
              </div>
              <div className={cn(
                "flex-1 min-w-0 max-w-40 overflow-hidden text-left transition-[opacity,max-width] duration-200 ease-sidebar motion-reduce:transition-none",
                collapsed && !isMobile && "max-w-0 opacity-0 pointer-events-none"
              )} aria-hidden={collapsed && !isMobile}>
                  <p className="text-sm font-medium text-sidebar-foreground truncate">
                    {profile?.full_name || 'Staff Member'}
                  </p>
                  <p className="text-xs text-sidebar-foreground/60 capitalize">
                    {role?.replace('_', ' ') || 'No role'}
                  </p>
                </div>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            side="top"
            align="center"
            sideOffset={8}
            className="w-[var(--radix-popover-trigger-width)] min-w-[14rem] p-0"
          >
            {/* User info */}
            <div className="px-4 py-3 border-b">
              <p className="text-sm font-medium truncate">
                {profile?.full_name || 'Staff Member'}
              </p>
              <p className="text-xs text-muted-foreground capitalize">
                {role?.replace('_', ' ') || 'No role'}
              </p>
            </div>
            {/* Actions */}
            <div className="p-1">
              <button
                onClick={handleSettingsClick}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md hover:bg-accent transition-colors text-left"
              >
                <Settings className="h-4 w-4 text-muted-foreground" />
                Settings
              </button>
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md hover:bg-destructive/10 text-destructive transition-colors text-left"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </PopoverContent>
        </Popover>
      </SidebarFooter>
    </Sidebar>
  );
}
