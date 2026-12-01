import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { DashboardKPIs, DistrictPoint, RecentActivity } from '../types';
import { Card } from '../components/common/Card';
import { MetricTooltip } from '../components/common/MetricTooltip';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  AlertTriangle,
  Repeat,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  FileText,
  ChevronRight,
  Activity,
} from 'lucide-react';
import {
  AreaChart,
  Area,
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

export const DashboardPage: React.FC = () => {
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [districts, setDistricts] = useState<DistrictPoint[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>('');
  const [selectedDist, setSelectedDist] = useState<string>('');
  const [filterOptions, setFilterOptions] = useState<{ departments: string[]; districts: string[] }>({
    departments: [],
    districts: [],
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params = new URLSearchParams();
      if (selectedDept) params.append('department', selectedDept);
      if (selectedDist) params.append('district', selectedDist);

      const distParams = new URLSearchParams();
      if (selectedDept) distParams.append('department', selectedDept);

      const results = await Promise.allSettled([
        apiClient.get(`/dashboard/kpis?${params.toString()}`),
        apiClient.get(`/dashboard/trends?${params.toString()}`),
        apiClient.get(`/dashboard/departments?${params.toString()}`),
        apiClient.get(`/dashboard/districts?${distParams.toString()}`),
        apiClient.get('/dashboard/activities?limit=6'),
        apiClient.get('/dashboard/alerts'),
        apiClient.get('/grievances/meta/options'),
      ]);

      const [kpiRes, trendsRes, deptsRes, distRes, actRes, alertsRes, metaRes] = results;
      const failedEndpoints: string[] = [];

      if (kpiRes.status === 'fulfilled') {
        setKpis(kpiRes.value.data);
      } else {
        failedEndpoints.push('/dashboard/kpis');
      }

      if (trendsRes.status === 'fulfilled') {
        setTrends(Array.isArray(trendsRes.value.data) ? trendsRes.value.data : []);
      } else {
        setTrends([]);
        failedEndpoints.push('/dashboard/trends');
      }

      if (deptsRes.status === 'fulfilled') {
        setDepartments(Array.isArray(deptsRes.value.data) ? deptsRes.value.data : []);
      } else {
        setDepartments([]);
        failedEndpoints.push('/dashboard/departments');
      }

      if (distRes.status === 'fulfilled') {
        setDistricts(Array.isArray(distRes.value.data) ? distRes.value.data : []);
      } else {
        setDistricts([]);
        failedEndpoints.push('/dashboard/districts');
      }

      if (actRes.status === 'fulfilled') {
        setActivities(Array.isArray(actRes.value.data) ? actRes.value.data : []);
      } else {
        setActivities([]);
      }

      if (alertsRes.status === 'fulfilled') {
        setAlerts(Array.isArray(alertsRes.value.data) ? alertsRes.value.data : []);
      } else {
        setAlerts([]);
      }

      if (metaRes.status === 'fulfilled') {
        setFilterOptions({
          departments: metaRes.value.data?.departments || [],
          districts: metaRes.value.data?.districts || [],
        });
      }

      if (failedEndpoints.length > 0) {
        setErrorMessage(
          `Some dashboard endpoints did not respond (${failedEndpoints.join(', ')}). Check backend status and click Retry.`
        );
      }
    } catch (err: any) {
      console.error('Failed to load dashboard data:', err);
      setErrorMessage(
        err?.response?.data?.detail ||
          'Unable to reach GOVNEXA backend APIs. Verify that the backend server is running.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [selectedDept, selectedDist]);

  if (isLoading && !kpis && !errorMessage) {
    return <LoadingSpinner message="Loading dashboard data..." />;
  }

  const deptChartData = departments.slice(0, 6).map((d) => ({
    name: String(d.department || '').split('(')[0].trim(),
    total: d.total || 0,
    recurring: d.recurring || 0,
  }));

  const districtChartData = (selectedDist
    ? districts.filter((d) => d.district === selectedDist)
    : districts.slice(0, 8)
  ).map((d) => ({
    district: d.district,
    total: d.total,
    recurring: d.recurring,
    pending: d.pending,
    recurrence_rate: d.recurrence_rate,
  }));

  const tooltipStyle = {
    backgroundColor: '#FFFCF3',
    border: '2px solid #222222',
    borderRadius: '10px',
    fontSize: '11px',
    color: '#171717',
    boxShadow: '2px 2px 0px #222222',
  };

  return (
    <div className="space-y-4">
      {/* 1. Welcome Section */}
      <div className="bg-[#FFFCF3] rounded-xl border-2 border-[#222222] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-[3px_3px_0px_#222222]">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#171717] tracking-tight">
            Welcome to GOVNEXA
          </h1>
          <p className="text-xs sm:text-sm text-[#525252] mt-0.5 font-medium">
            Understand recurring grievances and prevent them at their source.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            aria-label="Filter by department"
            className="text-xs border-2 border-[#222222] rounded-lg px-2.5 py-2 bg-[#FFFCF3] text-[#171717] font-bold focus:outline-none focus:ring-2 focus:ring-[#FFD92F]"
          >
            <option value="">All Departments</option>
            {filterOptions.departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={selectedDist}
            onChange={(e) => setSelectedDist(e.target.value)}
            aria-label="Filter by district"
            className="text-xs border-2 border-[#222222] rounded-lg px-2.5 py-2 bg-[#FFFCF3] text-[#171717] font-bold focus:outline-none focus:ring-2 focus:ring-[#FFD92F]"
          >
            <option value="">All Districts</option>
            {filterOptions.districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {(selectedDept || selectedDist) && (
            <button
              type="button"
              onClick={() => {
                setSelectedDept('');
                setSelectedDist('');
              }}
              className="px-3 py-2 text-xs font-bold rounded-lg bg-[#E9542F] hover:bg-[#D44420] text-white border-2 border-[#222222] shadow-[2px_2px_0px_#222222] cursor-pointer"
            >
              Reset
            </button>
          )}

          <button
            type="button"
            onClick={fetchDashboardData}
            aria-label="Refresh metrics"
            title="Refresh dashboard"
            className="p-2 rounded-lg bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Explicit API Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="bg-[#E9542F]/15 border-2 border-[#E9542F] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#171717]"
        >
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="w-4 h-4 text-[#E9542F] shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={fetchDashboardData}
            className="px-3.5 py-1.5 rounded-lg bg-[#FFD92F] border-2 border-[#222222] font-bold hover:bg-[#F5CC18] cursor-pointer shrink-0 shadow-[2px_2px_0px_#222222]"
          >
            Retry Loading Data
          </button>
        </div>
      )}

      {/* Empty Dataset Info Banner */}
      {kpis && kpis.total_grievances === 0 && (
        <div className="bg-[#FFD92F]/35 border-2 border-[#222222] rounded-xl p-3.5 text-xs font-semibold text-[#171717]">
          No grievances match the active filters in the database. Reset filters or import CSV records to inspect data.
        </div>
      )}

      {/* 2. Five KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card className="p-4! border-t-4! border-t-[#FFD92F] hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-[#525252] mb-1">
            <span className="text-[11px] font-bold uppercase flex items-center gap-1 text-[#171717]">
              Total Grievances
              <MetricTooltip content="All registered complaints matching your selected filters." />
            </span>
            <FileText className="w-4 h-4 text-[#171717]" />
          </div>
          <div className="text-2xl font-black text-[#171717]">
            {kpis ? kpis.total_grievances.toLocaleString() : '—'}
          </div>
          <div className="text-[11px] text-[#525252] mt-0.5 font-medium">Recorded complaints</div>
        </Card>

        <Card className="p-4! border-t-4! border-t-[#E9542F] hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-[#525252] mb-1">
            <span className="text-[11px] font-bold uppercase flex items-center gap-1 text-[#171717]">
              Recurring Grievances
              <MetricTooltip content="Repeated complaints linked to ongoing local problems." />
            </span>
            <Repeat className="w-4 h-4 text-[#E9542F]" />
          </div>
          <div className="text-2xl font-black text-[#171717]">
            {kpis ? kpis.recurring_grievances.toLocaleString() : '—'}
          </div>
          <div className="text-[11px] text-[#525252] mt-0.5 font-medium">
            {kpis ? `${kpis.recurrence_rate_pct}% recurrence rate` : 'Repeat rate'}
          </div>
        </Card>

        <Card className="p-4! border-t-4! border-t-[#FFD92F] hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-[#525252] mb-1">
            <span className="text-[11px] font-bold uppercase flex items-center gap-1 text-[#171717]">
              Resolved Grievances
              <MetricTooltip content="Complaints marked resolved after departmental action." />
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#171717]" />
          </div>
          <div className="text-2xl font-black text-[#171717]">
            {kpis ? kpis.resolved_grievances.toLocaleString() : '—'}
          </div>
          <div className="text-[11px] text-[#525252] mt-0.5 font-medium">Closed cases</div>
        </Card>

        <Card className="p-4! border-t-4! border-t-[#E9542F] hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-[#525252] mb-1">
            <span className="text-[11px] font-bold uppercase flex items-center gap-1 text-[#171717]">
              Pending Grievances
              <MetricTooltip content="Open complaints waiting to be resolved." />
            </span>
            <Clock className="w-4 h-4 text-[#E9542F]" />
          </div>
          <div className="text-2xl font-black text-[#171717]">
            {kpis ? kpis.pending_grievances.toLocaleString() : '—'}
          </div>
          <div className="text-[11px] text-[#525252] mt-0.5 font-medium">Awaiting resolution</div>
        </Card>

        <Card className="p-4! border-t-4! border-t-[#FFD92F] col-span-2 md:col-span-1 hover:-translate-y-0.5">
          <div className="flex items-center justify-between text-[#525252] mb-1">
            <span className="text-[11px] font-bold uppercase flex items-center gap-1 text-[#171717]">
              Active Interventions
              <MetricTooltip content="Ongoing field actions addressing root causes." />
            </span>
            <ShieldCheck className="w-4 h-4 text-[#171717]" />
          </div>
          <div className="text-2xl font-black text-[#171717]">
            {kpis ? kpis.active_interventions : '—'}
          </div>
          <div className="text-[11px] text-[#525252] mt-0.5 font-medium">
            {kpis ? `of ${kpis.total_interventions} total` : 'Field operations'}
          </div>
        </Card>
      </div>

      {/* 3. Grievance Trends and Important Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card
          title="Grievance Trends"
          subtitle="Historical daily total vs. recurring complaints"
          className="lg:col-span-2"
        >
          {trends.length === 0 ? (
            <div className="h-[250px] flex items-center justify-center text-xs text-[#525252] bg-[#FFF3D6] rounded-lg border-2 border-[#222222]/25 font-medium">
              No historical trend records match the selected filters.
            </div>
          ) : (
            <div className="w-full h-[250px]">
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={trends} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222222" strokeOpacity={0.14} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#171717' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#525252' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px', color: '#171717' }} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Total Grievances"
                    stroke="#222222"
                    strokeWidth={2}
                    fill="#FFD92F"
                    fillOpacity={0.6}
                  />
                  <Area
                    type="monotone"
                    dataKey="recurring"
                    name="Recurring Grievances"
                    stroke="#E9542F"
                    strokeWidth={2}
                    fill="#E9542F"
                    fillOpacity={0.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Important Alerts" subtitle="High-recurrence warnings">
          <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
            {alerts.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#525252] font-medium">
                No important alerts right now.
              </div>
            ) : (
              alerts.map((alt) => (
                <div
                  key={alt.id}
                  className="p-3 rounded-lg bg-[#E9542F]/12 border-2 border-[#222222] text-xs flex items-center justify-between gap-2 hover:bg-[#E9542F]/20 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-bold text-[#171717]">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#E9542F] shrink-0" />
                      <span className="truncate">{alt.title}</span>
                    </div>
                    <p className="text-[11px] text-[#525252] truncate mt-0.5">{alt.message}</p>
                  </div>
                  <Link
                    to={alt.action_url || '/analysis'}
                    className="shrink-0 p-1 rounded bg-[#FFFCF3] border border-[#222222] hover:bg-[#FFD92F] text-[#171717]"
                    title="View details"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* 4. Department-wise Grievances */}
      <Card title="Department-wise Grievances" subtitle="Total vs. recurring grievances across departments">
        {deptChartData.length === 0 ? (
          <div className="h-[240px] flex items-center justify-center text-xs text-[#525252] bg-[#FFF3D6] rounded-lg border-2 border-[#222222]/25 font-medium">
            No department grievance data available for this selection.
          </div>
        ) : (
          <div className="w-full h-[250px]">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart
                data={deptChartData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#222222" strokeOpacity={0.14} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#525252' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#171717', fontWeight: 600 }}
                  width={150}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px', color: '#171717' }} />
                <Bar
                  dataKey="total"
                  name="Total Grievances"
                  fill="#FFD92F"
                  stroke="#222222"
                  strokeWidth={1.2}
                  radius={[0, 4, 4, 0]}
                />
                <Bar
                  dataKey="recurring"
                  name="Recurring Grievances"
                  fill="#E9542F"
                  stroke="#222222"
                  strokeWidth={1.2}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 5. District-wise Overview */}
      <Card
        title="District-wise Overview"
        subtitle="Grievance volume and repeat count across Madhya Pradesh districts"
        action={
          <Link
            to="/map"
            className="text-xs font-bold text-[#171717] bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] px-3 py-1.5 rounded-lg inline-flex items-center gap-1 transition-all hover:-translate-y-0.5"
          >
            View District Map <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      >
        {districtChartData.length === 0 ? (
          <div className="h-[240px] flex items-center justify-center text-xs text-[#525252] bg-[#FFF3D6] rounded-lg border-2 border-[#222222]/25 font-medium">
            No district grievance data available for this selection.
          </div>
        ) : (
          <div className="w-full h-[250px]">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={districtChartData} margin={{ top: 10, right: 15, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#222222" strokeOpacity={0.14} />
                <XAxis dataKey="district" tick={{ fontSize: 11, fill: '#171717', fontWeight: 600 }} />
                <YAxis tick={{ fontSize: 10, fill: '#525252' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px', color: '#171717' }} />
                <Bar
                  dataKey="total"
                  name="Total Grievances"
                  fill="#FFD92F"
                  stroke="#222222"
                  strokeWidth={1.2}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="recurring"
                  name="Recurring Grievances"
                  fill="#E9542F"
                  stroke="#222222"
                  strokeWidth={1.2}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* 6. Recent Activities */}
      <Card title="Recent Activities" subtitle="Latest recorded platform actions">
        {activities.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#525252] font-medium">
            No recent activities found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {activities.map((act) => (
              <div
                key={act.id}
                className="p-3 bg-[#FFF3D6] border-2 border-[#222222] rounded-lg text-xs space-y-1 hover:bg-[#FFD92F]/25 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-[#171717] flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5 text-[#E9542F]" />
                    {act.action.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[10px] text-[#525252] font-medium shrink-0">
                    {act.timestamp}
                  </span>
                </div>
                <p className="text-[11px] text-[#525252] line-clamp-1">{act.details}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
