import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { Grievance, GrievanceDetailResponse } from '../types';
import { Card } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { SectionHeader } from '../components/common/SectionHeader';
import { useToast } from '../context/ToastContext';
import {
  Search,
  RotateCcw,
  FileQuestion,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
} from 'lucide-react';

export const GrievancesPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(15);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [search, setSearch] = useState<string>('');
  const [department, setDepartment] = useState<string>('');
  const [district, setDistrict] = useState<string>(searchParams.get('district') || '');
  const [status, setStatus] = useState<string>(searchParams.get('status') || '');

  const [options, setOptions] = useState<{ departments: string[]; districts: string[] }>({
    departments: [],
    districts: [],
  });

  // Detail modal
  const [selectedGrievanceId, setSelectedGrievanceId] = useState<number | null>(null);
  const [detailData, setDetailData] = useState<GrievanceDetailResponse | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(false);
  const [newStatus, setNewStatus] = useState<string>('');
  const [statusNotes, setStatusNotes] = useState<string>('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);

  useEffect(() => {
    apiClient
      .get('/grievances/meta/options')
      .then((res) => {
        setOptions({
          departments: res.data.departments || [],
          districts: res.data.districts || [],
        });
      })
      .catch((err) => console.error('Failed to load filter options:', err));
  }, []);

  const fetchGrievances = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        page_size: pageSize.toString(),
        sort_by: 'submission_date',
        sort_order: 'desc',
      });
      if (search) params.append('search', search);
      if (department) params.append('department', department);
      if (district) params.append('district', district);
      if (status) params.append('status', status);

      const res = await apiClient.get(`/grievances?${params.toString()}`);
      setGrievances(res.data.items);
      setTotal(res.data.total);
      setTotalPages(res.data.total_pages);
    } catch (err) {
      console.error('Failed to fetch grievances:', err);
      showToast('Could not load grievances.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGrievances();
  }, [page, pageSize, department, district, status]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchGrievances();
  };

  const handleResetFilters = () => {
    setSearch('');
    setDepartment('');
    setDistrict('');
    setStatus('');
    setPage(1);
  };

  const openDetail = async (id: number) => {
    setSelectedGrievanceId(id);
    setIsDetailLoading(true);
    try {
      const res = await apiClient.get<GrievanceDetailResponse>(`/grievances/${id}`);
      setDetailData(res.data);
      setNewStatus(res.data.grievance.status);
      setStatusNotes(res.data.grievance.officer_feedback || '');
    } catch (err) {
      console.error('Failed to load grievance details:', err);
      showToast('Could not load grievance details.', 'error');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrievanceId) return;
    setIsUpdatingStatus(true);
    try {
      await apiClient.patch(`/grievances/${selectedGrievanceId}`, {
        status: newStatus,
        officer_feedback: statusNotes || undefined,
        resolution_notes: newStatus === 'resolved' ? statusNotes || 'Resolved' : undefined,
      });
      showToast('Grievance status updated.', 'success');
      await openDetail(selectedGrievanceId);
      fetchGrievances();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Update failed.', 'error');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const renderStatusBadge = (s: string) => {
    const label = s === 'in_progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1);
    const cls =
      s === 'resolved'
        ? 'bg-[#FFD92F] text-[#171717] border-[#222222]'
        : s === 'in_progress'
        ? 'bg-[#F5EBDD] text-[#171717] border-[#222222]'
        : 'bg-[#E9542F] text-white border-[#222222]';

    return (
      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${cls}`}>
        {label}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Grievances"
        subtitle={`Browse and filter ${total.toLocaleString()} public complaints`}
        icon={FileText}
        badgeText={`${total.toLocaleString()} Total`}
      />

      {/* Simple Search & Filter Bar */}
      <Card className="p-4!">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#525252]" />
            <input
              type="text"
              placeholder="Search by ID, title, or area..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search grievances"
              className="w-full pl-9 pr-3 py-2 text-xs border-2 border-[#222222] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FFD92F] bg-[#FFFCF3] text-[#171717]"
            />
          </div>

          <select
            value={department}
            onChange={(e) => { setDepartment(e.target.value); setPage(1); }}
            aria-label="Filter by department"
            className="text-xs border-2 border-[#222222] rounded-lg px-2.5 py-2 bg-[#FFFCF3] text-[#171717] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FFD92F]"
          >
            <option value="">All Departments</option>
            {options.departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            value={district}
            onChange={(e) => { setDistrict(e.target.value); setPage(1); }}
            aria-label="Filter by district"
            className="text-xs border-2 border-[#222222] rounded-lg px-2.5 py-2 bg-[#FFFCF3] text-[#171717] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FFD92F]"
          >
            <option value="">All Districts</option>
            {options.districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              aria-label="Filter by status"
              className="flex-1 text-xs border-2 border-[#222222] rounded-lg px-2.5 py-2 bg-[#FFFCF3] text-[#171717] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FFD92F]"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>

            <button
              type="submit"
              className="bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-xs font-bold px-3.5 py-2 rounded-lg cursor-pointer"
            >
              Search
            </button>

            {(search || department || district || status) && (
              <button
                type="button"
                onClick={handleResetFilters}
                title="Reset filters"
                className="p-2 rounded-lg border-2 border-[#222222] bg-[#F5EBDD] hover:bg-[#E9542F] hover:text-white text-[#171717] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </form>
      </Card>

      {/* Clean Table */}
      <Card className="p-0! overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="Loading grievances..." />
        ) : grievances.length === 0 ? (
          <div className="text-center py-12 px-4">
            <FileQuestion className="w-10 h-10 text-[#525252] mx-auto mb-2" />
            <h3 className="font-bold text-sm text-[#171717]">No Grievances Found</h3>
            <p className="text-xs text-[#525252] mt-1">Try changing your search or filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#171717]">
              <thead className="bg-[#F5EBDD] border-b-2 border-[#222222] text-[11px] font-black uppercase text-[#171717]">
                <tr>
                  <th className="py-3 px-4">Grievance ID</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">District</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222222]/20">
                {grievances.map((g) => (
                  <tr key={g.id} className="hover:bg-[#FFF3D6] transition-colors">
                    <td className="py-3 px-4 font-bold text-[#171717] whitespace-nowrap">
                      {g.grievance_id}
                      {g.is_recurring && (
                        <span className="ml-1.5 text-[10px] font-bold bg-[#E9542F]/20 text-[#171717] border border-[#222222] px-1.5 py-0.5 rounded">
                          Repeat
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">{g.department}</td>
                    <td className="py-3 px-4 font-semibold">{g.district}</td>
                    <td className="py-3 px-4">{g.category}</td>
                    <td className="py-3 px-4 whitespace-nowrap">{renderStatusBadge(g.status)}</td>
                    <td className="py-3 px-4 text-[#525252] whitespace-nowrap">
                      {new Date(g.submission_date).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openDetail(g.id)}
                        className="px-3 py-1.5 text-xs font-bold bg-[#FFD92F] hover:bg-[#F5CC18] border border-[#222222] text-[#171717] rounded-lg inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-4 py-3 bg-[#F5EBDD] border-t-2 border-[#222222] flex items-center justify-between text-xs text-[#171717]">
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages || 1}</strong>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page === 1}
              aria-label="Previous page"
              className="p-1.5 rounded-lg border-2 border-[#222222] bg-[#FFFCF3] hover:bg-[#FFD92F] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page >= totalPages}
              aria-label="Next page"
              className="p-1.5 rounded-lg border-2 border-[#222222] bg-[#FFFCF3] hover:bg-[#FFD92F] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </Card>

      {/* Detail Modal */}
      <Modal
        isOpen={selectedGrievanceId !== null}
        onClose={() => {
          setSelectedGrievanceId(null);
          setDetailData(null);
        }}
        title={detailData?.grievance.title || 'Grievance Details'}
        subtitle={
          detailData?.grievance
            ? `${detailData.grievance.grievance_id} • ${detailData.grievance.district} (${
                detailData.grievance.locality || 'Area'
              })`
            : ''
        }
        maxWidth="lg"
      >
        {isDetailLoading || !detailData ? (
          <LoadingSpinner message="Loading details..." />
        ) : (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-[#FFF3D6] rounded-xl border-2 border-[#222222]">
              <span className="text-[10px] font-black text-[#525252] uppercase block mb-1">
                Complaint Description
              </span>
              <p className="text-[#171717] leading-relaxed">{detailData.grievance.description}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-2.5 bg-[#FFFCF3] rounded-lg border-2 border-[#222222]">
                <span className="text-[10px] text-[#525252] block">Department</span>
                <span className="font-bold text-[#171717]">{detailData.grievance.department}</span>
              </div>
              <div className="p-2.5 bg-[#FFFCF3] rounded-lg border-2 border-[#222222]">
                <span className="text-[10px] text-[#525252] block">Category</span>
                <span className="font-bold text-[#171717]">{detailData.grievance.category}</span>
              </div>
              <div className="p-2.5 bg-[#FFFCF3] rounded-lg border-2 border-[#222222]">
                <span className="text-[10px] text-[#525252] block">Status</span>
                <div className="mt-0.5">{renderStatusBadge(detailData.grievance.status)}</div>
              </div>
              <div className="p-2.5 bg-[#FFFCF3] rounded-lg border-2 border-[#222222]">
                <span className="text-[10px] text-[#525252] block">Submitted</span>
                <span className="font-bold text-[#171717]">
                  {new Date(detailData.grievance.submission_date).toLocaleDateString()}
                </span>
              </div>
            </div>

            {detailData.cluster_info && (
              <div className="p-3.5 bg-[#E9542F]/12 border-2 border-[#222222] rounded-xl space-y-1">
                <div className="flex items-center justify-between font-bold text-[#171717]">
                  <span>Possible Root Cause (AI Suggestion)</span>
                  <span className="text-[11px] bg-[#FFD92F] border border-[#222222] px-2 py-0.5 rounded-full">
                    {Math.round(detailData.cluster_info.confidence_score * 100)}% confidence
                  </span>
                </div>
                <p className="text-[#171717]">{detailData.cluster_info.possible_root_cause}</p>
              </div>
            )}

            {detailData.related_intervention && (
              <div className="p-3 bg-[#FFF3D6] border-2 border-[#222222] rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#171717] block">
                    Related Intervention: {detailData.related_intervention.title}
                  </span>
                  <span className="text-[11px] text-[#525252]">
                    Status: {detailData.related_intervention.status.replace('_', ' ')}
                  </span>
                </div>
                <Link to="/interventions" className="font-bold text-[#171717] bg-[#FFD92F] border border-[#222222] px-2.5 py-1 rounded-lg">
                  View →
                </Link>
              </div>
            )}

            <form onSubmit={handleStatusUpdate} className="p-3.5 bg-[#F5EBDD] rounded-xl border-2 border-[#222222] space-y-2.5">
              <span className="font-black text-[#171717] block">Update Status</span>
              <div className="flex flex-wrap gap-2">
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  aria-label="Select new status"
                  className="p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-xs font-bold text-[#171717]"
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>

                <input
                  type="text"
                  placeholder="Add action note..."
                  value={statusNotes}
                  onChange={(e) => setStatusNotes(e.target.value)}
                  className="flex-1 min-w-[160px] p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-xs text-[#171717]"
                />

                <button
                  type="submit"
                  disabled={isUpdatingStatus}
                  className="bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] text-[#171717] px-4 py-2 rounded-lg font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  {isUpdatingStatus ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
};
