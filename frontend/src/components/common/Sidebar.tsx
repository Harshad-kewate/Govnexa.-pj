import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Cpu,
  MapPin,
  TrendingUp,
  Lightbulb,
  Workflow,
  BarChart3,
  UploadCloud,
  FileCheck2,
  Bell,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { SECTION_THEMES, SectionId } from '../../config/sectionThemes';
import { useAuth } from '../../context/AuthContext';
import { useOptionalNotifications } from '../../context/NotificationContext';

interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  section: SectionId;
  tooltip: string;
  badge?: string;
  roles?: Array<'admin' | 'officer' | 'analyst'>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isMobileOpen = false,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const { role } = useAuth();
  const { unreadCount } = useOptionalNotifications();

  const navSections: Array<{ group: string; items: NavItem[] }> = [
    {
      group: 'INTELLIGENCE',
      items: [
        {
          name: 'Dashboard',
          path: '/dashboard',
          icon: LayoutDashboard,
          section: 'dashboard',
          tooltip: 'Executive metrics, trends, and alerts',
        },
        {
          name: 'Grievances',
          path: '/grievances',
          icon: FileText,
          section: 'grievances',
          tooltip: 'Searchable database of citizen filings',
        },
        {
          name: 'AI Analysis',
          path: '/analysis',
          icon: Cpu,
          section: 'analysis',
          tooltip: 'NLP root-cause clusters and evidence',
          badge: 'AI',
        },
        {
          name: 'District Map',
          path: '/map',
          icon: MapPin,
          section: 'map',
          tooltip: 'Madhya Pradesh spatial intelligence map',
        },
        {
          name: 'Predictions',
          path: '/prediction',
          icon: TrendingUp,
          section: 'prediction',
          tooltip: '30-day recurrence risk forecast',
        },
      ],
    },
    {
      group: 'ACTION & IMPACT',
      items: [
        {
          name: 'Recommendations',
          path: '/recommendations',
          icon: Lightbulb,
          section: 'recommendations',
          tooltip: 'Preventive department action plans',
        },
        {
          name: 'Interventions',
          path: '/interventions',
          icon: Workflow,
          section: 'interventions',
          tooltip: 'Field operations workflow tracker',
        },
        {
          name: 'Impact Monitoring',
          path: '/impact',
          icon: BarChart3,
          section: 'impact',
          tooltip: 'Before vs after intervention verification',
        },
      ],
    },
    {
      group: 'SYSTEM & REPORTS',
      items: [
        {
          name: 'Reports',
          path: '/reports',
          icon: FileCheck2,
          section: 'reports',
          tooltip: 'Printable briefs and CSV exports',
        },
        {
          name: 'Data Import',
          path: '/data-import',
          icon: UploadCloud,
          section: 'dataImport',
          tooltip: 'CSV upload and schema mapping',
          roles: ['admin', 'officer'],
        },
        {
          name: 'Notifications',
          path: '/notifications',
          icon: Bell,
          section: 'notifications',
          tooltip: 'Role-based alerts and system events',
          badge: unreadCount > 0 ? String(unreadCount) : undefined,
        },
        {
          name: 'Settings',
          path: '/settings',
          icon: Settings,
          section: 'settings',
          tooltip: 'Profile, password security, and preferences',
        },
      ],
    },
  ];

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full justify-between">
      <div className="p-3 space-y-5 flex-1 overflow-y-auto">
        {navSections.map((section, idx) => {
          const visibleItems = section.items.filter(
            (item) => !item.roles || !role || item.roles.includes(role)
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={idx}>
              {!collapsed && (
                <div className="text-[10px] font-extrabold text-[#94A3B8] tracking-wider uppercase px-3 mb-1.5">
                  {section.group}
                </div>
              )}
              <nav className="space-y-1" aria-label={section.group}>
                {visibleItems.map((item) => {
                  const theme = SECTION_THEMES[item.section];
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={onCloseMobile}
                      title={item.tooltip}
                      aria-label={item.name}
                      className={({ isActive }) =>
                        `group flex items-center ${
                          collapsed ? 'justify-center px-2' : 'justify-between px-3'
                        } py-2.5 rounded-xl text-xs font-semibold transition-all relative ${
                          isActive
                            ? 'text-white shadow-sm font-bold'
                            : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#17243A]'
                        }`
                      }
                      style={({ isActive }) =>
                        isActive ? { backgroundColor: theme.primary } : undefined
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <item.icon
                              className="w-4 h-4 shrink-0 transition-colors"
                              style={{ color: isActive ? '#FFFFFF' : theme.primary }}
                            />
                            {!collapsed && <span className="truncate">{item.name}</span>}
                          </div>

                          {!collapsed && item.badge && (
                            <span
                              className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${
                                isActive ? 'bg-white/20 text-white' : ''
                              }`}
                              style={
                                !isActive
                                  ? {
                                      backgroundColor: theme.softBg,
                                      color: theme.textAccent,
                                    }
                                  : undefined
                              }
                            >
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          );
        })}
      </div>

      {/* Bottom Status & Collapse Toggle */}
      <div className="p-3 border-t border-[#E5E7F0] space-y-2">
        {!collapsed && (
          <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E5E7F0]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-[#17243A]">MP CM Helpline 181</span>
              <span className="w-2 h-2 rounded-full bg-[#13B8A6]" title="System Online" />
            </div>
            <p className="text-[10px] text-[#64748B] leading-snug">
              Preventive Governance Intelligence
            </p>
          </div>
        )}

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden md:flex w-full items-center justify-center gap-2 py-2 px-3 rounded-xl border border-[#E5E7F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#64748B] hover:text-[#17243A] transition-colors cursor-pointer"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Collapsible Sidebar */}
      <aside
        className={`${
          isCollapsed ? 'w-20' : 'w-64'
        } bg-white border-r border-[#E5E7F0] hidden md:flex flex-col shrink-0 min-h-[calc(100vh-4rem)] transition-all duration-200`}
      >
        {renderSidebarContent(isCollapsed)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-black/40 backdrop-blur-xs flex animate-in fade-in duration-150"
          onClick={onCloseMobile}
        >
          <div
            className="w-72 bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-left duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#E5E7F0] flex items-center justify-between">
              <span className="font-extrabold text-[#3730A3] text-sm">GOVNEXA Navigation</span>
              <button
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#17243A] hover:bg-[#F8FAFC]"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderSidebarContent(false)}</div>
          </div>
        </div>
      )}
    </>
  );
};
