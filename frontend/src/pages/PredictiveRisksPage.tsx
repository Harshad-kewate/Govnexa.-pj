import React, { useState, useEffect, useMemo } from 'react';
import { apiClient } from '../api/client';
import { PredictiveRiskItem } from '../types';
import { Card } from '../components/common/Card';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { SectionHeader } from '../components/common/SectionHeader';
import { TrendingUp, MapPin, Info, ArrowRight } from 'lucide-react';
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
import { Link } from 'react-router-dom';

export const PredictiveRisksPage: React.FC = () => {
  const [riskData, setRiskData] = useState<{
    status: string;
    high_risk_count?: number;
    medium_risk_count?: number;
    low_risk_count?: number;
    risk_items: PredictiveRiskItem[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [riskLevelFilter, setRiskLevelFilter] = useState<string>('');

  useEffect(() => {
    setIsLoading(true);
    apiClient
      .get('/prediction/risks')
      .then((res) => setRiskData(res.data))
      .catch((err) => console.error('Failed to load predictions:', err))
      .finally(() => setIsLoading(false));
  }, []);

  const items = useMemo(
    () =>
      (riskData?.risk_items || []).filter((item) =>
        riskLevelFilter ? item.risk_level.toLowerCase() === riskLevelFilter.toLowerCase() : true
      ),
    [riskData, riskLevelFilter]
  );

  const highRiskDistricts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of riskData?.risk_items || []) {
      if (item.risk_level === 'High') {
        map.set(item.district, (map.get(item.district) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([district, count]) => ({ district, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [riskData]);

  const highRiskDepts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of riskData?.risk_items || []) {
      if (item.risk_level === 'High') {
        map.set(item.department, (map.get(item.department) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([department, count]) => ({ department: department.split('(')[0].trim(), count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [riskData]);

  const trendChartData = useMemo(
    () =>
      items.slice(0, 7).map((item) => ({
        name: `${item.district} (${item.category.split(' ')[0]})`,
        ActualLast30d: item.recent_count,
        ExpectedNext30d: item.projected_next_30d,
      })),
    [items]
  );

  if (isLoading && !riskData) {
    return <LoadingSpinner message="Loading predictions..." />;
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Predictions"
        subtitle="See which districts and departments may experience more repeat complaints in the next 30 days"
        icon={TrendingUp}
        badgeText="30-Day Outlook"
        actions={
          <select
            value={riskLevelFilter}
            onChange={(e) => setRiskLevelFilter(e.target.value)}
            aria-label="Filter predictions by risk level"
            className="text-xs border-2 border-[#222222] rounded-lg px-3 py-2 bg-[#FFFCF3] text-[#171717] font-bold"
          >
            <option value="">All Risk Levels</option>
            <option value="High">High Risk ({riskData?.high_risk_count || 0})</option>
            <option value="Medium">Medium Risk ({riskData?.medium_risk_count || 0})</option>
            <option value="Low">Low Risk ({riskData?.low_risk_count || 0})</option>
          </select>
        }
      />

      <div className="bg-[#E9542F]/15 border-2 border-[#222222] rounded-xl px-4 py-2.5 flex items-center gap-2.5 text-xs text-[#171717]">
        <Info className="w-4 h-4 text-[#E9542F] shrink-0" />
        <span>
          <strong>Actual Data vs. Prediction:</strong> "Actual (Last 30 Days)" shows real recorded complaints. "Expected (Next 30 Days)" is a statistical forecast, not a certainty.
        </span>
      </div>

      {/* High-risk Districts & Departments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card title="High-Risk Districts" subtitle="Districts with rising repeat complaints">
          <div className="grid grid-cols-2 gap-2">
            {highRiskDistricts.map((d) => (
              <div
                key={d.district}
                className="p-3 rounded-lg bg-[#E9542F]/12 border-2 border-[#222222] flex items-center justify-between text-xs"
              >
                <span className="font-bold text-[#171717] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#E9542F]" /> {d.district}
                </span>
                <span className="font-black text-[#E9542F]">{d.count} alerts</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="High-Risk Departments" subtitle="Departments facing potential surge">
          <div className="space-y-2">
            {highRiskDepts.map((dept) => (
              <div
                key={dept.department}
                className="p-2.5 rounded-lg bg-[#FFF3D6] border-2 border-[#222222] flex items-center justify-between text-xs"
              >
                <span className="font-bold text-[#171717]">{dept.department}</span>
                <span className="font-bold px-2 py-0.5 rounded bg-[#E9542F] text-white border border-[#222222]">
                  {dept.count} high-risk areas
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Expected Grievance Trends Chart */}
      <Card
        title="Expected Grievance Trends"
        subtitle="Actual complaints (last 30 days) vs. expected complaints (next 30 days)"
      >
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trendChartData} margin={{ top: 10, right: 15, left: -15, bottom: 15 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222222" strokeOpacity={0.14} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#171717' }} />
              <YAxis tick={{ fontSize: 10, fill: '#525252' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFCF3',
                  border: '2px solid #222222',
                  borderRadius: '10px',
                  fontSize: '11px',
                  color: '#171717',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
              <Bar dataKey="ActualLast30d" name="Actual (Last 30 Days)" fill="#FFD92F" stroke="#222222" strokeWidth={1.2} radius={[4, 4, 0, 0]} />
              <Bar dataKey="ExpectedNext30d" name="Expected (Next 30 Days)" fill="#E9542F" stroke="#222222" strokeWidth={1.2} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Recurrence Risk Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.slice(0, 12).map((item, idx) => (
          <Card key={idx} className="p-4!">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-black text-sm text-[#171717]">
                {item.district} — {item.category}
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-[#222222] ${
                  item.risk_level === 'High'
                    ? 'bg-[#E9542F] text-white'
                    : item.risk_level === 'Medium'
                    ? 'bg-[#FFD92F] text-[#171717]'
                    : 'bg-[#F5EBDD] text-[#171717]'
                }`}
              >
                {item.risk_level} Risk
              </span>
            </div>
            <p className="text-xs text-[#525252] mb-3">{item.department}</p>

            <div className="grid grid-cols-3 gap-2 text-center bg-[#FFF3D6] p-2.5 rounded-lg border-2 border-[#222222] text-xs mb-3">
              <div>
                <span className="text-[10px] text-[#525252] block">Actual (30d)</span>
                <span className="font-black text-[#171717]">{item.recent_count}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#525252] block">Recurrence Rate</span>
                <span className="font-black text-[#171717]">{item.recurrence_rate_pct}%</span>
              </div>
              <div>
                <span className="text-[10px] text-[#525252] block">Expected (30d)</span>
                <span className="font-black text-[#E9542F]">~{item.projected_next_30d}</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-[#525252] font-semibold">Risk Score: {item.composite_score}/100</span>
              <Link
                to={`/recommendations?district=${encodeURIComponent(item.district)}`}
                className="font-bold text-[#171717] bg-[#FFD92F] hover:bg-[#F5CC18] border border-[#222222] px-3 py-1 rounded-lg inline-flex items-center gap-1"
              >
                See Action Plan <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
