import { LayoutDashboard, Users, BookOpen, Image, Activity, LogOut, GraduationCap, Tag, Wallet, FileText, PenTool, ImageIcon, Menu, Palette, Video, HelpCircle, ClipboardList, Award, Settings, ChevronDown, BarChart3, UserCog, CheckSquare, DollarSign, Shield, MessageSquare } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useNavigate, useLocation } from 'react-router-dom';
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
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

const topItems = [
  { title: 'Dashboard', url: '/admin', icon: LayoutDashboard },
  { title: 'Users', url: '/admin/users', icon: Users },
];

const instructorSubItems = [
  { title: 'Approvals', url: '/admin/instructors', icon: CheckSquare },
  { title: 'Financials', url: '/admin/instructors/financials', icon: DollarSign },
  { title: 'Access Board', url: '/admin/instructors/access-board', icon: Shield },
  { title: 'Communications', url: '/admin/instructors/communications', icon: MessageSquare },
];

const cmsSubItems = [
  { title: 'Dashboard', url: '/admin/cms', icon: BarChart3 },
  { title: 'Courses', url: '/admin/cms/courses', icon: BookOpen },
  { title: 'Lessons', url: '/admin/cms/lessons', icon: Video },
  { title: 'Gradebook', url: '/admin/cms/gradebook', icon: GraduationCap },
  { title: 'Quizzes', url: '/admin/cms/quizzes', icon: HelpCircle },
  { title: 'Assignments', url: '/admin/cms/assignments', icon: ClipboardList },
  { title: 'Certificates', url: '/admin/cms/certificates', icon: Award },
  { title: 'Settings', url: '/admin/cms/settings', icon: Settings },
];

const bottomItems = [
  { title: 'Coupons', url: '/admin/coupons', icon: Tag },
  { title: 'Wallets', url: '/admin/wallets', icon: Wallet },
  { title: 'Pages', url: '/admin/pages', icon: FileText },
  { title: 'Blog Posts', url: '/admin/posts', icon: PenTool },
  { title: 'Media', url: '/admin/media', icon: ImageIcon },
  { title: 'Menus', url: '/admin/menus', icon: Menu },
  { title: 'Appearance', url: '/admin/appearance', icon: Palette },
  { title: 'Hero Slides', url: '/admin/hero-slides', icon: Image },
  { title: 'Activity Log', url: '/admin/activity', icon: Activity },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut, profile } = useAuth();

  const isCmsActive = location.pathname.startsWith('/admin/cms');
  const isInstructorActive = location.pathname.startsWith('/admin/instructors');

  const renderNavItem = (item: { title: string; url: string; icon: any }) => (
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
  );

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
              {topItems.map(renderNavItem)}

              {/* Instructor Management Collapsible Sub-menu */}
              <Collapsible defaultOpen={isInstructorActive} className="group/collapsible-inst">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                      className={`hover:bg-muted/50 cursor-pointer ${isInstructorActive ? 'bg-muted text-primary font-medium' : ''}`}
                      onClick={() => {
                        if (!isInstructorActive) navigate('/admin/instructors');
                      }}
                    >
                      <UserCog className="mr-2 h-4 w-4" />
                      {!collapsed && (
                        <>
                          <span className="flex-1">Instructor Mgmt</span>
                          <ChevronDown className="h-3.5 w-3.5 transition-transform group-data-[state=open]/collapsible-inst:rotate-180" />
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {instructorSubItems.map((sub) => (
                          <SidebarMenuSubItem key={sub.title}>
                            <SidebarMenuSubButton asChild>
                              <NavLink
                                to={sub.url}
                                end={sub.url === '/admin/instructors'}
                                className="hover:bg-muted/50 text-xs"
                                activeClassName="bg-muted text-primary font-medium"
                              >
                                <sub.icon className="mr-2 h-3.5 w-3.5" />
                                <span>{sub.title}</span>
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  )}
                </SidebarMenuItem>
              </Collapsible>

              {/* CMS Collapsible Sub-menu */}
              <Collapsible defaultOpen={isCmsActive} className="group/collapsible">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                      className={`hover:bg-muted/50 cursor-pointer ${isCmsActive ? 'bg-muted text-primary font-medium' : ''}`}
                      onClick={() => {
                        if (!isCmsActive) navigate('/admin/cms');
                      }}
                    >
                      <BookOpen className="mr-2 h-4 w-4" />
                      {!collapsed && (
                        <>
                          <span className="flex-1">CMS</span>
                          <ChevronDown className="h-3.5 w-3.5 transition-transform group-data-[state=open]/collapsible:rotate-180" />
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {cmsSubItems.map((sub) => (
                          <SidebarMenuSubItem key={sub.title}>
                            <SidebarMenuSubButton asChild>
                              <NavLink
                                to={sub.url}
                                end={sub.url === '/admin/cms'}
                                className="hover:bg-muted/50 text-xs"
                                activeClassName="bg-muted text-primary font-medium"
                              >
                                <sub.icon className="mr-2 h-3.5 w-3.5" />
                                <span>{sub.title}</span>
                              </NavLink>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  )}
                </SidebarMenuItem>
              </Collapsible>

              {bottomItems.map(renderNavItem)}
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
