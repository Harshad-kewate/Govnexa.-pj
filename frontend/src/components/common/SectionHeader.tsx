import React from 'react';
import { LucideIcon } from 'lucide-react';
import { SectionId } from '../../config/sectionThemes';

interface SectionHeaderProps {
  section?: SectionId;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  badgeText?: string;
  breadcrumbLabel?: string;
  actions?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  icon: Icon,
  badgeText,
  actions,
}) => {
  return (
    <div className="bg-[#FFFCF3] rounded-xl border-2 border-[#222222] p-4 sm:p-5 shadow-[3px_3px_0px_#222222]">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFD92F] border-2 border-[#222222] flex items-center justify-center text-[#171717] shrink-0 shadow-[2px_2px_0px_#222222]">
            <Icon className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black text-[#171717] tracking-tight">
                {title}
              </h1>
              {badgeText && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFF3D6] text-[#171717] border border-[#222222]">
                  {badgeText}
                </span>
              )}
            </div>
            <p className="text-xs text-[#525252] mt-0.5">{subtitle}</p>
          </div>
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </div>
  );
};
