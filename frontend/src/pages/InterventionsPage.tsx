import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { Intervention, InterventionUpdate } from '../types';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  Workflow,
  Plus,
  CheckCircle,
  Clock,
  MapPin,
  Calendar,
  User,
  ArrowRight,
  TrendingDown,
  FileText,
  Activity,
  Send
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const InterventionsPage: React.FC = () => {
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Selected Intervention for Detail & Milestone Updates
  const [selectedItvId, setSelectedItvId] = useState<number | null>(null);
  const [selectedItv, setSelectedItv] = useState<any | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(false);

  // New Progress Update Form state
  const [newProgress, setNewProgress] = useState<number>(50);
  const [newStatusChange, setNewStatusChange] = useState<string>('in_progress');
  const [newNotes, setNewNotes] = useState<string>('');
  const [isSubmittingUpdate, setIsSubmittingUpdate] = useState<boolean>(false);

  // New Intervention Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newDesc, setNewDesc] = useState<string>('');
  const [newDept, setNewDept] = useState<string>('Public Health Engineering');
  const [newDist, setNewDist] = useState<string>('Bhopal');
  const [newCategory, setNewCategory] = useState<string>('Water Supply');
  const [newDays, setNewDays] = useState<number>(30);
  const [newOfficer, setNewOfficer] = useState<string>('');

  const fetchInterventions = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);

      const res = await apiClient.get(`/interventions?${params.toString()}`);
      setInterventions(res.data);
    } catch (err) {
      console.error('Failed to load interventions:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInterventions();
  }, [statusFilter]);

  // Open detail
  const openDetail = async (id: number) => {
    setSelectedItvId(id);
    setIsDetailLoading(true);
    try {
      const res = await apiClient.get(`/interventions/${id}`);
      setSelectedItv(res.data);
      setNewStatusChange(res.data.status);
    } catch (err) {
      console.error('Failed to load intervention details:', err);
    } finally {
      setIsDetailLoading(false);
    }
  };

  // Submit milestone update
  const handlePostUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItvId || !newNotes.trim()) return;
    setIsSubmittingUpdate(true);
    try {
      await apiClient.post(`/interventions/${selectedItvId}/updates`, {
        status_change: newStatusChange,
        progress_percentage: newProgress,
        notes: newNotes,
      });
      setNewNotes('');
      openDetail(selectedItvId);
      fetchInterventions();
    } catch (err) {
      console.error('Failed to post update:', err);
    } finally {
      setIsSubmittingUpdate(false);
    }
  };

  // Submit custom intervention creation
  const handleCreateIntervention = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + newDays);

      await apiClient.post('/interventions', {
        title: newTitle,
        description: newDesc,
        department: newDept,
        district: newDist,
        target_category: newCategory,
        target_end_date: targetDate.toISOString(),
        assigned_officer: newOfficer || 'Field Operations Officer',
      });

      setIsCreateModalOpen(false);
      setNewTitle('');
      setNewDesc('');
      fetchInterventions();
    } catch (err) {
      console.error('Failed to create intervention:', err);
    }
  };

  if (isLoading && interventions.length === 0) {
    return <LoadingSpinner message="Querying intervention lifecycle registry..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E5E7F0]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#17243A] tracking-tight">
              Intervention Management & Execution Tracking
            </h1>
            <span className="bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <Workflow className="w-3 h-3 text-[#4568F5]" /> Field Operations
            </span>
          </div>
          <p className="text-xs text-[#7B8798] mt-0.5">
            Operational governance tracking of active field remediations and preventive infrastructure upgrades
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-[#E5E7F0] rounded-md px-2.5 py-1.5 bg-white text-[#17243A] focus:outline-none"
          >
            <option value="">All Operation Statuses</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
          </select>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-[#3730A3] hover:bg-[#2E2888] text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Launch Custom Operation
          </button>
        </div>
      </div>

      {/* Interventions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {interventions.map((itv) => (
          <div
            key={itv.id}
            className="bg-white rounded-xl border border-[#E5E7F0] p-5 shadow-xs hover:border-[#3730A3] hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs text-[#3730A3]">{itv.intervention_id}</span>
                <Badge
                  variant={
                    itv.status === 'completed'
                      ? 'success'
                      : itv.status === 'in_progress'
                      ? 'primary'
                      : 'neutral'
                  }
                  size="sm"
                  dot
                >
                  {itv.status.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>

              <h3 className="font-bold text-base text-[#17243A] leading-snug mb-2">{itv.title}</h3>

              <div className="flex items-center gap-3 text-[11px] text-[#7B8798] mb-3">
                <span className="font-semibold text-[#17243A] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#64748B]" /> {itv.district}
                </span>
                <span>•</span>
                <span>{itv.department}</span>
              </div>

              <p className="text-xs text-[#475569] bg-[#F8FAFC] p-3 rounded-xl border border-[#E5E7F0] mb-3 leading-relaxed">
                {itv.description}
              </p>

              {/* Observed Pre vs Post metrics preview */}
              <div className="grid grid-cols-3 gap-2 bg-[#F0FDFA] p-2.5 rounded-lg border border-[#99F6E4] text-center text-xs mb-3">
                <div>
                  <span className="text-[10px] text-[#0F766E] uppercase font-bold block">Pre-ITV (30d)</span>
                  <span className="font-bold text-[#17243A]">{itv.baseline_count} filings</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#0F766E] uppercase font-bold block">Post-ITV (30d)</span>
                  <span className="font-bold text-[#17243A]">{itv.post_intervention_count} filings</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#0F766E] uppercase font-bold block">Observed Shift</span>
                  <span
                    className={`font-black ${
                      itv.observed_reduction_pct >= 0 ? 'text-[#13B8A6]' : 'text-[#F06449]'
                    }`}
                  >
                    {itv.observed_reduction_pct >= 0
                      ? `-${itv.observed_reduction_pct}%`
                      : `+${Math.abs(itv.observed_reduction_pct)}%`}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#7B8798]">
                <span className="flex items-center gap-1">
                  <User className="w-3 h-3 text-[#64748B]" /> {itv.assigned_officer || 'Officer Assigned'}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-[#64748B]" />{' '}
                  Target: {new Date(itv.target_end_date).toLocaleDateString()}
                </span>
              </div>
            </div>

            {/* Bottom action button */}
            <div className="mt-4 pt-3 border-t border-[#E5E7F0] flex items-center justify-between">
              <Link
                to="/impact"
                className="text-xs font-bold text-[#13B8A6] hover:underline flex items-center gap-1"
              >
                <TrendingDown className="w-3.5 h-3.5" /> Full Impact Verification
              </Link>

              <button
                onClick={() => openDetail(itv.id)}
                className="bg-[#3730A3] hover:bg-[#2E2888] text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
              >
                Milestones & Updates <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Intervention Detail & Milestone Log Modal */}
      <Modal
        isOpen={selectedItvId !== null}
        onClose={() => { setSelectedItvId(null); setSelectedItv(null); }}
        title={selectedItv?.title || 'Intervention Dossier'}
        subtitle={`ID: ${selectedItv?.intervention_id} • Target District: ${selectedItv?.district}`}
        maxWidth="xl"
      >
        {isDetailLoading || !selectedItv ? (
          <LoadingSpinner message="Loading milestone updates and impact data..." />
        ) : (
          <div className="space-y-5 text-xs">
            {/* Overview cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-[#E5E7F0]">
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">Department</span>
                <div className="font-bold text-[#17243A]">{selectedItv.department}</div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">Assigned Officer</span>
                <div className="font-bold text-[#17243A]">{selectedItv.assigned_officer}</div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">Baseline Filings</span>
                <div className="font-bold text-[#17243A]">{selectedItv.baseline_count} complaints</div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">Observed Reduction</span>
                <div className="font-black text-[#13B8A6]">{selectedItv.observed_reduction_pct}%</div>
              </div>
            </div>

            {/* Scope */}
            <div>
              <h4 className="font-bold text-[#17243A] mb-1">Operational Description</h4>
              <p className="p-3 bg-white border border-[#E5E7F0] rounded-xl text-[#334155] leading-relaxed">
                {selectedItv.description}
              </p>
            </div>

            {/* Milestone Log Timeline */}
            <div>
              <h4 className="font-bold text-[#17243A] mb-2 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-[#3730A3]" /> Historical Milestone Log ({selectedItv.updates?.length || 0})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {selectedItv.updates?.map((u: InterventionUpdate) => (
                  <div
                    key={u.id}
                    className="p-3 bg-[#F8FAFC] border border-[#E5E7F0] rounded-xl text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#17243A]">{u.updated_by}</span>
                      <span className="text-[10px] text-[#7B8798]">
                        {new Date(u.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-[#334155] leading-relaxed">{u.notes}</p>
                    <div className="flex items-center gap-2 pt-1 text-[10px] text-[#64748B]">
                      <span>Progress: <strong>{u.progress_percentage}%</strong></span>
                      {u.status_change && (
                        <span>• Status: <strong>{u.status_change}</strong></span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Add New Milestone Update Form */}
            <form onSubmit={handlePostUpdate} className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E5E7F0] space-y-3">
              <span className="font-bold text-[#17243A] flex items-center gap-1">
                <Send className="w-3.5 h-3.5 text-[#3730A3]" /> Log Progress Milestone
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#17243A] mb-1">
                    Progress Percentage: {newProgress}%
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={newProgress}
                    onChange={(e) => setNewProgress(parseInt(e.target.value))}
                    className="w-full accent-[#3730A3] cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#17243A] mb-1">Status Transition</label>
                  <select
                    value={newStatusChange}
                    onChange={(e) => setNewStatusChange(e.target.value)}
                    className="w-full p-1.5 border border-[#E5E7F0] rounded-lg text-xs bg-white focus:outline-none"
                  >
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed (Mark Finished)</option>
                    <option value="under_review">Under Review</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#17243A] mb-1">
                  Field Observations & Progress Notes
                </label>
                <textarea
                  rows={2}
                  required
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Record work completion details, equipment serials, or inspection feedback..."
                  className="w-full p-2 border border-[#E5E7F0] rounded-lg text-xs bg-white focus:outline-none"
                />
              </div>

              <div className="text-right">
                <button
                  type="submit"
                  disabled={isSubmittingUpdate}
                  className="px-4 py-2 bg-[#3730A3] hover:bg-[#2E2888] text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                >
                  {isSubmittingUpdate ? 'Logging...' : 'Save Milestone Update'}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* Create Custom Operation Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Launch Custom Preventive Operation"
        subtitle="Initialize targeted field intervention for specific department & district"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateIntervention} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-[#17243A] mb-1">Operation Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Submersible Impeller Overhaul Drive"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full p-2 border border-[#E5E7F0] rounded-lg bg-[#F8FAFC]"
            />
          </div>

          <div>
            <label className="block font-bold text-[#17243A] mb-1">Scope & Engineering Action</label>
            <textarea
              rows={3}
              required
              placeholder="Describe exact actions to prevent recurrence..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full p-2 border border-[#E5E7F0] rounded-lg bg-[#F8FAFC]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#17243A] mb-1">Department</label>
              <select
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                className="w-full p-2 border border-[#E5E7F0] rounded-lg bg-[#F8FAFC]"
              >
                <option value="Public Health Engineering">Public Health Engineering</option>
                <option value="Electricity (MPPKVVCL / MPMKVVCL)">Electricity</option>
                <option value="Public Works Department">Public Works</option>
                <option value="Food and Civil Supplies">Food and Civil Supplies</option>
                <option value="Health and Family Welfare">Healthcare</option>
                <option value="Municipal Administration">Municipal Administration</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-[#17243A] mb-1">Target District</label>
              <input
                type="text"
                required
                value={newDist}
                onChange={(e) => setNewDist(e.target.value)}
                className="w-full p-2 border border-[#E5E7F0] rounded-lg bg-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#17243A] mb-1">Category</label>
              <input
                type="text"
                required
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full p-2 border border-[#E5E7F0] rounded-lg bg-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#17243A] mb-1">Assigned Field Officer</label>
              <input
                type="text"
                placeholder="e.g. Er. Sunita Sharma"
                value={newOfficer}
                onChange={(e) => setNewOfficer(e.target.value)}
                className="w-full p-2 border border-[#E5E7F0] rounded-lg bg-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E7F0] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-3 py-2 text-xs font-bold text-[#64748B] hover:bg-[#F8FAFC] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold bg-[#3730A3] hover:bg-[#2E2888] text-white rounded-lg shadow-xs"
            >
              Deploy Operation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
