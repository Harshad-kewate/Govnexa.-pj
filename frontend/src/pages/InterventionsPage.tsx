import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { Intervention, InterventionUpdate } from '../types';
import { Card } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { SectionHeader } from '../components/common/SectionHeader';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Workflow, Plus, User, Calendar, MapPin } from 'lucide-react';

export const InterventionsPage: React.FC = () => {
  const { showToast } = useToast();
  const { role } = useAuth();
  const canModify = role === 'admin' || role === 'officer';

  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [selectedItvId, setSelectedItvId] = useState<number | null>(null);
  const [selectedItv, setSelectedItv] = useState<any | null>(null);
  const [noteInput, setNoteInput] = useState<string>('');
  const [statusInput, setStatusInput] = useState<string>('in_progress');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newDesc, setNewDesc] = useState<string>('');
  const [newDept, setNewDept] = useState<string>('Public Health Engineering');
  const [newDist, setNewDist] = useState<string>('Bhopal');
  const [newOfficer, setNewOfficer] = useState<string>('');

  const fetchInterventions = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      const res = await apiClient.get(`/interventions?${params.toString()}`);
      setInterventions(res.data);
    } catch {
      showToast('Failed to load interventions.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInterventions();
  }, [statusFilter]);

  const handleStatusChange = async (id: number, newStatus: string) => {
    setUpdatingId(id);
    try {
      await apiClient.patch(`/interventions/${id}/status`, { status: newStatus });
      showToast(`Status updated to ${newStatus.replace('_', ' ')}.`, 'success');
      fetchInterventions();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Requires Admin or Officer role.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const openDetail = async (id: number) => {
    setSelectedItvId(id);
    try {
      const res = await apiClient.get(`/interventions/${id}`);
      setSelectedItv(res.data);
      setStatusInput(res.data.status);
    } catch {
      showToast('Could not load details.', 'error');
    }
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItvId || !noteInput.trim()) return;
    setIsSaving(true);
    try {
      await apiClient.post(`/interventions/${selectedItvId}/updates`, {
        status_change: statusInput,
        progress_percentage: statusInput === 'completed' ? 100 : 60,
        notes: noteInput,
      });
      showToast('Intervention update saved.', 'success');
      setNoteInput('');
      openDetail(selectedItvId);
      fetchInterventions();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Save failed.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIsSaving(true);
    try {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + 30);
      await apiClient.post('/interventions', {
        title: newTitle,
        description: newDesc || newTitle,
        department: newDept,
        district: newDist,
        target_category: 'Water Supply',
        target_end_date: targetDate.toISOString(),
        assigned_officer: newOfficer || 'Field Officer',
        status: 'pending',
      });
      showToast('Intervention created!', 'success');
      setIsCreateOpen(false);
      setNewTitle('');
      setNewDesc('');
      fetchInterventions();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Requires Admin or Officer role.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading && interventions.length === 0) {
    return <LoadingSpinner message="Loading interventions..." />;
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Interventions"
        subtitle="Track actions taken on the ground and update their progress"
        icon={Workflow}
        badgeText={`${interventions.length} Operations`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter interventions by status"
              className="text-xs border-2 border-[#222222] rounded-lg px-3 py-2 bg-[#FFFCF3] text-[#171717] font-bold"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>

            {canModify && (
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New Intervention
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {interventions.map((itv) => (
          <Card key={itv.id} className="p-4! flex flex-col justify-between space-y-3 hover:-translate-y-0.5">
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#171717] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#E9542F]" /> {itv.district}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-[#222222] capitalize ${
                    itv.status === 'completed'
                      ? 'bg-[#FFD92F] text-[#171717]'
                      : itv.status === 'pending'
                      ? 'bg-[#E9542F] text-white'
                      : 'bg-[#FFF3D6] text-[#171717]'
                  }`}
                >
                  {itv.status.replace('_', ' ')}
                </span>
              </div>

              <h3 className="font-black text-sm text-[#171717]">{itv.title}</h3>
              <p className="text-xs text-[#525252]">
                Department: <strong className="text-[#171717]">{itv.department}</strong>
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#525252]">
                <span className="flex items-center gap-1">
                  <User className="w-3.5 h-3.5" /> {itv.assigned_officer || 'Officer Assigned'}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Started:{' '}
                  {new Date(itv.start_date).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t-2 border-[#222222] flex flex-wrap items-center justify-between gap-2 text-xs">
              {canModify ? (
                <select
                  value={itv.status}
                  disabled={updatingId === itv.id}
                  onChange={(e) => handleStatusChange(itv.id, e.target.value)}
                  aria-label={`Update status for ${itv.title}`}
                  className="border-2 border-[#222222] rounded-lg px-2.5 py-1.5 bg-[#FFF3D6] font-bold text-[#171717] cursor-pointer"
                >
                  <option value="pending">Status: Pending</option>
                  <option value="approved">Status: Approved</option>
                  <option value="in_progress">Status: In Progress</option>
                  <option value="completed">Status: Completed</option>
                </select>
              ) : (
                <span className="text-[#525252] font-semibold">Read-only view</span>
              )}

              <button
                type="button"
                onClick={() => openDetail(itv.id)}
                className="bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-[#171717] font-bold px-3.5 py-1.5 rounded-lg cursor-pointer"
              >
                Updates & History
              </button>
            </div>
          </Card>
        ))}
      </div>

      {/* Updates Modal */}
      <Modal
        isOpen={selectedItvId !== null}
        onClose={() => {
          setSelectedItvId(null);
          setSelectedItv(null);
        }}
        title={selectedItv?.title || 'Intervention Details'}
        subtitle={selectedItv ? `${selectedItv.department} • ${selectedItv.district}` : ''}
        maxWidth="lg"
      >
        {selectedItv && (
          <div className="space-y-4 text-xs">
            <p className="p-3 bg-[#FFF3D6] rounded-xl border-2 border-[#222222] text-[#171717]">
              {selectedItv.description}
            </p>

            <div>
              <span className="font-bold text-[#171717] block mb-1.5">Progress Updates</span>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {selectedItv.updates?.map((u: InterventionUpdate) => (
                  <div key={u.id} className="p-2.5 rounded-lg bg-[#FFFCF3] border-2 border-[#222222]">
                    <div className="flex justify-between font-bold text-[#171717]">
                      <span>{u.updated_by}</span>
                      <span className="text-[10px] text-[#525252] font-normal">
                        {new Date(u.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-[#525252] mt-0.5">{u.notes}</p>
                  </div>
                ))}
              </div>
            </div>

            {canModify && (
              <form onSubmit={handleSaveUpdate} className="p-3 bg-[#F5EBDD] rounded-xl border-2 border-[#222222] space-y-2">
                <span className="font-black text-[#171717] block">Add Progress Update</span>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={statusInput}
                    onChange={(e) => setStatusInput(e.target.value)}
                    className="p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] font-bold text-[#171717]"
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Write update note..."
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    className="flex-1 min-w-[160px] p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
                  />
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] text-[#171717] font-bold px-4 py-2 rounded-lg cursor-pointer"
                  >
                    {isSaving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>

      {/* New Intervention Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="New Intervention"
        maxWidth="md"
      >
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-[#171717] mb-1">Intervention Name</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Pipeline Repair Drive"
              className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
            />
          </div>
          <div>
            <label className="block font-bold text-[#171717] mb-1">Description</label>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Brief plan..."
              className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold text-[#171717] mb-1">Department</label>
              <input
                type="text"
                required
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#171717] mb-1">District</label>
              <input
                type="text"
                required
                value={newDist}
                onChange={(e) => setNewDist(e.target.value)}
                className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-[#171717] mb-1">Assigned Officer</label>
            <input
              type="text"
              value={newOfficer}
              onChange={(e) => setNewOfficer(e.target.value)}
              placeholder="Officer name"
              className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-3 py-2 text-[#525252] font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] text-[#171717] font-bold rounded-lg cursor-pointer"
            >
              {isSaving ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
