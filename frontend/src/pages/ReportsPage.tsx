import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { Card } from '../components/common/Card';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { SectionHeader } from '../components/common/SectionHeader';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { FileCheck2, Download, Printer, RefreshCw, UploadCloud } from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const { showToast } = useToast();
  const { role } = useAuth();
  const [reportSummary, setReportSummary] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [department, setDepartment] = useState<string>('');
  const [district, setDistrict] = useState<string>('');
  const [options, setOptions] = useState<{ departments: string[]; districts: string[] }>({
    departments: [],
    districts: [],
  });

  useEffect(() => {
    apiClient
      .get('/grievances/meta/options')
      .then((res) => {
        setOptions({
          departments: res.data.departments || [],
          districts: res.data.districts || [],
        });
      })
      .catch(() => {});
  }, []);

  const fetchReport = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (department) params.append('department', department);
      if (district) params.append('district', district);

      const res = await apiClient.get(`/reports/summary?${params.toString()}`);
      setReportSummary(res.data);
    } catch {
      showToast('Could not generate report summary.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [department, district]);

  const buildCsvUrl = (reportType: string) => {
    const params = new URLSearchParams({ report_type: reportType });
    if (department) params.append('department', department);
    if (district) params.append('district', district);
    return `${apiClient.defaults.baseURL}/reports/export-csv?${params.toString()}`;
  };

  const handlePrintReport = () => {
    const params = new URLSearchParams();
    if (department) params.append('department', department);
    if (district) params.append('district', district);
    showToast('Opening printable report...', 'info');
    window.open(`${apiClient.defaults.baseURL}/reports/export-html?${params.toString()}`, '_blank');
  };

  if (isLoading && !reportSummary) {
    return <LoadingSpinner message="Loading report..." />;
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Reports"
        subtitle="Generate summary reports, print briefs, and export grievance data"
        icon={FileCheck2}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                fetchReport();
                showToast('Report refreshed with latest backend numbers.', 'success');
              }}
              className="bg-[#F5EBDD] hover:bg-[#FFF3D6] text-[#171717] border-2 border-[#222222] text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Generate Report
            </button>

            <button
              type="button"
              onClick={handlePrintReport}
              className="bg-[#E9542F] hover:bg-[#D44420] text-white border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print Report
            </button>

            <a
              href={buildCsvUrl('grievances')}
              onClick={() => showToast('Exporting CSV...', 'info')}
              target="_blank"
              rel="noreferrer"
              className="bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </a>

            {(role === 'admin' || role === 'officer') && (
              <Link
                to="/data-import"
                className="bg-[#FFFCF3] border-2 border-[#222222] hover:bg-[#FFF3D6] text-[#171717] text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
              >
                <UploadCloud className="w-3.5 h-3.5" /> Import CSV
              </Link>
            )}
          </div>
        }
      />

      {/* Simple Filters */}
      <Card className="p-3.5!">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-black text-[#171717]">Filter Report:</span>
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            aria-label="Filter report by department"
            className="p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717] font-semibold"
          >
            <option value="">All Departments</option>
            {options.departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            aria-label="Filter report by district"
            className="p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717] font-semibold"
          >
            <option value="">All Districts</option>
            {options.districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      </Card>

      {reportSummary && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Card className="p-4! border-t-4! border-t-[#FFD92F]">
              <span className="text-[11px] font-bold text-[#525252] block">Total Grievances</span>
              <div className="text-2xl font-black text-[#171717] mt-0.5">
                {reportSummary.total_grievances.toLocaleString()}
              </div>
            </Card>
            <Card className="p-4! border-t-4! border-t-[#E9542F]">
              <span className="text-[11px] font-bold text-[#525252] block">Recurring</span>
              <div className="text-2xl font-black text-[#E9542F] mt-0.5">
                {reportSummary.recurring_grievances.toLocaleString()}
              </div>
            </Card>
            <Card className="p-4! border-t-4! border-t-[#FFD92F]">
              <span className="text-[11px] font-bold text-[#525252] block">Resolved</span>
              <div className="text-2xl font-black text-[#171717] mt-0.5">
                {reportSummary.resolved_count.toLocaleString()}
              </div>
            </Card>
            <Card className="p-4! border-t-4! border-t-[#E9542F]">
              <span className="text-[11px] font-bold text-[#525252] block">Avg Impact Change</span>
              <div className="text-2xl font-black text-[#171717] mt-0.5">
                {reportSummary.average_reduction_observed_pct}%
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card title="Top Departments">
              <div className="space-y-2 text-xs">
                {reportSummary.top_departments?.map((d: any, i: number) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2.5 bg-[#FFF3D6] rounded-lg border-2 border-[#222222]"
                  >
                    <span className="font-bold text-[#171717]">{d.department}</span>
                    <span className="font-black text-[#171717]">{d.count} complaints</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Top Districts">
              <div className="space-y-2 text-xs">
                {reportSummary.top_districts?.map((d: any, i: number) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2.5 bg-[#FFF3D6] rounded-lg border-2 border-[#222222]"
                  >
                    <span className="font-bold text-[#171717]">{d.district}</span>
                    <span className="font-black text-[#171717]">{d.count} complaints</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};
