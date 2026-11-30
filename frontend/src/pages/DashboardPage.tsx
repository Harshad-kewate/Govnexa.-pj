import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { DashboardKPIs } from '../types';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  FileText,
  CheckCircle2,
  Clock,
  Repeat,
  AlertOctagon,
  ShieldCheck,
  TrendingUp,
  Filter,
  RefreshCw,
  Sparkles,
  ArrowRight,
  AlertTriangle
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { Link } from 'react-router-dom';

const COLORS = ['#3730A3', '#4568F5', '#13B8A6', '#D4E84B', '#F06449', '#8B5CF6'];

export const DashboardPage: React.FC = () => {
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [feed, setFeed] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  
  // Filters
  const [selectedDept, setSelectedDept] = useState<string>('');
  const [selectedDist, setSelectedDist] = useState<string>('');
  const [filterOptions, setFilterOptions] = useState<{ departments: string[]; districts: string[] }>({
    departments: [],
    districts: []
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedDept) params.append('department', selectedDept);
      if (selectedDist) params.append('district', selectedDist);

      const [kpiRes, trendsRes, deptsRes, catsRes, feedRes, alertsRes, metaRes] = await Promise.all([
        apiClient.get(`/dashboard/kpis?${params.toString()}`),
        apiClient.get(`/dashboard/trends?${params.toString()}`),
        apiClient.get(`/dashboard/departments?${params.toString()}`),
        apiClient.get(`/dashboard/categories?${params.toString()}`),
        apiClient.get('/dashboard/feed'),
        apiClient.get('/dashboard/alerts'),
        apiClient.get('/grievances/meta/options')
      ]);

      setKpis(kpiRes.data);
      setTrends(trendsRes.data);
      setDepartments(deptsRes.data);
      setCategories(catsRes.data);
      setFeed(feedRes.data);
      setAlerts(alertsRes.data);
      setFilterOptions({
        departments: metaRes.data.departments,
        districts: metaRes.data.districts
      });
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [selectedDept, selectedDist]);

  if (isLoading && !kpis) {
    return <LoadingSpinner message="Analyzing CM Helpline grievance intelligence..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header and Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E5E7F0]">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#17243A] tracking-tight">
            Executive Intelligence Command
          </h1>
          <p className="text-xs text-[#7B8798] mt-0.5">
            Madhya Pradesh CM Helpline 181 • Real-Time Recurrence & Root Cause Monitoring
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white border border-[#E5E7F0] rounded-lg px-2.5 py-1 text-xs shadow-xs">
            <Filter className="w-3.5 h-3.5 text-[#64748B]" />
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="bg-transparent text-xs font-semibold text-[#17243A] focus:outline-none cursor-pointer"
            >
              <option value="">All Departments</option>
              {filterOptions.departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-white border border-[#E5E7F0] rounded-lg px-2.5 py-1 text-xs shadow-xs">
            <select
              value={selectedDist}
              onChange={(e) => setSelectedDist(e.target.value)}
              className="bg-transparent text-xs font-semibold text-[#17243A] focus:outline-none cursor-pointer"
            >
              <option value="">All Districts (Statewide)</option>
              {filterOptions.districts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <button
            onClick={fetchDashboardData}
            title="Refresh Intelligence Data"
            className="p-1.5 bg-white border border-[#E5E7F0] hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#17243A] rounded-lg shadow-xs transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      {kpis && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          <Card className="p-4! border-l-4 border-l-[#3730A3]">
            <div className="flex items-center justify-between text-[#7B8798] mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total</span>
              <FileText className="w-4 h-4 text-[#3730A3]" />
            </div>
            <div className="text-2xl font-black text-[#17243A]">{kpis.total_grievances.toLocaleString()}</div>
            <div className="text-[10px] text-[#7B8798] mt-1 font-medium">Recorded Filings</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#F06449]">
            <div className="flex items-center justify-between text-[#7B8798] mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Recurring</span>
              <Repeat className="w-4 h-4 text-[#F06449]" />
            </div>
            <div className="text-2xl font-black text-[#F06449]">{kpis.recurring_grievances.toLocaleString()}</div>
            <div className="text-[10px] text-[#7B8798] mt-1 font-medium">
              Rate: <span className="font-bold text-[#F06449]">{kpis.recurrence_rate_pct}%</span>
            </div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#13B8A6]">
            <div className="flex items-center justify-between text-[#7B8798] mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Resolved</span>
              <CheckCircle2 className="w-4 h-4 text-[#13B8A6]" />
            </div>
            <div className="text-2xl font-black text-[#13B8A6]">{kpis.resolved_grievances.toLocaleString()}</div>
            <div className="text-[10px] text-[#7B8798] mt-1 font-medium">Turnaround Logged</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#F59E0B]">
            <div className="flex items-center justify-between text-[#7B8798] mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Pending</span>
              <Clock className="w-4 h-4 text-[#F59E0B]" />
            </div>
            <div className="text-2xl font-black text-[#17243A]">{kpis.pending_grievances.toLocaleString()}</div>
            <div className="text-[10px] text-[#7B8798] mt-1 font-medium">Unresolved Backlog</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#DC2626]">
            <div className="flex items-center justify-between text-[#7B8798] mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">High Prio</span>
              <AlertOctagon className="w-4 h-4 text-[#DC2626]" />
            </div>
            <div className="text-2xl font-black text-[#DC2626]">{kpis.high_priority_issues}</div>
            <div className="text-[10px] text-[#7B8798] mt-1 font-medium">Critical Attention</div>
          </Card>

          <Card className="p-4! border-l-4 border-l-[#4568F5]">
            <div className="flex items-center justify-between text-[#7B8798] mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Active ITV</span>
              <ShieldCheck className="w-4 h-4 text-[#4568F5]" />
            </div>
            <div className="text-2xl font-black text-[#4568F5]">{kpis.active_interventions}</div>
            <div className="text-[10px] text-[#7B8798] mt-1 font-medium">Field Operations</div>
          </Card>
        </div>
      )}

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Over Time */}
        <Card
          title="Grievance Filings vs. Recurring Pattern Trend"
          subtitle="Timeline of incoming public grievances compared with recurring complaints"
          className="lg:col-span-2"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3730A3" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3730A3" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRecurring" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F06449" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#F06449" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7F0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#7B8798' }} />
                <YAxis tick={{ fontSize: 10, fill: '#7B8798' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7F0',
                    borderRadius: '8px',
                    fontSize: '11px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total Grievances"
                  stroke="#3730A3"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorTotal)"
                />
                <Area
                  type="monotone"
                  dataKey="recurring"
                  name="Recurring Complaints"
                  stroke="#F06449"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRecurring)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Category Breakdown */}
        <Card
          title="Category Distribution"
          subtitle="Breakdown across key public services"
        >
          <div className="h-72 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categories}
                  dataKey="total"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={45}
                  paddingAngle={3}
                >
                  {categories.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7F0',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Legend
                  layout="horizontal"
                  verticalAlign="bottom"
                  align="center"
                  wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Second Row: Department Distribution & Active Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Distribution */}
        <Card
          title="Department Recurrence Burden"
          subtitle="Total complaints vs recurring volume by department"
          className="lg:col-span-2"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={departments.slice(0, 6)}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 40, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7F0" />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#7B8798' }} />
                <YAxis
                  type="category"
                  dataKey="department"
                  tick={{ fontSize: 10, fill: '#17243A', width: 90 }}
                  width={110}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7F0',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Bar dataKey="total" name="Total Filings" fill="#3730A3" radius={[0, 4, 4, 0]} />
                <Bar dataKey="recurring" name="Recurring Complaints" fill="#F06449" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Alerts Center */}
        <Card
          title="Alert Center"
          subtitle="Real-time operational warnings"
          action={
            <Link to="/analysis" className="text-xs font-bold text-[#4568F5] hover:underline">
              View All
            </Link>
          }
        >
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {alerts.length === 0 ? (
              <p className="text-xs text-[#7B8798] text-center py-6">No critical alerts detected.</p>
            ) : (
              alerts.map((alt) => (
                <div
                  key={alt.id}
                  className={`p-3 rounded-xl border text-xs ${
                    alt.severity === 'critical'
                      ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                      : alt.severity === 'warning'
                      ? 'bg-[#FEFCE8] border-[#FEF08A] text-[#854D0E]'
                      : 'bg-[#EEF2FF] border-[#C7D2FE] text-[#3730A3]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {alt.title}
                    </span>
                    <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-white/70">
                      {alt.district}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed">{alt.message}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Third Row: AI Intelligence Feed */}
      <Card
        title="AI Intelligence Feed: Detected Pattern Hypotheses"
        subtitle="Empirical cluster synthesis distinguishing observed patterns from AI-generated hypotheses"
        action={
          <Link
            to="/analysis"
            className="text-xs font-bold bg-[#EEF2FF] text-[#3730A3] hover:bg-[#E0E7FF] px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4568F5]" /> Deep Analysis Engine
          </Link>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {feed.map((item) => (
            <div
              key={item.id}
              className="bg-[#F8FAFC] border border-[#E5E7F0] rounded-xl p-4 flex flex-col justify-between hover:border-[#3730A3] transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant="primary" size="sm">
                    {item.district}
                  </Badge>
                  <span className="text-[10px] font-bold text-[#13B8A6] bg-[#F0FDF4] border border-[#BBF7D0] px-2 py-0.5 rounded-full">
                    {Math.round(item.confidence_score * 100)}% Confidence
                  </span>
                </div>

                <div className="text-[11px] font-bold text-[#17243A] line-clamp-1 mb-1">
                  {item.cluster_name}
                </div>

                <div className="mt-2 space-y-2 text-[11px]">
                  <div>
                    <span className="font-bold text-[#475569] uppercase text-[9px] block">
                      Observed Pattern:
                    </span>
                    <p className="text-[#17243A] leading-snug line-clamp-2">
                      {item.observed_pattern}
                    </p>
                  </div>

                  <div className="bg-white p-2 rounded-lg border border-[#E5E7F0]">
                    <span className="font-bold text-[#3730A3] uppercase text-[9px] block">
                      AI Root Cause Hypothesis:
                    </span>
                    <p className="text-[#3730A3] font-medium leading-snug line-clamp-2">
                      {item.ai_hypothesis}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-[#E5E7F0] flex items-center justify-between text-[10px]">
                <span className="text-[#7B8798]">{item.complaint_count} Complaints linked</span>
                <Link
                  to={`/analysis`}
                  className="font-bold text-[#4568F5] hover:underline flex items-center gap-0.5"
                >
                  Verify <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
