import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Cpu,
  Layers,
  MapPin,
  TrendingUp,
  Workflow,
  BarChart2,
  CheckCircle2,
  AlertTriangle,
  FileCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, demoLogin } = useAuth();

  const handleExplore = async () => {
    if (!isAuthenticated) {
      await demoLogin('admin');
    }
    navigate('/dashboard');
  };

  const scrollToWorkflow = () => {
    const el = document.getElementById('workflow-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F5F3FF] text-[#17243A]">
      {/* Top Banner Navigation */}
      <nav className="border-b border-[#E5E7F0] bg-white/80 backdrop-blur-md sticky top-0 z-40 px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#3730A3] flex items-center justify-center text-white font-extrabold text-lg shadow-sm">
              G
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-xl text-[#3730A3] tracking-tight">
                  GOVNEXA
                </span>
                <span className="bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE] text-[10px] font-bold px-2 py-0.5 rounded-full">
                  MADHYA PRADESH
                </span>
              </div>
              <p className="text-[10px] text-[#7B8798] font-medium leading-none">
                Predict. Prevent. Transform.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/login')}
              className="text-xs font-semibold text-[#475569] hover:text-[#3730A3] px-3 py-1.5 transition-colors"
            >
              Official Sign In
            </button>
            <button
              onClick={handleExplore}
              className="bg-[#3730A3] hover:bg-[#2E2888] text-white text-xs font-bold px-4 py-2 rounded-lg shadow-sm transition-all flex items-center gap-1.5"
            >
              Explore Platform <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-6 max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-[#EEF2FF] border border-[#C7D2FE] text-[#3730A3] text-xs font-bold px-3 py-1.5 rounded-full mb-6">
          <ShieldCheck className="w-4 h-4 text-[#4568F5]" />
          CM Helpline 181 Decision-Support & Preventive Governance
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#17243A] tracking-tight leading-[1.15]">
          Predict. Prevent.{' '}
          <span className="text-[#3730A3] underline decoration-[#D4E84B] decoration-wavy decoration-2">
            Transform.
          </span>
        </h1>

        <p className="mt-4 text-lg md:text-xl font-bold text-[#4568F5]">
          AI-Powered Predictive Grievance Intelligence Platform
        </p>

        <p className="mt-4 text-base text-[#7B8798] max-w-2xl mx-auto leading-relaxed">
          Transforming public grievances into actionable intelligence for smarter, proactive governance.
          Don't just resolve complaints. Identify why they happen and prevent them from happening again.
        </p>

        {/* Working CTA Buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={handleExplore}
            className="bg-[#3730A3] hover:bg-[#2E2888] text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-all flex items-center gap-2"
          >
            Explore Platform <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={scrollToWorkflow}
            className="bg-white hover:bg-[#F8FAFC] text-[#17243A] border border-[#E5E7F0] font-bold text-sm px-6 py-3 rounded-xl shadow-xs transition-all"
          >
            View How It Works
          </button>
        </div>

        {/* Stat Highlights */}
        <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-4 text-left">
          <div className="bg-white p-4 rounded-xl border border-[#E5E7F0] shadow-xs">
            <div className="text-2xl font-black text-[#3730A3]">1,250+</div>
            <div className="text-xs font-semibold text-[#7B8798]">Grievance Records Analyzed</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E5E7F0] shadow-xs">
            <div className="text-2xl font-black text-[#F06449]">217</div>
            <div className="text-xs font-semibold text-[#7B8798]">Recurring Pattern Clusters</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E5E7F0] shadow-xs">
            <div className="text-2xl font-black text-[#13B8A6]">38.5%</div>
            <div className="text-xs font-semibold text-[#7B8798]">Average Recurrence Reduction</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#E5E7F0] shadow-xs">
            <div className="text-2xl font-black text-[#4568F5]">12</div>
            <div className="text-xs font-semibold text-[#7B8798]">Major MP Districts Covered</div>
          </div>
        </div>
      </section>

      {/* Visual Intelligence Workflow Section */}
      <section id="workflow-section" className="py-16 px-6 bg-[#F8FAFC] border-y border-[#E5E7F0]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4568F5]">
              Intelligence Architecture
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#17243A] mt-1">
              End-to-End Preventive Governance Workflow
            </h2>
            <p className="text-xs text-[#7B8798] mt-2">
              From raw grievance filings to measurable recurrence reduction
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
            {[
              {
                step: '01',
                title: 'Grievance Data',
                desc: 'CM Helpline 181 intake, language normalization & geo-tagging.',
                icon: Layers,
              },
              {
                step: '02',
                title: 'AI Pattern Detection',
                desc: 'TF-IDF semantic similarity & spatial-temporal clustering.',
                icon: Cpu,
              },
              {
                step: '03',
                title: 'Root Cause Intelligence',
                desc: 'Synthesizing evidence-backed hypotheses for systemic failure.',
                icon: ShieldCheck,
              },
              {
                step: '04',
                title: 'Preventive Recommendations',
                desc: 'Department-specific actionable remediation protocols.',
                icon: TrendingUp,
              },
              {
                step: '05',
                title: 'Government Intervention',
                desc: 'Field execution, milestone tracking, and officer assignment.',
                icon: Workflow,
              },
              {
                step: '06',
                title: 'Impact Measurement',
                desc: 'Empirical verification of recurring complaint reduction.',
                icon: BarChart2,
              },
            ].map((node, i) => (
              <div
                key={i}
                className="bg-white rounded-xl border border-[#E5E7F0] p-4 relative shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-black text-[#3730A3] bg-[#EEF2FF] px-2 py-0.5 rounded">
                      {node.step}
                    </span>
                    <node.icon className="w-4 h-4 text-[#4568F5]" />
                  </div>
                  <h4 className="font-bold text-xs text-[#17243A] mb-1.5">{node.title}</h4>
                  <p className="text-[11px] text-[#7B8798] leading-relaxed">{node.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Key Capabilities */}
      <section className="py-16 px-6 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#13B8A6]">
            Platform Capabilities
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#17243A] mt-1">
            Core Modules Built for Department Decision-Makers
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: 'Recurring Pattern Detection',
              desc: 'Identifies non-obvious grievance clusters sharing semantic similarity and spatial concentration across wards.',
              icon: Cpu,
              tag: 'Natural Language Processing',
            },
            {
              title: 'AI Root Cause Analysis',
              desc: 'Extracts empirical evidence from repeated filings to hypothesize infrastructure or administrative breakdown.',
              icon: ShieldCheck,
              tag: 'Explainable AI',
            },
            {
              title: 'Predictive Risk Intelligence',
              desc: 'Projects upcoming 30-day recurrence risks by analyzing historical velocity, momentum, and backlog friction.',
              icon: TrendingUp,
              tag: 'Poisson Forecasting',
            },
            {
              title: 'District Spatial Mapping',
              desc: 'Interactive Madhya Pradesh map with district-level concentration filters and live recurrence heat points.',
              icon: MapPin,
              tag: 'React Leaflet & OSM',
            },
            {
              title: 'Preventive Recommendations',
              desc: 'Generates explainable action plans requiring officer validation before regulatory or engineering intervention.',
              icon: Workflow,
              tag: 'Decision Support',
            },
            {
              title: 'Intervention Impact Verification',
              desc: 'Mathematically calculates pre vs post grievance volume shifts from actual database records.',
              icon: BarChart2,
              tag: 'Empirical Verification',
            },
          ].map((cap, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl border border-[#E5E7F0] p-5 shadow-xs hover:shadow-md transition-shadow"
            >
              <div className="w-10 h-10 rounded-lg bg-[#EEF2FF] flex items-center justify-center text-[#3730A3] mb-4">
                <cap.icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold uppercase text-[#4568F5] tracking-wide">
                {cap.tag}
              </span>
              <h3 className="font-bold text-base text-[#17243A] mt-1 mb-2">{cap.title}</h3>
              <p className="text-xs text-[#7B8798] leading-relaxed">{cap.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Problem vs Solution Comparison */}
      <section className="py-16 px-6 bg-white border-t border-[#E5E7F0]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#17243A]">
              Traditional Resolution vs. GOVNEXA Preventive Intelligence
            </h2>
            <p className="text-xs text-[#7B8798] mt-2">
              The paradigm shift from transactional ticket closing to root-cause elimination
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Traditional */}
            <div className="bg-[#FEF2F2] rounded-xl border border-[#FECACA] p-6">
              <div className="flex items-center gap-2 mb-4 text-[#991B1B] font-bold text-base">
                <AlertTriangle className="w-5 h-5" /> Traditional Complaint Management
              </div>
              <ul className="space-y-3 text-xs text-[#7F1D1D]">
                <li className="flex items-start gap-2">
                  <span className="text-[#F06449] font-bold">•</span>
                  <span>Treats each grievance as an isolated ticket to assign and close.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#F06449] font-bold">•</span>
                  <span>Resolves the same water shortage or transformer spark 20 times in a row.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#F06449] font-bold">•</span>
                  <span>No mechanism to detect underlying infrastructure or administrative root causes.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#F06449] font-bold">•</span>
                  <span>Measures officer performance purely by ticket turnaround time, not recurrence prevention.</span>
                </li>
              </ul>
            </div>

            {/* GOVNEXA */}
            <div className="bg-[#F0FDFA] rounded-xl border border-[#99F6E4] p-6">
              <div className="flex items-center gap-2 mb-4 text-[#0F766E] font-bold text-base">
                <CheckCircle2 className="w-5 h-5" /> GOVNEXA Preventive Intelligence
              </div>
              <ul className="space-y-3 text-xs text-[#115E59]">
                <li className="flex items-start gap-2">
                  <span className="text-[#13B8A6] font-bold">•</span>
                  <span>Semantic clustering detects repeated complaints across locations and dates.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#13B8A6] font-bold">•</span>
                  <span>Identifies systemic root causes (aging pipelines, overloaded transformers, biometric server latency).</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#13B8A6] font-bold">•</span>
                  <span>Generates explainable preventive actions for departmental officers.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#13B8A6] font-bold">•</span>
                  <span>Directly tracks interventions and verifies whether recurring complaints decrease.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#17243A] text-white py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#4568F5] flex items-center justify-center font-bold text-sm">
                G
              </div>
              <span className="font-extrabold text-lg tracking-tight">GOVNEXA</span>
              <span className="text-xs text-[#94A3B8] font-normal">| Predict. Prevent. Transform.</span>
            </div>
            <p className="text-xs text-[#94A3B8] mt-2 max-w-md">
              AI-Powered Predictive Grievance Intelligence Platform for Madhya Pradesh CM Helpline 181.
            </p>
          </div>

          <div className="text-right text-xs text-[#94A3B8] space-y-1">
            <p>Built with FastAPI, React, TypeScript, Tailwind CSS, Scikit-learn & Leaflet.</p>
            <p className="text-[11px] text-[#CBD5E1]">
              DEMO DATA — SYNTHETIC RECORDS — NOT OFFICIAL CM HELPLINE DATA.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
