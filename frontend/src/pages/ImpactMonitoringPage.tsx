import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  BarChart3,
  TrendingDown,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Layers,
  MapPin,
  ArrowDownRight,
  ShieldCheck,
  Info
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

export const ImpactMonitoringPage: React.FC = () => {
  const [impactData, setImpactData] = useState<{
    total_interventions_evaluated: number;
    completed_interventions: number;
    active_interventions: number;
    aggregate_baseline_complaints: number;
    aggregate_post_complaints: number;
    average_reduction_pct: number;
    interventions_impact: any[];
  } | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedDept, setSelectedDept] = useState<string>('');
  const [selectedDist, setSelectedDist] = useState<string>('');

  const fetchImpact = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedDept) params.append('department', selectedDept);
      if (selectedDist) params.append('district', selectedDist);

      const res = await apiClient.get(`/impact/summary?${params.toString()}`);
      setImpactData(res.data);
    } catch (err) {
      console.error('Failed to load impact data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchImpact();
  }, [selectedDept, selectedDist]);

  if (isLoading && !impactData) {
    return <LoadingSpinner message="Calculating empirical pre vs post intervention shifts from database records..." />;
  }

  // Format chart data for each intervention
  const chartData = impactData?.interventions_impact.map((itv) => ({
    name: itv.title.length > 20 ? `${itv.title.substring(0, 20)}...` : itv.title,
    fullTitle: itv.title,
    PreIntervention: itv.baseline_count,
    PostIntervention: itv.post_intervention_count,
    reduction: itv.observed_reduction_pct,
  })) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E5E7F0]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#17243A] tracking-tight">
              Intervention Impact & Recurrence Verification
            </h1>
            <span className="bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-[#13B8A6]" /> Database-Verified Impact
            </span>
          </div>
          <p className="text-xs text-[#7B8798] mt-0.5">
            Empirical before-and-after grievance reduction measured strictly from actual CM Helpline database records
          </p>
        </div>

        <div className="text-xs font-bold text-[#13B8A6] bg-[#F0FDF4] px-3 py-1.5 rounded-lg border border-[#BBF7D0]">
          Average Reduction: ~{impactData?.average_reduction_pct}%
        </div>
      </div>

      {/* Aggregate KPI Cards */}
      {impactData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="p-4! border-l-4 border-l-[#13B8A6]">
            <span className="text-[10px] font-bold text-[#7B8798] uppercase">Average Recurrence Drop</span>
            <div className="text-2xl font-black text-[#13B8A6] mt-1">
              {impactData.average_reduction_pct}%
            </div>
            <div className="text-[10px] text-[#7B8798]">Across tracked operations</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#3730A3]">
            <span className="text-[10px] font-bold text-[#7B8798] uppercase">Pre-ITV Baseline</span>
            <div className="text-2xl font-black text-[#17243A] mt-1">
              {impactData.aggregate_baseline_complaints}
            </div>
            <div className="text-[10px] text-[#7B8798]">Complaints in 30d window prior</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#4568F5]">
            <span className="text-[10px] font-bold text-[#7B8798] uppercase">Post-ITV Complaints</span>
            <div className="text-2xl font-black text-[#4568F5] mt-1">
              {impactData.aggregate_post_complaints}
            </div>
            <div className="text-[10px] text-[#7B8798]">Complaints during/after deployment</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#D4E84B]">
            <span className="text-[10px] font-bold text-[#7B8798] uppercase">Tracked Operations</span>
            <div className="text-2xl font-black text-[#17243A] mt-1">
              {impactData.total_interventions_evaluated}
            </div>
            <div className="text-[10px] text-[#7B8798]">{impactData.completed_interventions} completed</div>
          </Card>
        </div>
      )}

      {/* Before vs After Comparison Chart */}
      <Card
        title="Empirical Pre vs. Post Intervention Volume Comparison"
        subtitle="30-day pre-intervention baseline vs 30-day post-intervention complaint volume from database"
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 15, right: 20, left: -10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7F0" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#17243A' }} />
              <YAxis tick={{ fontSize: 10, fill: '#7B8798' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E7F0',
                  borderRadius: '8px',
                  fontSize: '11px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              <Bar dataKey="PreIntervention" name="Baseline (Pre-Intervention)" fill="#F06449" radius={[4, 4, 0, 0]} />
              <Bar dataKey="PostIntervention" name="Post-Intervention Filings" fill="#13B8A6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Detailed Intervention Impact Cards */}
      <div className="space-y-4">
        <h3 className="font-extrabold text-base text-[#17243A]">Operation-by-Operation Impact Breakdown</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {impactData?.interventions_impact.map((itv, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl border border-[#E5E7F0] p-5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-[#3730A3]">{itv.intervention_id}</span>
                <Badge
                  variant={itv.status === 'completed' ? 'success' : 'primary'}
                  size="sm"
                >
                  {itv.status.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>

              <h4 className="font-bold text-sm text-[#17243A] leading-snug">{itv.title}</h4>

              <div className="flex items-center gap-2 text-[11px] text-[#7B8798]">
                <MapPin className="w-3.5 h-3.5 text-[#64748B]" />
                <span className="font-semibold text-[#17243A]">{itv.district}</span>
                <span>•</span>
                <span>{itv.category}</span>
                <span>•</span>
                <span>{itv.evaluation_window_days}d Window</span>
              </div>

              {/* Numbers Comparison */}
              <div className="grid grid-cols-3 gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-[#E5E7F0] text-center text-xs">
                <div>
                  <span className="text-[10px] text-[#7B8798] uppercase font-bold block">Baseline</span>
                  <span className="font-bold text-[#17243A]">{itv.baseline_count} complaints</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#7B8798] uppercase font-bold block">Post-ITV</span>
                  <span className="font-bold text-[#17243A]">{itv.post_intervention_count} complaints</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#7B8798] uppercase font-bold block">Observed Change</span>
                  <span
                    className={`font-black text-sm ${
                      itv.observed_reduction_pct >= 0 ? 'text-[#13B8A6]' : 'text-[#F06449]'
                    }`}
                  >
                    {itv.observed_reduction_pct >= 0
                      ? `-${itv.observed_reduction_pct}%`
                      : `+${Math.abs(itv.observed_reduction_pct)}%`}
                  </span>
                </div>
              </div>

              {/* Empirical note */}
              <p className="text-[10px] text-[#7B8798] italic">
                {itv.disclaimer}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Methodological Notice */}
      <div className="bg-[#F8FAFC] border border-[#E5E7F0] rounded-xl p-4 flex items-start gap-3 text-xs text-[#475569]">
        <Info className="w-5 h-5 shrink-0 text-[#3730A3] mt-0.5" />
        <div className="space-y-1">
          <strong className="text-[#17243A] block">SCIENTIFIC IMPACT EVALUATION STANDARD:</strong>
          <p className="text-[11px] leading-relaxed">
            A decrease in complaint frequency following an engineering intervention demonstrates strong empirical correlation
            within the specified temporal and geographic window. While external seasonal variations may contribute,
            the observed reductions provide administrators with evidence-backed validation of preventive resource allocation.
          </p>
        </div>
      </div>
    </div>
  );
};
