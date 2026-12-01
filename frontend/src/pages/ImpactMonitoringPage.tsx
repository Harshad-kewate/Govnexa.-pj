import React, { useState, useEffect, useMemo } from 'react';
import { apiClient } from '../api/client';
import { Card } from '../components/common/Card';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { SectionHeader } from '../components/common/SectionHeader';
import { BarChart3, Info, AlertTriangle } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

export const ImpactMonitoringPage: React.FC = () => {
  const [impactData, setImpactData] = useState<{
    total_interventions_evaluated: number;
    aggregate_baseline_complaints: number;
    aggregate_post_complaints: number;
    average_reduction_pct: number;
    interventions_impact: any[];
  } | null>(null);
  const [departmentsPerf, setDepartmentsPerf] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadImpact = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      const [impRes, deptRes] = await Promise.allSettled([
        apiClient.get('/impact/summary'),
        apiClient.get('/dashboard/departments'),
      ]);

      if (impRes.status === 'fulfilled') {
        setImpactData(impRes.value.data);
      } else {
        setErrorMessage('Could not load intervention impact summary from the backend.');
      }

      if (deptRes.status === 'fulfilled') {
        setDepartmentsPerf(Array.isArray(deptRes.value.data) ? deptRes.value.data : []);
      }

      setIsLoading(false);
    };
    loadImpact();
  }, []);

  const comparisonChart = useMemo(
    () =>
      (impactData?.interventions_impact || []).map((itv) => ({
        name: itv.district,
        Before: itv.baseline_count,
        After: itv.post_intervention_count,
      })),
    [impactData]
  );

  const deptChart = useMemo(
    () =>
      departmentsPerf.slice(0, 6).map((d) => ({
        department: d.department.split('(')[0].trim(),
        Resolved: d.resolved,
        Recurring: d.recurring,
      })),
    [departmentsPerf]
  );

  if (isLoading && !impactData) {
    return <LoadingSpinner message="Measuring intervention impact..." />;
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Impact Monitoring"
        subtitle="Check whether interventions helped reduce repeat complaints"
        icon={BarChart3}
        badgeText="Measured From Demo DB"
      />

      {errorMessage && (
        <div role="alert" className="bg-[#E9542F]/15 border-2 border-[#E9542F] rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs text-[#171717] font-bold">
          <AlertTriangle className="w-4 h-4 text-[#E9542F] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="bg-[#FFF3D6] border-2 border-[#222222] rounded-xl px-4 py-2.5 flex items-center gap-2.5 text-xs text-[#171717]">
        <Info className="w-4 h-4 text-[#E9542F] shrink-0" />
        <span>
          <strong>Data Note:</strong> Figures below are calculated directly from the synthetic demonstration database (`govnexa.db`) over 30-day before/after windows.
        </span>
      </div>

      {impactData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="p-4! border-t-4! border-t-[#FFD92F]">
            <span className="text-[11px] font-bold text-[#525252] block">
              Before Intervention
            </span>
            <div className="text-2xl font-black text-[#171717] mt-0.5">
              {impactData.aggregate_baseline_complaints}
            </div>
          </Card>

          <Card className="p-4! border-t-4! border-t-[#FFD92F]">
            <span className="text-[11px] font-bold text-[#525252] block">
              After Intervention
            </span>
            <div className="text-2xl font-black text-[#171717] mt-0.5">
              {impactData.aggregate_post_complaints}
            </div>
          </Card>

          <Card className="p-4! border-t-4! border-t-[#E9542F]">
            <span className="text-[11px] font-bold text-[#525252] block">
              Change in Repeat Complaints
            </span>
            <div className="text-2xl font-black text-[#E9542F] mt-0.5">
              {impactData.average_reduction_pct}%
            </div>
          </Card>

          <Card className="p-4! border-t-4! border-t-[#FFD92F]">
            <span className="text-[11px] font-bold text-[#525252] block">
              Interventions Measured
            </span>
            <div className="text-2xl font-black text-[#171717] mt-0.5">
              {impactData.total_interventions_evaluated}
            </div>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Before vs. After Intervention" subtitle="Complaint counts by district">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChart} margin={{ top: 10, right: 15, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222222" strokeOpacity={0.14} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#171717' }} />
                <YAxis tick={{ fontSize: 10, fill: '#525252' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFCF3',
                    border: '2px solid #222222',
                    borderRadius: '10px',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
                <Bar dataKey="Before" name="Before" fill="#E9542F" stroke="#222222" strokeWidth={1.2} radius={[4, 4, 0, 0]} />
                <Bar dataKey="After" name="After" fill="#FFD92F" stroke="#222222" strokeWidth={1.2} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Department-wise Impact" subtitle="Resolved vs. recurring volume">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChart} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#222222" strokeOpacity={0.14} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#525252' }} />
                <YAxis type="category" dataKey="department" tick={{ fontSize: 10, fill: '#171717' }} width={120} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFCF3',
                    border: '2px solid #222222',
                    borderRadius: '10px',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
                <Bar dataKey="Resolved" fill="#FFD92F" stroke="#222222" strokeWidth={1.2} radius={[0, 4, 4, 0]} />
                <Bar dataKey="Recurring" fill="#E9542F" stroke="#222222" strokeWidth={1.2} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};
