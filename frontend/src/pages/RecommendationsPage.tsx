import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { PreventiveRecommendation } from '../types';
import { Card } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { SectionHeader } from '../components/common/SectionHeader';
import { useToast } from '../context/ToastContext';
import { Lightbulb, Eye, Workflow, MapPin } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export const RecommendationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const districtParam = searchParams.get('district') || '';

  const [recommendations, setRecommendations] = useState<PreventiveRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('');

  const [detailRec, setDetailRec] = useState<PreventiveRecommendation | null>(null);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [officerName, setOfficerName] = useState<string>('');

  const fetchRecommendations = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (districtParam) params.append('district', districtParam);
      if (statusFilter) params.append('status', statusFilter);

      const res = await apiClient.get(`/recommendations?${params.toString()}`);
      setRecommendations(res.data);
    } catch {
      showToast('Could not load recommendations.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [districtParam, statusFilter]);

  const handleStatusUpdate = async (id: number, status: string) => {
    setIsUpdating(true);
    try {
      await apiClient.patch(`/recommendations/${id}`, { status });
      showToast(`Recommendation marked as ${status}.`, 'success');
      fetchRecommendations();
      setDetailRec(null);
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Requires Admin or Officer role.', 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleLaunchIntervention = async (rec: PreventiveRecommendation) => {
    setIsUpdating(true);
    try {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + 30);

      await apiClient.post('/interventions', {
        recommendation_id: rec.id,
        title: `Action: ${rec.title.replace('Preventive Remediation: ', '')}`,
        description: rec.recommended_action,
        department: rec.responsible_department,
        district: rec.target_district || 'Bhopal',
        target_category:
          rec.responsible_department.includes('Water') ||
          rec.responsible_department.includes('Health Engineering')
            ? 'Water Supply'
            : rec.responsible_department.includes('Electricity')
            ? 'Electricity'
            : rec.responsible_department.includes('Works')
            ? 'Roads'
            : rec.responsible_department.includes('Food')
            ? 'Ration Distribution'
            : 'Sanitation',
        target_end_date: targetDate.toISOString(),
        assigned_officer: officerName || 'Department Field Officer',
        status: 'approved',
      });

      showToast('Intervention created!', 'success');
      setDetailRec(null);
      navigate('/interventions');
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Requires Admin or Officer role.', 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading && recommendations.length === 0) {
    return <LoadingSpinner message="Loading recommendations..." />;
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Recommendations"
        subtitle="Practical actions departments can take to stop recurring complaints"
        icon={Lightbulb}
        badgeText={`${recommendations.length} Suggestions`}
        actions={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter recommendations by status"
            className="text-xs border-2 border-[#222222] rounded-lg px-3 py-2 bg-[#FFFCF3] text-[#171717] font-bold"
          >
            <option value="">All Statuses</option>
            <option value="pending_review">Pending Review</option>
            <option value="accepted">Accepted</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        }
      />

      {recommendations.length === 0 ? (
        <Card className="text-center py-12 text-xs text-[#525252]">
          No recommendations match the current filter.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec) => (
            <Card key={rec.id} className="p-4! flex flex-col justify-between hover:-translate-y-0.5">
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#171717] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#E9542F]" />{' '}
                    {rec.target_district || 'Madhya Pradesh'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E9542F]/20 text-[#171717] border border-[#222222] capitalize">
                    Priority: {rec.priority}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase text-[#525252]">
                    Identified Problem
                  </span>
                  <h3 className="font-black text-sm text-[#171717] mt-0.5">{rec.title}</h3>
                </div>

                <div className="p-3 rounded-lg bg-[#FFF3D6] border-2 border-[#222222]">
                  <span className="text-[10px] font-black uppercase text-[#525252] block">
                    Recommended Action
                  </span>
                  <p className="text-xs text-[#171717] font-semibold mt-0.5">
                    {rec.recommended_action}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525252]">
                  <span>
                    Department: <strong className="text-[#171717]">{rec.responsible_department}</strong>
                  </span>
                  <span>
                    Expected Result: <strong className="text-[#E9542F]">-{rec.expected_reduction_pct}% repeat complaints</strong>
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t-2 border-[#222222] flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#525252] capitalize">
                  Status: {rec.status.replace('_', ' ')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOfficerName('');
                    setDetailRec(rec);
                  }}
                  className="bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-[#171717] font-bold text-xs px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> View Details
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        isOpen={detailRec !== null}
        onClose={() => setDetailRec(null)}
        title={detailRec?.title || 'Recommendation Details'}
        subtitle={`${detailRec?.target_district || 'MP'} • ${detailRec?.responsible_department}`}
        maxWidth="lg"
      >
        {detailRec && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-[#FFF3D6] rounded-xl border-2 border-[#222222]">
              <span className="text-[10px] font-black uppercase text-[#525252] block">
                Why This Issue Occurs
              </span>
              <p className="text-[#171717] mt-0.5">{detailRec.possible_root_cause}</p>
            </div>

            <div className="p-3 bg-[#E9542F]/12 rounded-xl border-2 border-[#222222]">
              <span className="text-[10px] font-black uppercase text-[#525252] block">
                Recommended Action
              </span>
              <p className="text-[#171717] font-bold mt-0.5">{detailRec.recommended_action}</p>
            </div>

            <div className="text-[#171717]">
              <strong>Expected Result:</strong>{' '}
              {detailRec.expected_outcome || `Estimated ${detailRec.expected_reduction_pct}% reduction in repeat complaints.`}
            </div>

            <div className="pt-3 border-t-2 border-[#222222] space-y-2.5">
              <input
                type="text"
                placeholder="Assign officer name (optional)"
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-xs text-[#171717]"
              />
              <div className="flex flex-wrap justify-end gap-2">
                {detailRec.status === 'pending_review' && (
                  <>
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleStatusUpdate(detailRec.id, 'rejected')}
                      className="px-3 py-2 rounded-lg bg-[#E9542F] hover:bg-[#D44420] text-white border-2 border-[#222222] font-bold cursor-pointer"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleStatusUpdate(detailRec.id, 'accepted')}
                      className="px-3 py-2 rounded-lg bg-[#F5EBDD] hover:bg-[#FFF3D6] text-[#171717] border-2 border-[#222222] font-bold cursor-pointer"
                    >
                      Accept Plan
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={isUpdating || detailRec.status === 'rejected'}
                  onClick={() => handleLaunchIntervention(detailRec)}
                  className="px-4 py-2 rounded-lg bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-[#171717] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Workflow className="w-3.5 h-3.5" /> Start Intervention
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
