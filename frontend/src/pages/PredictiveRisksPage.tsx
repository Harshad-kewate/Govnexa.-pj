import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { PredictiveRiskItem } from '../types';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  TrendingUp,
  AlertTriangle,
  ShieldAlert,
  ArrowUpRight,
  Info,
  Calendar,
  Layers,
  MapPin,
  ArrowRight,
  Sliders
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const PredictiveRisksPage: React.FC = () => {
  const [riskData, setRiskData] = useState<{
    status: string;
    evaluated_clusters_count?: number;
    high_risk_count?: number;
    medium_risk_count?: number;
    low_risk_count?: number;
    risk_items: PredictiveRiskItem[];
    methodology?: string;
    message?: string;
  } | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedDept, setSelectedDept] = useState<string>('');
  const [selectedDist, setSelectedDist] = useState<string>('');
  const [riskLevelFilter, setRiskLevelFilter] = useState<string>('');

  const fetchRisks = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedDept) params.append('department', selectedDept);
      if (selectedDist) params.append('district', selectedDist);

      const res = await apiClient.get(`/prediction/risks?${params.toString()}`);
      setRiskData(res.data);
    } catch (err) {
      console.error('Failed to load predictive risks:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRisks();
  }, [selectedDept, selectedDist]);

  if (isLoading && !riskData) {
    return <LoadingSpinner message="Calculating Poisson trend velocities & recurrence risk indices..." />;
  }

  const filteredItems = riskData?.risk_items.filter((item) => {
    if (riskLevelFilter && item.risk_level !== riskLevelFilter) return false;
    return true;
  }) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E5E7F0]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#17243A] tracking-tight">
              Predictive Recurrence Risk Intelligence
            </h1>
            <span className="bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-[#4568F5]" /> 30-Day Forward Forecast
            </span>
          </div>
          <p className="text-xs text-[#7B8798] mt-0.5">
            Empirical forecasting of public services and district sectors with accelerating recurrence momentum
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-2">
          <select
            value={riskLevelFilter}
            onChange={(e) => setRiskLevelFilter(e.target.value)}
            className="text-xs border border-[#E5E7F0] rounded-md px-2.5 py-1.5 bg-white text-[#17243A] focus:outline-none"
          >
            <option value="">All Risk Levels</option>
            <option value="High">High Risk Only</option>
            <option value="Medium">Medium Risk</option>
            <option value="Low">Low Risk</option>
          </select>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {riskData && riskData.status === 'success' && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Card className="p-4! border-l-4 border-l-[#F06449]">
            <div className="text-[11px] font-bold uppercase text-[#7B8798]">High Recurrence Risk</div>
            <div className="text-2xl font-black text-[#F06449] mt-1">{riskData.high_risk_count}</div>
            <div className="text-[10px] text-[#7B8798]">Urgent preventive action required</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#F59E0B]">
            <div className="text-[11px] font-bold uppercase text-[#7B8798]">Medium Risk Sectors</div>
            <div className="text-2xl font-black text-[#F59E0B] mt-1">{riskData.medium_risk_count}</div>
            <div className="text-[10px] text-[#7B8798]">Escalation tracking active</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#13B8A6]">
            <div className="text-[11px] font-bold uppercase text-[#7B8798]">Stable / Low Risk</div>
            <div className="text-2xl font-black text-[#13B8A6] mt-1">{riskData.low_risk_count}</div>
            <div className="text-[10px] text-[#7B8798]">Standard monitoring baseline</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#3730A3]">
            <div className="text-[11px] font-bold uppercase text-[#7B8798]">Evaluated Sectors</div>
            <div className="text-2xl font-black text-[#3730A3] mt-1">{riskData.evaluated_clusters_count}</div>
            <div className="text-[10px] text-[#7B8798]">District & Dept Combinations</div>
          </Card>
        </div>
      )}

      {/* Forecast Disclaimer Box */}
      <div className="bg-[#EEF2FF] border border-[#C7D2FE] rounded-xl p-3.5 flex items-start gap-3 text-xs text-[#3730A3]">
        <Info className="w-5 h-5 shrink-0 text-[#4568F5] mt-0.5" />
        <div className="space-y-0.5">
          <strong className="font-bold">METHODOLOGICAL TRANSPARENCY NOTICE:</strong>
          <p className="text-[11px] text-[#475569] leading-relaxed">
            {riskData?.methodology}. Forecasts are statistical trend projections based on historical filing velocity,
            unresolved complaint friction, and semantic cluster density. Predictions serve as decision-support alerts
            and do not replace on-ground administrative evaluations.
          </p>
        </div>
      </div>

      {/* Risk Items Grid */}
      {filteredItems.length === 0 ? (
        <Card className="text-center py-12 text-xs text-[#7B8798]">
          No risk items match the current filters.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredItems.map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl border border-[#E5E7F0] p-5 shadow-xs hover:border-[#3730A3] hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header row */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2.5 py-1 rounded-full text-xs font-black uppercase text-white shadow-xs"
                      style={{ backgroundColor: item.risk_color }}
                    >
                      {item.risk_level} Risk
                    </span>
                    <span className="text-xs font-bold text-[#17243A]">
                      Index: {item.composite_score} / 100
                    </span>
                  </div>

                  <span className="text-[11px] text-[#7B8798] flex items-center gap-1 font-medium">
                    <Calendar className="w-3.5 h-3.5" /> {item.prediction_period}
                  </span>
                </div>

                {/* District & Department Title */}
                <div className="mb-3">
                  <h3 className="font-extrabold text-base text-[#17243A]">
                    {item.district} • {item.category}
                  </h3>
                  <p className="text-xs text-[#7B8798] font-medium">{item.department}</p>
                </div>

                {/* Statistical Metrics Row */}
                <div className="grid grid-cols-3 gap-2 bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E5E7F0] mb-3 text-xs text-center">
                  <div>
                    <span className="text-[10px] text-[#7B8798] uppercase font-bold block">30d Velocity</span>
                    <span className="font-bold text-[#17243A]">{item.recent_count} filings</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#7B8798] uppercase font-bold block">Growth Rate</span>
                    <span
                      className={`font-bold ${
                        item.growth_rate_pct > 0 ? 'text-[#F06449]' : 'text-[#13B8A6]'
                      }`}
                    >
                      {item.growth_rate_pct > 0 ? `+${item.growth_rate_pct}%` : `${item.growth_rate_pct}%`}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#7B8798] uppercase font-bold block">Next 30d Proj</span>
                    <span className="font-black text-[#3730A3]">~{item.projected_next_30d} filings</span>
                  </div>
                </div>

                {/* Explainable AI narrative */}
                <div className="bg-[#F8FAFC] p-3 rounded-lg border border-[#E5E7F0] text-xs space-y-1.5 mb-3">
                  <span className="text-[10px] font-bold text-[#475569] uppercase tracking-wider block">
                    Model Explanation & Warning Signals:
                  </span>
                  <p className="text-[11px] text-[#334155] leading-relaxed">{item.explanation}</p>
                </div>

                {/* Indicators list */}
                <div className="space-y-1 text-[11px] text-[#64748B]">
                  {item.supporting_indicators.map((ind, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#3730A3]" />
                      <span>{ind}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action button */}
              <div className="mt-4 pt-3 border-t border-[#E5E7F0] flex items-center justify-between">
                <Link
                  to={`/grievances?district=${item.district}&category=${item.category}`}
                  className="text-xs font-bold text-[#64748B] hover:text-[#17243A]"
                >
                  View Past Grievances
                </Link>

                <Link
                  to={`/recommendations?district=${item.district}`}
                  className="bg-[#3730A3] hover:bg-[#2E2888] text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                >
                  Initiate Preventive Action <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
