import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useOptionalNotifications } from '../../context/NotificationContext';
import {
  LogOut,
  Menu,
  X,
  Bell,
  CheckCheck,
  LayoutDashboard,
  FileText,
  Sparkles,
  MapPin,
  TrendingUp,
  Lightbulb,
  Workflow,
  BarChart3,
  FileCheck2,
  Settings,
  UploadCloud,
  Shield,
  ChevronDown,
} from 'lucide-react';
import { Role, NotificationItem } from '../../types';

const NAV_ITEMS = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Grievances', path: '/grievances', icon: FileText },
  { name: 'AI Analysis', path: '/analysis', icon: Sparkles },
  { name: 'District Map', path: '/map', icon: MapPin },
  { name: 'Predictions', path: '/prediction', icon: TrendingUp },
  { name: 'Recommendations', path: '/recommendations', icon: Lightbulb },
  { name: 'Interventions', path: '/interventions', icon: Workflow },
  { name: 'Impact', path: '/impact', icon: BarChart3 },
  { name: 'Reports', path: '/reports', icon: FileCheck2 },
];

export const Navbar: React.FC = () => {
  const { user, role, demoLogin, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useOptionalNotifications();
  const navigate = useNavigate();

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isBellOpen, setIsBellOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const bellRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setIsBellOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleNotificationClick = async (n: NotificationItem) => {
    if (!n.is_read) {
      await markAsRead(n.id);
    }
    setIsBellOpen(false);
    if (n.link_url) {
      navigate(n.link_url);
    }
  };

  return (
    <header className="bg-[#F5EBDD] border-b-2 border-[#222222] sticky top-0 z-40">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
        {/* LEFT: GOVNEXA Logo & Name */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsMobileOpen((prev) => !prev)}
            className="lg:hidden p-1.5 rounded-lg bg-[#FFFCF3] border-2 border-[#222222] text-[#171717] hover:bg-[#FFD92F] transition-colors cursor-pointer"
            aria-label={isMobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMobileOpen}
          >
            {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link
            to="/dashboard"
            className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222]"
          >
            <div className="w-8 h-8 rounded-lg bg-[#FFD92F] border-2 border-[#222222] flex items-center justify-center text-[#171717] font-black text-base shadow-[2px_2px_0px_#222222] shrink-0">
              G
            </div>
            <div className="leading-tight">
              <span className="font-black text-[#171717] text-sm sm:text-base tracking-tight block">
                GOVNEXA
              </span>
              <span className="text-[10px] text-[#525252] font-semibold hidden 2xl:block">
                Predict. Prevent. Transform.
              </span>
            </div>
          </Link>
        </div>

        {/* CENTER: Horizontal Navigation Links */}
        <nav
          className="hidden lg:flex items-center gap-0.5 xl:gap-1 flex-nowrap"
          aria-label="Primary Navigation"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-1 px-2 xl:px-2.5 py-1.5 rounded-lg text-[11px] xl:text-xs whitespace-nowrap transition-all shrink-0 border-2 ${
                  isActive
                    ? 'bg-[#FFD92F] text-[#171717] border-[#222222] font-bold shadow-[2px_2px_0px_#222222]'
                    : 'text-[#171717] font-semibold border-transparent hover:bg-[#FFFCF3] hover:border-[#222222]'
                }`
              }
            >
              <item.icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.name}</span>
            </NavLink>
          ))}
        </nav>

        {/* RIGHT: Notification Bell | User Profile | Logout */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Notification Bell */}
          <div className="relative" ref={bellRef}>
            <button
              type="button"
              onClick={() => setIsBellOpen((prev) => !prev)}
              className="relative p-1.5 sm:p-2 rounded-lg bg-[#FFFCF3] text-[#171717] border-2 border-[#222222] hover:bg-[#FFD92F] transition-colors cursor-pointer shadow-[2px_2px_0px_#222222]"
              aria-label="Notifications"
              aria-expanded={isBellOpen}
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E9542F] text-white text-[10px] font-black flex items-center justify-center border border-[#222222]">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {isBellOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#FFFCF3] rounded-xl border-2 border-[#222222] shadow-[4px_4px_0px_#222222] z-50 overflow-hidden">
                <div className="px-4 py-3 border-b-2 border-[#222222] bg-[#F5EBDD] flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-black text-[#171717]">Notifications</h3>
                    <p className="text-[11px] text-[#525252]">{unreadCount} unread</p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      className="text-[11px] font-bold text-[#171717] bg-[#FFD92F] hover:bg-[#F5CC18] border border-[#222222] px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Mark all as read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-[#222222]/20">
                  {notifications.length === 0 ? (
                    <div className="py-8 px-4 text-center text-xs text-[#525252]">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.slice(0, 6).map((n) => (
                      <div
                        key={n.id}
                        className={`p-3.5 transition-colors ${
                          !n.is_read ? 'bg-[#E9542F]/12' : 'bg-[#FFFCF3] hover:bg-[#FFF3D6]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className="w-full text-left cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold text-[#171717]">{n.title}</span>
                            {!n.is_read && (
                              <span className="w-2.5 h-2.5 rounded-full bg-[#E9542F] border border-[#222222] shrink-0 mt-1" />
                            )}
                          </div>
                          <p className="text-[11px] text-[#525252] mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                        </button>
                        <div className="flex items-center justify-between mt-2 text-[10px] text-[#525252]">
                          <span>{new Date(n.created_at).toLocaleString()}</span>
                          {!n.is_read && (
                            <button
                              type="button"
                              onClick={() => markAsRead(n.id)}
                              className="font-bold text-[#171717] hover:underline cursor-pointer"
                            >
                              Mark as read
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="px-4 py-2.5 border-t-2 border-[#222222] bg-[#F5EBDD] text-center">
                  <Link
                    to="/notifications"
                    onClick={() => setIsBellOpen(false)}
                    className="text-xs font-bold text-[#171717] hover:underline"
                  >
                    View all notifications →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Dropdown */}
          {user && (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setIsProfileOpen((prev) => !prev)}
                className="flex items-center gap-1.5 px-1.5 py-1 rounded-lg bg-[#FFFCF3] hover:bg-[#FFD92F] border-2 border-[#222222] transition-colors cursor-pointer shadow-[2px_2px_0px_#222222]"
                aria-label="User profile menu"
                title={`${user.full_name} (${user.role})`}
              >
                <div className="w-6 h-6 rounded-full bg-[#FFD92F] border border-[#222222] flex items-center justify-center text-[#171717] font-black text-xs shrink-0">
                  {user.full_name.charAt(0)}
                </div>
                <div className="hidden 2xl:block text-left leading-tight">
                  <div className="text-xs font-bold text-[#171717] max-w-[110px] truncate">
                    {user.full_name}
                  </div>
                  <div className="text-[10px] text-[#525252] capitalize">{user.role}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#171717] hidden sm:block" />
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-[#FFFCF3] rounded-xl border-2 border-[#222222] shadow-[4px_4px_0px_#222222] z-50 overflow-hidden text-xs">
                  <div className="p-3.5 border-b-2 border-[#222222] bg-[#F5EBDD]">
                    <div className="font-black text-[#171717]">{user.full_name}</div>
                    <div className="text-[11px] text-[#525252] truncate">{user.email}</div>
                    <span className="inline-block mt-1.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#FFD92F] border border-[#222222] text-[#171717]">
                      Role: {user.role}
                    </span>
                  </div>

                  <div className="p-3 border-b-2 border-[#222222]">
                    <div className="text-[10px] font-bold text-[#525252] uppercase mb-1.5 flex items-center gap-1">
                      <Shield className="w-3 h-3" /> Switch Role View
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['admin', 'officer', 'analyst'] as Role[]).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            demoLogin(r);
                            setIsProfileOpen(false);
                          }}
                          className={`py-1 rounded-md font-bold capitalize text-[11px] border cursor-pointer transition-colors ${
                            role === r
                              ? 'bg-[#FFD92F] text-[#171717] border-[#222222]'
                              : 'bg-[#FFF3D6] text-[#171717] border-[#222222]/40 hover:border-[#222222]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-1.5 space-y-0.5">
                    {(role === 'admin' || role === 'officer') && (
                      <Link
                        to="/data-import"
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#171717] hover:bg-[#FFF3D6] font-semibold"
                      >
                        <UploadCloud className="w-4 h-4 text-[#171717]" /> Import CSV Data
                      </Link>
                    )}
                    <Link
                      to="/notifications"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#171717] hover:bg-[#FFF3D6] font-semibold"
                    >
                      <Bell className="w-4 h-4 text-[#171717]" /> Notifications
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#171717] hover:bg-[#FFF3D6] font-semibold"
                    >
                      <Settings className="w-4 h-4 text-[#171717]" /> Settings & Account
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Logout Button */}
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#171717] bg-[#E9542F]/20 hover:bg-[#E9542F] hover:text-white border-2 border-[#222222] transition-colors cursor-pointer shadow-[2px_2px_0px_#222222]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}
        </div>
      </div>

      {/* Responsive Mobile / Tablet Dropdown Nav */}
      {isMobileOpen && (
        <div className="lg:hidden border-t-2 border-[#222222] bg-[#FFFCF3] px-4 py-3">
          <nav className="grid grid-cols-2 sm:grid-cols-3 gap-1.5" aria-label="Mobile Navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold border-2 transition-colors ${
                    isActive
                      ? 'bg-[#FFD92F] text-[#171717] border-[#222222]'
                      : 'text-[#171717] bg-[#FFF3D6] border-[#222222]/30 hover:border-[#222222]'
                  }`
                }
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
};
