import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { Grievance } from '../types';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle,
  Repeat,
  AlertTriangle,
  MapPin,
  Calendar,
  Layers,
  ChevronLeft,
  ChevronRight,
  Shield,
  Workflow
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const GrievancesPage: React.FC = () => {
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(15);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [department, setDepartment] = useState<string>('');
  const [district, setDistrict] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [status, setStatus] = useState<string>('');
  const [priority, setPriority] = useState<string>('');
  const [isRecurring, setIsRecurring] = useState<string>('');

  // Dropdown options from backend
  const [options, setOptions] = useState<{
    departments: string[];
    districts: string[];
    categories: string[];
  }>({
    departments: [],
    districts: [],
    categories: []
  });

  // Selected Grievance for Detail Drawer/Modal
  const [selectedGrievanceId, setSelectedGrievanceId] = useState<number | null>(null);
  const [detailData, setDetailData] = useState<any | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(false);

  // Fetch Meta Options
  useEffect(() => {
    apiClient.get('/grievances/meta/options').then((res) => {
      setOptions({
        departments: res.data.departments,
        districts: res.data.districts,
        categories: res.data.categories
      });
    });
  }, []);

  // Fetch Grievances List
  const fetchGrievances = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        page_size: pageSize.toString(),
      });
      if (search) params.append('search', search);
      if (department) params.append('department', department);
      if (district) params.append('district', district);
      if (category) params.append('category', category);
      if (status) params.append('status', status);
      if (priority) params.append('priority', priority);
      if (isRecurring !== '') params.append('is_recurring', isRecurring);

      const res = await apiClient.get(`/grievances?${params.toString()}`);
      setGrievances(res.data.items);
      setTotal(res.data.total);
      setTotalPages(res.data.total_pages);
    } catch (err) {
      console.error('Failed to fetch grievances:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGrievances();
  }, [page, pageSize, department, district, category, status, priority, isRecurring]);

  // Handle Search submit / debounce
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchGrievances();
  };

  // Open Detail Modal
  const openDetail = async (id: number) => {
    setSelectedGrievanceId(id);
    setIsDetailLoading(true);
    try {
      const res = await apiClient.get(`/grievances/${id}`);
      setDetailData(res.data);
    } catch (err) {
      console.error('Failed to load detail:', err);
    } finally {
      setIsDetailLoading(false);
    }
  };

  // Quick Status Update
  const updateStatus = async (id: number, newStatus: string) => {
    try {
      await apiClient.patch(`/grievances/${id}`, { status: newStatus });
      fetchGrievances();
      if (selectedGrievanceId === id) {
        openDetail(id);
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E5E7F0]">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#17243A] tracking-tight">
            Grievance Registry & Lifecycle Management
          </h1>
          <p className="text-xs text-[#7B8798] mt-0.5">
            Real-time searchable database of CM Helpline public complaints • Total: {total.toLocaleString()} records
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`${apiClient.defaults.baseURL}/reports/export-csv?report_type=grievances`}
            target="_blank"
            rel="noreferrer"
            className="bg-white border border-[#E5E7F0] hover:bg-[#F8FAFC] text-[#17243A] text-xs font-bold px-3 py-1.5 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#3730A3]" /> Export CSV
          </a>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <Card className="p-4!">
        <form onSubmit={handleSearchSubmit} className="space-y-3">
          <div className="flex flex-col md:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#94A3B8]" />
              <input
                type="text"
                placeholder="Search by ID, keyword (e.g. transformer, pipeline, ration), or locality..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs border border-[#E5E7F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3730A3] bg-[#F8FAFC]"
              />
            </div>
            <button
              type="submit"
              className="w-full md:w-auto bg-[#3730A3] hover:bg-[#2E2888] text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
            >
              Search
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 pt-2 border-t border-[#E5E7F0]">
            <select
              value={department}
              onChange={(e) => { setDepartment(e.target.value); setPage(1); }}
              className="text-xs border border-[#E5E7F0] rounded-md px-2 py-1.5 bg-[#F8FAFC] text-[#17243A] focus:outline-none"
            >
              <option value="">All Departments</option>
              {options.departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            <select
              value={district}
              onChange={(e) => { setDistrict(e.target.value); setPage(1); }}
              className="text-xs border border-[#E5E7F0] rounded-md px-2 py-1.5 bg-[#F8FAFC] text-[#17243A] focus:outline-none"
            >
              <option value="">All Districts</option>
              {options.districts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            <select
              value={category}
              onChange={(e) => { setCategory(e.target.value); setPage(1); }}
              className="text-xs border border-[#E5E7F0] rounded-md px-2 py-1.5 bg-[#F8FAFC] text-[#17243A] focus:outline-none"
            >
              <option value="">All Categories</option>
              {options.categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              className="text-xs border border-[#E5E7F0] rounded-md px-2 py-1.5 bg-[#F8FAFC] text-[#17243A] focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="escalated">Escalated</option>
            </select>

            <select
              value={priority}
              onChange={(e) => { setPriority(e.target.value); setPage(1); }}
              className="text-xs border border-[#E5E7F0] rounded-md px-2 py-1.5 bg-[#F8FAFC] text-[#17243A] focus:outline-none"
            >
              <option value="">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={isRecurring}
              onChange={(e) => { setIsRecurring(e.target.value); setPage(1); }}
              className="text-xs border border-[#E5E7F0] rounded-md px-2 py-1.5 bg-[#F8FAFC] text-[#17243A] focus:outline-none font-semibold text-[#F06449]"
            >
              <option value="">All (Recurring & Non)</option>
              <option value="true">Recurring Only</option>
              <option value="false">Non-Recurring</option>
            </select>
          </div>
        </form>
      </Card>

      {/* Grievances Table */}
      <Card className="p-0! overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="Querying grievance database..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#17243A]">
              <thead className="bg-[#F8FAFC] border-b border-[#E5E7F0] text-[11px] font-bold uppercase text-[#64748B]">
                <tr>
                  <th className="py-3 px-4">Grievance ID</th>
                  <th className="py-3 px-4">Title & Details</th>
                  <th className="py-3 px-4">Department / Category</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Recurrence</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7F0]">
                {grievances.map((g) => (
                  <tr key={g.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-4 font-bold text-[#3730A3] whitespace-nowrap">
                      {g.grievance_id}
                      <div className="text-[10px] text-[#7B8798] font-normal">
                        {new Date(g.submission_date).toLocaleDateString()}
                      </div>
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-bold text-[#17243A] truncate">{g.title}</div>
                      <div className="text-[11px] text-[#7B8798] line-clamp-1">{g.description}</div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold">{g.category}</div>
                      <div className="text-[10px] text-[#7B8798]">{g.department}</div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#64748B]" /> {g.district}
                      </div>
                      <div className="text-[10px] text-[#7B8798]">{g.locality || 'General Ward'}</div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {g.is_recurring ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF2F2] text-[#F06449] border border-[#FECACA]">
                          <Repeat className="w-3 h-3" /> {g.recurrence_count}x Cluster
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#94A3B8]">Single filing</span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <Badge
                        variant={
                          g.priority === 'critical' ? 'danger' : g.priority === 'high' ? 'warning' : 'neutral'
                        }
                        size="sm"
                      >
                        {g.priority}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <Badge
                        variant={
                          g.status === 'resolved'
                            ? 'success'
                            : g.status === 'in_progress'
                            ? 'primary'
                            : 'neutral'
                        }
                        size="sm"
                        dot
                      >
                        {g.status}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => openDetail(g.id)}
                        className="px-2.5 py-1 text-xs font-bold text-[#3730A3] hover:bg-[#EEF2FF] rounded-md transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Toolbar */}
        <div className="p-4 border-t border-[#E5E7F0] flex flex-wrap items-center justify-between gap-3 text-xs text-[#7B8798]">
          <div>
            Showing Page <span className="font-bold text-[#17243A]">{page}</span> of{' '}
            <span className="font-bold text-[#17243A]">{totalPages}</span> ({total} total records)
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 border border-[#E5E7F0] rounded-md hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-bold text-[#17243A]">{page}</span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1.5 border border-[#E5E7F0] rounded-md hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </Card>

      {/* Detail Inspection Modal */}
      <Modal
        isOpen={selectedGrievanceId !== null}
        onClose={() => { setSelectedGrievanceId(null); setDetailData(null); }}
        title={`Grievance ${detailData?.grievance?.grievance_id || 'Inspection'}`}
        subtitle="Full evidence trace, similar complaints & AI pattern linkages"
        maxWidth="xl"
      >
        {isDetailLoading || !detailData ? (
          <LoadingSpinner message="Loading full complaint dossier..." />
        ) : (
          <div className="space-y-5 text-xs">
            {/* Top metadata cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-[#E5E7F0]">
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">Department</span>
                <div className="font-bold text-[#17243A]">{detailData.grievance.department}</div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">District & Ward</span>
                <div className="font-bold text-[#17243A]">{detailData.grievance.district} ({detailData.grievance.locality})</div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">Filing Date</span>
                <div className="font-bold text-[#17243A]">
                  {new Date(detailData.grievance.submission_date).toLocaleDateString()}
                </div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">Recurrence</span>
                <div className="font-bold text-[#F06449]">
                  {detailData.grievance.is_recurring ? `${detailData.grievance.recurrence_count}x In Cluster` : 'Single'}
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h4 className="font-bold text-[#17243A] mb-1">{detailData.grievance.title}</h4>
              <p className="p-3 bg-white border border-[#E5E7F0] rounded-xl text-[#334155] leading-relaxed">
                {detailData.grievance.description}
              </p>
            </div>

            {/* AI Pattern & Root Cause Box */}
            {detailData.cluster_info && (
              <div className="bg-[#EEF2FF] border border-[#C7D2FE] rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-[#3730A3] flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-[#4568F5]" /> AI Cluster Linkage: {detailData.cluster_info.cluster_name}
                  </span>
                  <span className="text-[10px] font-bold text-[#13B8A6] bg-white px-2 py-0.5 rounded-full border border-[#99F6E4]">
                    {Math.round(detailData.cluster_info.confidence_score * 100)}% Confidence
                  </span>
                </div>
                <div className="space-y-1.5 text-[11px]">
                  <p>
                    <strong className="text-[#475569]">Observed Pattern:</strong> {detailData.cluster_info.observed_pattern}
                  </p>
                  <p className="text-[#3730A3] bg-white/80 p-2 rounded-lg border border-[#C7D2FE]">
                    <strong>Hypothesized Root Cause:</strong> {detailData.cluster_info.possible_root_cause}
                  </p>
                </div>
              </div>
            )}

            {/* Similar Complaints in Ward */}
            {detailData.similar_grievances && detailData.similar_grievances.length > 0 && (
              <div>
                <h5 className="font-bold text-[#17243A] mb-2 flex items-center gap-1.5">
                  <Repeat className="w-3.5 h-3.5 text-[#F06449]" /> Similar Recurring Complaints in this Sector
                </h5>
                <div className="space-y-2">
                  {detailData.similar_grievances.map((sim: any) => (
                    <div
                      key={sim.id}
                      className="p-2.5 bg-[#F8FAFC] border border-[#E5E7F0] rounded-lg flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-[#3730A3] mr-2">{sim.grievance_id}</span>
                        <span className="text-[#17243A]">{sim.title}</span>
                      </div>
                      <Badge variant="neutral" size="sm">{sim.status}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Related Preventive Intervention */}
            {detailData.related_intervention && (
              <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-xl p-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F766E] flex items-center gap-1">
                    <Workflow className="w-4 h-4" /> Active Preventive Intervention: {detailData.related_intervention.title}
                  </span>
                  <Link
                    to="/interventions"
                    className="font-bold text-xs text-[#0F766E] hover:underline"
                  >
                    View Operation →
                  </Link>
                </div>
              </div>
            )}

            {/* Status Change Control */}
            <div className="pt-3 border-t border-[#E5E7F0] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">Update Resolution Lifecycle:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateStatus(detailData.grievance.id, 'in_progress')}
                  className="px-3 py-1 bg-[#EEF2FF] text-[#3730A3] hover:bg-[#E0E7FF] font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Mark In Progress
                </button>
                <button
                  onClick={() => updateStatus(detailData.grievance.id, 'resolved')}
                  className="px-3 py-1 bg-[#F0FDF4] text-[#166534] hover:bg-[#DCFCE7] font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Mark Resolved
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
