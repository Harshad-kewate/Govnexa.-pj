import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  MapPin,
  TrendingUp,
  Workflow,
  BarChart2,
  CheckCircle2,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const handleExplore = () => {
    navigate(isAuthenticated ? '/dashboard' : '/login');
  };

  const scrollToWorkflow = () => {
    const el = document.getElementById('workflow-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FFF3D6] text-[#171717]">
      {/* Top Navbar */}
      <nav className="border-b-2 border-[#222222] bg-[#F5EBDD] sticky top-0 z-40 px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFD92F] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] flex items-center justify-center text-[#171717] font-black text-lg">
              G
            </div>
            <div>
              <span className="font-black text-lg text-[#171717] tracking-tight block leading-none">
                GOVNEXA
              </span>
              <span className="text-[11px] text-[#525252] font-semibold">
                Predict. Prevent. Transform.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/login')}
              className="text-xs font-bold text-[#171717] bg-[#FFFCF3] hover:bg-[#FFF3D6] border-2 border-[#222222] px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={handleExplore}
              className="bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-xs font-black px-4 py-2 rounded-lg transition-all hover:-translate-y-0.5 flex items-center gap-1.5 cursor-pointer"
            >
              Explore Platform <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-16 px-6 max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-[#FFFCF3] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-[#171717] text-xs font-bold px-3.5 py-1.5 rounded-full mb-5">
          <ShieldCheck className="w-4 h-4 text-[#E9542F]" />
          Madhya Pradesh CM Helpline 181 Intelligence
        </div>

        <h1 className="text-4xl sm:text-5xl font-black text-[#171717] tracking-tight leading-tight">
          Predict. Prevent. Transform.
        </h1>

        <p className="mt-4 text-base sm:text-lg font-medium text-[#525252] max-w-2xl mx-auto leading-relaxed">
          Understand why public complaints keep happening and prevent them at their source instead of resolving the same issue repeatedly.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={handleExplore}
            className="bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222] shadow-[3px_3px_0px_#222222] hover:-translate-y-0.5 font-black text-sm px-6 py-3 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            Explore Platform <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={scrollToWorkflow}
            className="bg-[#FFFCF3] hover:bg-[#F5EBDD] text-[#171717] border-2 border-[#222222] shadow-[3px_3px_0px_#222222] font-bold text-sm px-6 py-3 rounded-xl transition-colors cursor-pointer"
          >
            View How It Works
          </button>
        </div>

        {/* Highlight Cards */}
        <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
          <div className="bg-[#FFFCF3] p-4 rounded-xl border-2 border-[#222222] shadow-[3px_3px_0px_#222222]">
            <div className="text-2xl font-black text-[#171717]">1,250+</div>
            <div className="text-xs font-semibold text-[#525252] mt-0.5">Grievances Analyzed</div>
          </div>
          <div className="bg-[#FFFCF3] p-4 rounded-xl border-2 border-[#222222] shadow-[3px_3px_0px_#222222]">
            <div className="text-2xl font-black text-[#E9542F]">217</div>
            <div className="text-xs font-semibold text-[#525252] mt-0.5">Recurring Patterns Found</div>
          </div>
          <div className="bg-[#FFFCF3] p-4 rounded-xl border-2 border-[#222222] shadow-[3px_3px_0px_#222222]">
            <div className="text-2xl font-black text-[#171717]">12</div>
            <div className="text-xs font-semibold text-[#525252] mt-0.5">MP Districts Mapped</div>
          </div>
          <div className="bg-[#FFFCF3] p-4 rounded-xl border-2 border-[#222222] shadow-[3px_3px_0px_#222222]">
            <div className="text-2xl font-black text-[#171717]">Pre vs Post</div>
            <div className="text-xs font-semibold text-[#525252] mt-0.5">Verified Impact Tracking</div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="workflow-section" className="py-14 px-6 bg-[#F5EBDD] border-y-2 border-[#222222]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-black text-[#171717]">How GOVNEXA Works</h2>
            <p className="text-xs text-[#525252] mt-1 font-medium">
              Six simple steps from citizen complaints to lasting prevention
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { step: '01', title: 'Collect Complaints', desc: 'Organize CM Helpline 181 records by district & department.', icon: Layers },
              { step: '02', title: 'Spot Repeats', desc: 'Group similar complaints happening in the same area.', icon: Sparkles },
              { step: '03', title: 'Find Root Cause', desc: 'Suggest why the issue keeps returning for officer review.', icon: ShieldCheck },
              { step: '04', title: 'Recommend Fix', desc: 'Provide clear preventive steps to the right department.', icon: TrendingUp },
              { step: '05', title: 'Track Work', desc: 'Monitor field teams from approval to completion.', icon: Workflow },
              { step: '06', title: 'Measure Drop', desc: 'Check if repeat complaints actually fell afterward.', icon: BarChart2 },
            ].map((node) => (
              <div
                key={node.step}
                className="bg-[#FFFCF3] rounded-xl border-2 border-[#222222] shadow-[3px_3px_0px_#222222] p-4 flex flex-col justify-between hover:-translate-y-0.5 transition-transform"
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[11px] font-black text-[#171717] bg-[#FFD92F] border border-[#222222] px-2 py-0.5 rounded">
                      {node.step}
                    </span>
                    <node.icon className="w-4 h-4 text-[#171717]" />
                  </div>
                  <h3 className="font-bold text-xs text-[#171717] mb-1">{node.title}</h3>
                  <p className="text-[11px] text-[#525252] leading-relaxed">{node.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Traditional vs GOVNEXA */}
      <section className="py-14 px-6 max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-[#FFFCF3] rounded-xl border-2 border-[#222222] shadow-[3px_3px_0px_#222222] p-6">
            <div className="flex items-center gap-2 mb-3 text-[#171717] font-black text-sm">
              <span className="p-1.5 rounded-lg bg-[#E9542F] border border-[#222222]">
                <AlertTriangle className="w-4 h-4 text-white" />
              </span>
              Traditional Ticket Closing
            </div>
            <ul className="space-y-2 text-xs text-[#525252]">
              <li>• Treats every complaint as an isolated ticket.</li>
              <li>• Fixes the same broken pipe or power fault repeatedly.</li>
              <li>• Hard to spot district-wide service patterns early.</li>
            </ul>
          </div>

          <div className="bg-[#FFFCF3] rounded-xl border-2 border-[#222222] shadow-[3px_3px_0px_#222222] p-6">
            <div className="flex items-center gap-2 mb-3 text-[#171717] font-black text-sm">
              <span className="p-1.5 rounded-lg bg-[#FFD92F] border border-[#222222]">
                <CheckCircle2 className="w-4 h-4 text-[#171717]" />
              </span>
              GOVNEXA Preventive Governance
            </div>
            <ul className="space-y-2 text-xs text-[#171717] font-medium">
              <li>• Finds recurring clusters across districts and wards.</li>
              <li>• Suggests root causes and practical preventive plans.</li>
              <li>• Measures whether interventions actually reduce complaints.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#F5EBDD] border-t-2 border-[#222222] py-6 px-6 text-xs text-[#525252]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-bold text-[#171717]">GOVNEXA — Predict. Prevent. Transform.</span>
          <span>DEMO DATA — SYNTHETIC RECORDS — NOT OFFICIAL CM HELPLINE DATA.</span>
        </div>
      </footer>
    </div>
  );
};
