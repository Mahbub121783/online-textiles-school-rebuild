import { LayoutDashboard, Users, BookOpen, Image, Settings, Activity, LogOut, GraduationCap, Tag, Wallet, FileText, PenTool, ImageIcon, Menu, Palette, Award } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';

const navItems = [
  { title: 'Dashboard', url: '/admin', icon: LayoutDashboard },
  { title: 'Users', url: '/admin/users', icon: Users },
  { title: 'Courses', url: '/admin/courses', icon: BookOpen },
  { title: 'Coupons', url: '/admin/coupons', icon: Tag },
  { title: 'Wallets', url: '/admin/wallets', icon: Wallet },
  { title: 'Pages', url: '/admin/pages', icon: FileText },
  { title: 'Blog Posts', url: '/admin/posts', icon: PenTool },
  { title: 'Media', url: '/admin/media', icon: ImageIcon },
  { title: 'Menus', url: '/admin/menus', icon: Menu },
  { title: 'Appearance', url: '/admin/appearance', icon: Palette },
  { title: 'Certificates', url: '/admin/certificates', icon: Award },
  { title: 'Hero Slides', url: '/admin/hero-slides', icon: Image },
  { title: 'Activity Log', url: '/admin/activity', icon: Activity },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const navigate = useNavigate();
  const { signOut, profile } = useAuth();

  return (
    <Sidebar collapsible="icon" className="border-r">
      <SidebarContent>
        <SidebarGroup>
          {!collapsed && (
            <div className="p-4 border-b">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-heading font-bold text-lg">
                {profile?.full_name?.[0]?.toUpperCase() || 'A'}
              </div>
              <p className="mt-2 font-heading font-semibold text-sm truncate">{profile?.full_name || 'Admin'}</p>
              <p className="text-xs text-muted-foreground">Admin Panel</p>
            </div>
          )}
          <SidebarGroupLabel>Administration</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === '/admin'}
                      className="hover:bg-muted/50"
                      activeClassName="bg-muted text-primary font-medium"
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-2 space-y-1">
        <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => navigate('/dashboard')}>
          <GraduationCap className="h-4 w-4 mr-2" />
          {!collapsed && 'Student Dashboard'}
        </Button>
        <Button variant="ghost" size="sm" className="w-full justify-start text-destructive" onClick={signOut}>
          <LogOut className="h-4 w-4 mr-2" />
          {!collapsed && 'Sign Out'}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
