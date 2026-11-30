import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, User as UserIcon, Shield, Activity, Bell } from 'lucide-react';
import { Role } from '../../types';

export const Navbar: React.FC = () => {
  const { user, role, demoLogin, logout } = useAuth();

  return (
    <header className="h-16 bg-white border-b border-[#E5E7F0] sticky top-0 z-30 px-6 flex items-center justify-between shadow-xs">
      {/* Left: Branding & Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#3730A3] flex items-center justify-center text-white font-bold text-base shadow-xs">
            G
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-[#3730A3] text-lg tracking-tight">
                GOVNEXA
              </span>
              <span className="hidden sm:inline-block bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE] text-[10px] font-bold px-1.5 py-0.5 rounded tracking-wide uppercase">
                MP CM HELPLINE 181
              </span>
            </div>
            <p className="text-[10px] text-[#7B8798] font-medium leading-none hidden md:block">
              Predictive Grievance Intelligence & Preventive Governance
            </p>
          </div>
        </div>

        <div className="h-6 w-px bg-[#E5E7F0] hidden lg:block" />

        {/* Live System Indicator */}
        <div className="hidden lg:flex items-center gap-2 text-xs text-[#7B8798] bg-[#F8FAFC] px-2.5 py-1 rounded-full border border-[#E5E7F0]">
          <span className="w-2 h-2 rounded-full bg-[#13B8A6] animate-pulse" />
          <span className="font-medium text-[#17243A]">AI Engine Active</span>
          <span className="text-[#94A3B8]">•</span>
          <span>1,250 Grievance Records</span>
        </div>
      </div>

      {/* Right: Quick Role Switcher for Hackathon Judges & Profile */}
      <div className="flex items-center gap-3">
        {/* Quick Demo Switcher */}
        <div className="hidden sm:flex items-center bg-[#F5F3FF] p-1 rounded-lg border border-[#DDD6FE] text-xs">
          <span className="px-2 font-semibold text-[#4B5563] text-[11px] flex items-center gap-1">
            <Shield className="w-3 h-3 text-[#3730A3]" /> Role:
          </span>
          {(['admin', 'officer', 'analyst'] as Role[]).map((r) => (
            <button
              key={r}
              onClick={() => demoLogin(r)}
              className={`px-2.5 py-1 rounded font-medium capitalize text-xs transition-all ${
                role === r
                  ? 'bg-[#3730A3] text-white shadow-xs'
                  : 'text-[#4B5563] hover:text-[#3730A3] hover:bg-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* User Card */}
        {user && (
          <div className="flex items-center gap-2 pl-2">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-[#17243A] leading-tight">
                {user.full_name}
              </div>
              <div className="text-[10px] text-[#7B8798] capitalize font-medium">
                {user.role} • {user.department ? user.department.split(' ')[0] : 'GovMP'}
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] flex items-center justify-center text-[#3730A3] font-bold text-xs">
              {user.full_name.charAt(0)}
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 text-[#7B8798] hover:text-[#F06449] hover:bg-[#FEF2F2] rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
