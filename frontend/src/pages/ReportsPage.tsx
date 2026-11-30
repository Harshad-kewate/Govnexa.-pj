import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  FileCheck2,
  Download,
  Printer,
  Calendar,
  Layers,
  MapPin,
  TrendingDown,
  ShieldAlert,
  FileSpreadsheet,
  ExternalLink
} from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const [reportSummary, setReportSummary] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [department, setDepartment] = useState<string>('');
  const [district, setDistrict] = useState<string>('');
  const [options, setOptions] = useState<{ departments: string[]; districts: string[] }>({
    departments: [],
    districts: []
  });

  useEffect(() => {
    apiClient.get('/grievances/meta/options').then((res) => {
      setOptions({
        departments: res.data.departments,
        districts: res.data.districts
      });
    });
  }, []);

  const fetchReport = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (department) params.append('department', department);
      if (district) params.append('district', district);

      const res = await apiClient.get(`/reports/summary?${params.toString()}`);
      setReportSummary(res.data);
    } catch (err) {
      console.error('Failed to load report summary:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [department, district]);

  const openPrintableReport = () => {
    const params = new URLSearchParams();
    if (department) params.append('department', department);
    if (district) params.append('district', district);
    window.open(`${apiClient.defaults.baseURL}/reports/export-html?${params.toString()}`, '_blank');
  };

  if (isLoading && !reportSummary) {
    return <LoadingSpinner message="Compiling executive intelligence brief from database..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E5E7F0]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#17243A] tracking-tight">
              Executive Intelligence Reports & Audit Exports
            </h1>
            <span className="bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <FileCheck2 className="w-3 h-3 text-[#4568F5]" /> Decision Support Dossier
            </span>
          </div>
          <p className="text-xs text-[#7B8798] mt-0.5">
            Comprehensive executive reporting with live metrics, root-cause syntheses, and intervention verification
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={openPrintableReport}
            className="bg-[#3730A3] hover:bg-[#2E2888] text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Printable Executive PDF
          </button>

          <a
            href={`${apiClient.defaults.baseURL}/reports/export-csv?report_type=grievances`}
            target="_blank"
            rel="noreferrer"
            className="bg-white border border-[#E5E7F0] hover:bg-[#F8FAFC] text-[#17243A] text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#3730A3]" /> Export Grievances CSV
          </a>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card className="p-4! bg-[#F8FAFC]">
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-[#17243A]">Scope Configuration:</span>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="p-1.5 border border-[#E5E7F0] rounded-md bg-white text-xs"
            >
              <option value="">All Departments</option>
              {options.departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="p-1.5 border border-[#E5E7F0] rounded-md bg-white text-xs"
            >
              <option value="">Statewide (All Districts)</option>
              {options.districts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="text-[11px] text-[#7B8798]">
            Generated at: {new Date(reportSummary?.generated_at).toLocaleString()}
          </div>
        </div>
      </Card>

      {/* Executive KPI Overview */}
      {reportSummary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="p-4! border-l-4 border-l-[#3730A3]">
            <span className="text-[10px] uppercase font-bold text-[#7B8798]">Total Recorded Filings</span>
            <div className="text-2xl font-black text-[#17243A] mt-1">
              {reportSummary.total_grievances.toLocaleString()}
            </div>
            <div className="text-[10px] text-[#7B8798]">In selected scope</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#F06449]">
            <span className="text-[10px] uppercase font-bold text-[#7B8798]">Recurring Complaints</span>
            <div className="text-2xl font-black text-[#F06449] mt-1">
              {reportSummary.recurring_grievances.toLocaleString()}
            </div>
            <div className="text-[10px] text-[#7B8798]">
              Recurrence Rate: <strong>{reportSummary.recurrence_rate_pct}%</strong>
            </div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#13B8A6]">
            <span className="text-[10px] uppercase font-bold text-[#7B8798]">Resolution Turnaround</span>
            <div className="text-2xl font-black text-[#13B8A6] mt-1">
              {reportSummary.resolved_count.toLocaleString()}
            </div>
            <div className="text-[10px] text-[#7B8798]">Addressed tickets</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#4568F5]">
            <span className="text-[10px] uppercase font-bold text-[#7B8798]">Average Verified Drop</span>
            <div className="text-2xl font-black text-[#4568F5] mt-1">
              {reportSummary.average_reduction_observed_pct}%
            </div>
            <div className="text-[10px] text-[#7B8798]">Post-intervention impact</div>
          </Card>
        </div>
      )}

      {/* Root Causes and Recommendations Tables */}
      {reportSummary && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Key Clusters */}
          <Card
            title="High-Priority Root Cause Clusters"
            subtitle="Top synthesized hypotheses awaiting or completed validation"
          >
            <div className="space-y-3">
              {reportSummary.key_root_causes.map((c: any, i: number) => (
                <div key={i} className="p-3 bg-[#F8FAFC] border border-[#E5E7F0] rounded-xl text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#3730A3] truncate pr-2">{c.cluster_name}</span>
                    <Badge variant="primary" size="sm">{c.complaints}x</Badge>
                  </div>
                  <p className="text-[11px] text-[#334155] leading-relaxed">{c.root_cause}</p>
                  <div className="text-[10px] text-[#13B8A6] font-bold">
                    Confidence: {Math.round(c.confidence * 100)}%
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Key Recommendations */}
          <Card
            title="Preventive Recommendations Portfolio"
            subtitle="Action plans assigned to department heads"
          >
            <div className="space-y-3">
              {reportSummary.recommendations_summary.map((r: any, i: number) => (
                <div key={i} className="p-3 bg-[#F8FAFC] border border-[#E5E7F0] rounded-xl text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#17243A]">{r.recommendation_id}</span>
                    <Badge
                      variant={
                        r.status === 'accepted' || r.status === 'completed'
                          ? 'success'
                          : r.status === 'in_progress'
                          ? 'primary'
                          : 'warning'
                      }
                      size="sm"
                    >
                      {r.status}
                    </Badge>
                  </div>
                  <p className="font-semibold text-[#3730A3] text-[11px]">{r.title}</p>
                  <div className="text-[10px] text-[#7B8798]">{r.department}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* CSV Quick Download Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <a
          href={`${apiClient.defaults.baseURL}/reports/export-csv?report_type=grievances`}
          target="_blank"
          rel="noreferrer"
          className="bg-white hover:bg-[#F8FAFC] border border-[#E5E7F0] p-4 rounded-xl flex items-center justify-between group shadow-xs transition-all"
        >
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="w-6 h-6 text-[#3730A3]" />
            <div>
              <div className="font-bold text-xs text-[#17243A]">Grievances Raw Data</div>
              <div className="text-[10px] text-[#7B8798]">Full filings registry (.csv)</div>
            </div>
          </div>
          <Download className="w-4 h-4 text-[#94A3B8] group-hover:text-[#3730A3] transition-colors" />
        </a>

        <a
          href={`${apiClient.defaults.baseURL}/reports/export-csv?report_type=clusters`}
          target="_blank"
          rel="noreferrer"
          className="bg-white hover:bg-[#F8FAFC] border border-[#E5E7F0] p-4 rounded-xl flex items-center justify-between group shadow-xs transition-all"
        >
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="w-6 h-6 text-[#F06449]" />
            <div>
              <div className="font-bold text-xs text-[#17243A]">Root Cause Clusters</div>
              <div className="text-[10px] text-[#7B8798]">Semantic clusters (.csv)</div>
            </div>
          </div>
          <Download className="w-4 h-4 text-[#94A3B8] group-hover:text-[#F06449] transition-colors" />
        </a>

        <a
          href={`${apiClient.defaults.baseURL}/reports/export-csv?report_type=interventions`}
          target="_blank"
          rel="noreferrer"
          className="bg-white hover:bg-[#F8FAFC] border border-[#E5E7F0] p-4 rounded-xl flex items-center justify-between group shadow-xs transition-all"
        >
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="w-6 h-6 text-[#13B8A6]" />
            <div>
              <div className="font-bold text-xs text-[#17243A]">Interventions Log</div>
              <div className="text-[10px] text-[#7B8798]">Operations & impact (.csv)</div>
            </div>
          </div>
          <Download className="w-4 h-4 text-[#94A3B8] group-hover:text-[#13B8A6] transition-colors" />
        </a>
      </div>
    </div>
  );
};
