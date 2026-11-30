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
  ExternalLink
} from 'lucide-react';

interface SidebarProps {
  isOpen?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = () => {
  const navSections = [
    {
      group: 'INTELLIGENCE COMMAND',
      items: [
        { name: 'Executive Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { name: 'AI Root Cause Engine', path: '/analysis', icon: Cpu, badge: 'AI Core' },
        { name: 'District Map', path: '/map', icon: MapPin },
        { name: 'Predictive Risks', path: '/prediction', icon: TrendingUp, badge: '30d Risk' },
      ],
    },
    {
      group: 'PREVENTIVE ACTION',
      items: [
        { name: 'Recommendations', path: '/recommendations', icon: Lightbulb },
        { name: 'Interventions', path: '/interventions', icon: Workflow },
        { name: 'Impact Monitoring', path: '/impact', icon: BarChart3, badge: 'Verify' },
      ],
    },
    {
      group: 'RECORDS & AUDIT',
      items: [
        { name: 'Grievance Registry', path: '/grievances', icon: FileText },
        { name: 'CSV Data Import', path: '/data-import', icon: UploadCloud },
        { name: 'Executive Reports', path: '/reports', icon: FileCheck2 },
      ],
    },
  ];

  return (
    <aside className="w-64 bg-white border-r border-[#E5E7F0] flex flex-col shrink-0 min-h-[calc(100vh-4rem)]">
      <div className="p-4 space-y-6 flex-1">
        {navSections.map((section, idx) => (
          <div key={idx}>
            <div className="text-[10px] font-bold text-[#94A3B8] tracking-wider uppercase px-3 mb-2">
              {section.group}
            </div>
            <nav className="space-y-1">
              {section.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-[#EEF2FF] text-[#3730A3] shadow-xs font-bold'
                        : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#17243A]'
                    }`
                  }
                >
                  <div className="flex items-center gap-2.5">
                    <item.icon className="w-4 h-4 shrink-0 text-[#64748B]" />
                    <span>{item.name}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#E0E7FF] text-[#3730A3]">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
      </div>

      {/* Bottom info banner */}
      <div className="p-4 border-t border-[#E5E7F0] bg-[#F8FAFC] m-3 rounded-xl border">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-bold text-[#17243A]">MP CM Helpline 181</span>
          <span className="w-2 h-2 rounded-full bg-[#13B8A6]" />
        </div>
        <p className="text-[10px] text-[#7B8798] leading-relaxed">
          Predictive Grievance Intelligence System • Synthetic Demo Dataset
        </p>
      </div>
    </aside>
  );
};
