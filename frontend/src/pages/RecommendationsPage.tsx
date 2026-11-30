import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { PreventiveRecommendation } from '../types';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  Lightbulb,
  CheckCircle,
  XCircle,
  ArrowRight,
  Workflow,
  Sparkles,
  Shield,
  Layers,
  MapPin,
  Clock,
  Send
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export const RecommendationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const districtParam = searchParams.get('district') || '';

  const [recommendations, setRecommendations] = useState<PreventiveRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Selected Recommendation for Feedback or Launching Intervention
  const [selectedRec, setSelectedRec] = useState<PreventiveRecommendation | null>(null);
  const [officerFeedback, setOfficerFeedback] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  // Intervention Launch Modal
  const [isLaunchModalOpen, setIsLaunchModalOpen] = useState<boolean>(false);
  const [launchTitle, setLaunchTitle] = useState<string>('');
  const [launchDesc, setLaunchDesc] = useState<string>('');
  const [launchDays, setLaunchDays] = useState<number>(30);
  const [launchOfficer, setLaunchOfficer] = useState<string>('');

  const fetchRecommendations = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (districtParam) params.append('district', districtParam);
      if (statusFilter) params.append('status', statusFilter);

      const res = await apiClient.get(`/recommendations?${params.toString()}`);
      setRecommendations(res.data);
    } catch (err) {
      console.error('Failed to load recommendations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [districtParam, statusFilter]);

  // Update Status (Accept / Reject)
  const handleUpdateStatus = async (id: number, newStatus: string) => {
    setIsUpdating(true);
    try {
      await apiClient.patch(`/recommendations/${id}`, {
        status: newStatus,
        officer_feedback: officerFeedback || undefined,
      });
      fetchRecommendations();
      if (selectedRec?.id === id) {
        setSelectedRec(null);
      }
    } catch (err) {
      console.error('Failed to update recommendation:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  // Open Launch Intervention Modal
  const openLaunchModal = (rec: PreventiveRecommendation) => {
    setSelectedRec(rec);
    setLaunchTitle(`Operation: ${rec.title.replace('Preventive Remediation: ', '')}`);
    setLaunchDesc(rec.recommended_action);
    setLaunchOfficer('');
    setLaunchDays(30);
    setIsLaunchModalOpen(true);
  };

  // Submit Intervention Launch
  const handleLaunchIntervention = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRec) return;
    setIsUpdating(true);
    try {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + launchDays);

      await apiClient.post('/interventions', {
        recommendation_id: selectedRec.id,
        title: launchTitle,
        description: launchDesc,
        department: selectedRec.responsible_department,
        district: selectedRec.target_district || 'Bhopal',
        target_category: selectedRec.responsible_department.includes('Water')
          ? 'Water Supply'
          : selectedRec.responsible_department.includes('Electricity')
          ? 'Electricity'
          : selectedRec.responsible_department.includes('Works')
          ? 'Roads'
          : 'Sanitation',
        target_end_date: targetDate.toISOString(),
        assigned_officer: launchOfficer || 'Executive Field Officer',
        notes: `Launched from accepted recommendation ${selectedRec.recommendation_id}`,
      });

      setIsLaunchModalOpen(false);
      setSelectedRec(null);
      navigate('/interventions');
    } catch (err) {
      console.error('Failed to launch intervention:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading && recommendations.length === 0) {
    return <LoadingSpinner message="Synthesizing preventive recommendation protocols..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E5E7F0]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#17243A] tracking-tight">
              AI Preventive Recommendation Engine
            </h1>
            <span className="bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <Lightbulb className="w-3 h-3 text-[#4568F5]" /> Actionable Governance
            </span>
          </div>
          <p className="text-xs text-[#7B8798] mt-0.5">
            Converting detected grievance failure clusters into verifiable engineering & administrative interventions
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-[#E5E7F0] rounded-md px-2.5 py-1.5 bg-white text-[#17243A] focus:outline-none"
          >
            <option value="">All Review Statuses</option>
            <option value="pending_review">Pending Review</option>
            <option value="accepted">Accepted</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Recommendations Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {recommendations.map((rec) => (
          <div
            key={rec.id}
            className="bg-white rounded-xl border border-[#E5E7F0] p-5 shadow-xs hover:border-[#3730A3] hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              {/* Top metadata */}
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs text-[#3730A3]">{rec.recommendation_id}</span>
                <Badge
                  variant={
                    rec.status === 'accepted' || rec.status === 'completed'
                      ? 'success'
                      : rec.status === 'in_progress'
                      ? 'primary'
                      : rec.status === 'rejected'
                      ? 'danger'
                      : 'warning'
                  }
                  size="sm"
                  dot
                >
                  {rec.status.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>

              <h3 className="font-bold text-base text-[#17243A] leading-snug mb-2">{rec.title}</h3>

              <div className="flex items-center gap-3 text-[11px] text-[#7B8798] mb-3">
                <span className="font-semibold text-[#17243A] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#64748B]" /> {rec.target_district || 'Madhya Pradesh'}
                </span>
                <span>•</span>
                <span>{rec.responsible_department}</span>
              </div>

              {/* Root cause and action cards */}
              <div className="space-y-2 text-xs">
                <div className="bg-[#F8FAFC] p-3 rounded-xl border border-[#E5E7F0]">
                  <span className="text-[10px] font-bold text-[#64748B] uppercase block mb-0.5">
                    Identified Root Cause:
                  </span>
                  <p className="text-[11px] text-[#334155] leading-relaxed">{rec.possible_root_cause}</p>
                </div>

                <div className="bg-[#F0FDFA] p-3 rounded-xl border border-[#99F6E4]">
                  <span className="text-[10px] font-bold text-[#0F766E] uppercase block mb-0.5">
                    Recommended Preventive Action:
                  </span>
                  <p className="text-[11px] text-[#115E59] font-medium leading-relaxed">
                    {rec.recommended_action}
                  </p>
                </div>

                <div className="flex items-center justify-between bg-[#F8FAFC] px-3 py-2 rounded-lg text-[11px]">
                  <span className="text-[#64748B]">Expected Recurrence Reduction:</span>
                  <span className="font-extrabold text-[#13B8A6]">~{rec.expected_reduction_pct}%</span>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-4 pt-3 border-t border-[#E5E7F0] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {rec.status === 'pending_review' && (
                  <>
                    <button
                      onClick={() => handleUpdateStatus(rec.id, 'accepted')}
                      className="px-2.5 py-1 text-xs font-bold bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0] hover:bg-[#DCFCE7] rounded-lg transition-colors cursor-pointer"
                    >
                      Accept Plan
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(rec.id, 'rejected')}
                      className="px-2.5 py-1 text-xs font-bold bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA] hover:bg-[#FEE2E2] rounded-lg transition-colors cursor-pointer"
                    >
                      Reject
                    </button>
                  </>
                )}
                {rec.status === 'accepted' && (
                  <span className="text-xs font-bold text-[#166534] flex items-center gap-1">
                    <CheckCircle className="w-4 h-4 text-[#13B8A6]" /> Accepted for Execution
                  </span>
                )}
              </div>

              {/* Direct Launch Intervention CTA */}
              <button
                onClick={() => openLaunchModal(rec)}
                className="bg-[#3730A3] hover:bg-[#2E2888] text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Workflow className="w-3.5 h-3.5" /> Launch Intervention <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Launch Intervention Modal */}
      <Modal
        isOpen={isLaunchModalOpen}
        onClose={() => setIsLaunchModalOpen(false)}
        title="Deploy Preventive Intervention"
        subtitle="Translate accepted recommendation into an active, trackable field operation"
        maxWidth="lg"
      >
        <form onSubmit={handleLaunchIntervention} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-[#17243A] mb-1">Intervention Title</label>
            <input
              type="text"
              required
              value={launchTitle}
              onChange={(e) => setLaunchTitle(e.target.value)}
              className="w-full p-2 border border-[#E5E7F0] rounded-lg text-xs bg-[#F8FAFC] focus:outline-none focus:ring-1 focus:ring-[#3730A3]"
            />
          </div>

          <div>
            <label className="block font-bold text-[#17243A] mb-1">Scope of Remediation</label>
            <textarea
              rows={3}
              required
              value={launchDesc}
              onChange={(e) => setLaunchDesc(e.target.value)}
              className="w-full p-2 border border-[#E5E7F0] rounded-lg text-xs bg-[#F8FAFC] focus:outline-none focus:ring-1 focus:ring-[#3730A3]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#17243A] mb-1">Execution Horizon (Days)</label>
              <input
                type="number"
                min="7"
                max="90"
                value={launchDays}
                onChange={(e) => setLaunchDays(parseInt(e.target.value) || 30)}
                className="w-full p-2 border border-[#E5E7F0] rounded-lg text-xs bg-[#F8FAFC] focus:outline-none focus:ring-1 focus:ring-[#3730A3]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#17243A] mb-1">Assigned Executive Officer</label>
              <input
                type="text"
                placeholder="e.g. Er. Rajesh Singhal, EE"
                value={launchOfficer}
                onChange={(e) => setLaunchOfficer(e.target.value)}
                className="w-full p-2 border border-[#E5E7F0] rounded-lg text-xs bg-[#F8FAFC] focus:outline-none focus:ring-1 focus:ring-[#3730A3]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E7F0] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsLaunchModalOpen(false)}
              className="px-3 py-2 text-xs font-bold text-[#64748B] hover:bg-[#F8FAFC] rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUpdating}
              className="px-4 py-2 text-xs font-bold bg-[#3730A3] hover:bg-[#2E2888] text-white rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Workflow className="w-4 h-4" /> Deploy to Field Registry
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
