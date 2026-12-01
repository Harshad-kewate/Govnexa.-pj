import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { RootCauseCluster } from '../types';
import { Card } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { SectionHeader } from '../components/common/SectionHeader';
import { useToast } from '../context/ToastContext';
import {
  Sparkles,
  Play,
  MapPin,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';

export const AnalysisPage: React.FC = () => {
  const { showToast } = useToast();
  const [clusters, setClusters] = useState<RootCauseCluster[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<string>('');

  const [selectedCluster, setSelectedCluster] = useState<RootCauseCluster | null>(null);
  const [validationNotes, setValidationNotes] = useState<string>('');
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [showTechnical, setShowTechnical] = useState<boolean>(false);

  const [confirmAction, setConfirmAction] = useState<{
    isOpen: boolean;
    type: 'validated' | 'rejected';
    cluster: RootCauseCluster | null;
  }>({
    isOpen: false,
    type: 'validated',
    cluster: null,
  });

  const fetchClusters = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      const res = await apiClient.get(`/analysis/clusters?${params.toString()}`);
      setClusters(res.data);
    } catch (err) {
      console.error('Failed to load AI analysis:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClusters();
  }, [statusFilter]);

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const res = await apiClient.post('/analysis/run', {
        similarity_threshold: 0.35,
        min_cluster_size: 3,
        use_gemini_if_available: true,
      });
      showToast(`Found ${res.data.clusters_detected} recurring complaint groups.`, 'success');
      fetchClusters();
    } catch {
      showToast('Analysis failed. Please try again.', 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const executeValidation = async () => {
    if (!confirmAction.cluster) return;
    setIsValidating(true);
    try {
      await apiClient.post(`/analysis/clusters/${confirmAction.cluster.id}/validate`, {
        status: confirmAction.type,
        validation_notes: validationNotes || undefined,
      });

      showToast(
        confirmAction.type === 'validated'
          ? 'Suggestion confirmed by officer.'
          : 'Suggestion marked as rejected.',
        'success'
      );

      setConfirmAction({ isOpen: false, type: 'validated', cluster: null });
      setSelectedCluster(null);
      setValidationNotes('');
      fetchClusters();
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Validation requires Admin or Officer role.', 'error');
    } finally {
      setIsValidating(false);
    }
  };

  const renderStatusPill = (status: string) => {
    if (status === 'validated') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFD92F] text-[#171717] border border-[#222222]">
          Officer Confirmed
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E9542F] text-white border border-[#222222]">
          Rejected
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF3D6] text-[#171717] border border-[#222222]">
        AI Suggestion
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="AI Root Cause Analysis"
        subtitle="Understand why similar complaints keep happening in plain language"
        icon={Sparkles}
        badgeText={`${clusters.length} Groups`}
        actions={
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter AI suggestions"
              className="text-xs border-2 border-[#222222] rounded-lg px-2.5 py-2 bg-[#FFFCF3] text-[#171717] font-bold"
            >
              <option value="">All Suggestions ({clusters.length})</option>
              <option value="hypothesis">Needs Review</option>
              <option value="validated">Officer Confirmed</option>
              <option value="rejected">Rejected</option>
            </select>

            <button
              onClick={handleRunAnalysis}
              disabled={isAnalyzing}
              className="bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Play className="w-3.5 h-3.5" />
              {isAnalyzing ? 'Checking...' : 'Refresh AI Analysis'}
            </button>
          </div>
        }
      />

      {/* Plain-language AI suggestion notice */}
      <div className="bg-[#E9542F]/15 border-2 border-[#222222] rounded-xl px-4 py-2.5 flex items-center gap-2.5 text-xs text-[#171717]">
        <Info className="w-4 h-4 text-[#E9542F] shrink-0" />
        <span>
          <strong>Advisory Notice:</strong> These findings are AI suggestions grouped from repeated citizen complaints—not confirmed facts. Officers should verify them before taking action.
        </span>
      </div>

      {isLoading ? (
        <LoadingSpinner message="Analyzing complaint patterns..." />
      ) : clusters.length === 0 ? (
        <Card className="text-center py-12 text-xs text-[#525252]">
          No recurring groups found for this filter.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clusters.map((c) => {
            const confPct = Math.round(c.confidence_score * 100);
            return (
              <div
                key={c.id}
                onClick={() => {
                  setSelectedCluster(c);
                  setValidationNotes(c.validation_notes || '');
                  setShowTechnical(false);
                }}
                className="bg-[#FFFCF3] rounded-xl border-2 border-[#222222] p-4 shadow-[3px_3px_0px_#222222] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#171717] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#E9542F]" /> {c.district}
                    </span>
                    {renderStatusPill(c.status)}
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-[#525252]">
                      What problem was identified?
                    </div>
                    <h3 className="font-black text-sm text-[#171717] mt-0.5">{c.cluster_name}</h3>
                    <div className="text-[11px] text-[#525252] mt-0.5">
                      Department: <strong className="text-[#171717]">{c.department}</strong>
                    </div>
                  </div>

                  <div className="bg-[#FFF3D6] p-3 rounded-lg border-2 border-[#222222]">
                    <div className="text-[10px] font-black uppercase text-[#525252]">
                      Why might it be happening?
                    </div>
                    <p className="text-xs text-[#171717] font-medium mt-0.5 line-clamp-2">
                      {c.possible_root_cause}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-[#171717]">
                        {c.complaint_count} similar complaints
                      </span>
                      <span className="font-bold text-[#171717]">
                        AI Confidence: {confPct}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#F5EBDD] border border-[#222222] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#FFD92F] rounded-full"
                        style={{ width: `${confPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t-2 border-[#222222] flex justify-end">
                  <span className="text-xs font-bold text-[#171717] inline-flex items-center gap-1">
                    Review Suggestion <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        isOpen={selectedCluster !== null}
        onClose={() => setSelectedCluster(null)}
        title={selectedCluster?.cluster_name || 'AI Suggestion Details'}
        subtitle={`${selectedCluster?.district} • ${selectedCluster?.department}`}
        maxWidth="lg"
      >
        {selectedCluster && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-2 bg-[#FFF3D6] p-3 rounded-xl border-2 border-[#222222] text-center">
              <div>
                <span className="text-[10px] text-[#525252] font-semibold block">Similar Complaints</span>
                <span className="text-base font-black text-[#171717]">
                  {selectedCluster.complaint_count}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#525252] font-semibold block">AI Confidence</span>
                <span className="text-base font-black text-[#171717]">
                  {Math.round(selectedCluster.confidence_score * 100)}%
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#525252] font-semibold block">Review Status</span>
                <div className="mt-0.5">{renderStatusPill(selectedCluster.status)}</div>
              </div>
            </div>

            <div className="p-3 bg-[#E9542F]/12 border-2 border-[#222222] rounded-xl">
              <span className="text-[10px] font-black uppercase text-[#525252] block">
                Why Might It Be Happening? (AI Suggestion)
              </span>
              <p className="text-xs font-semibold text-[#171717] mt-0.5">
                {selectedCluster.possible_root_cause}
              </p>
            </div>

            {selectedCluster.supporting_evidence?.localities && (
              <div>
                <span className="font-bold text-[#171717] block mb-1">Affected Areas</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCluster.supporting_evidence.localities.map((loc, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-[#FFF3D6] border border-[#222222] text-[#171717] font-semibold"
                    >
                      {loc}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Expandable Technical Details */}
            <div className="border-2 border-[#222222] rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowTechnical((p) => !p)}
                className="w-full px-3 py-2 bg-[#F5EBDD] font-bold text-[#171717] flex items-center justify-between cursor-pointer"
              >
                <span>Technical Details (Keywords & Sample Complaints)</span>
                {showTechnical ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showTechnical && selectedCluster.supporting_evidence && (
                <div className="p-3 space-y-2.5 bg-[#FFFCF3] border-t-2 border-[#222222]">
                  <div>
                    <span className="text-[10px] font-black text-[#525252] uppercase block mb-1">
                      Common Words Found
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {selectedCluster.supporting_evidence.keywords?.map((kw, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-[#FFF3D6] border border-[#222222] text-[#171717]">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                  {selectedCluster.supporting_evidence.sample_complaints && (
                    <div>
                      <span className="text-[10px] font-black text-[#525252] uppercase block mb-1">
                        Sample Citizen Complaints
                      </span>
                      <div className="space-y-1 max-h-28 overflow-y-auto">
                        {selectedCluster.supporting_evidence.sample_complaints.map((sc, i) => (
                          <div key={i} className="p-1.5 rounded bg-[#FFF3D6] border border-[#222222]/30 text-[11px] text-[#171717]">
                            <strong>{sc.grievance_id}:</strong> {sc.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pt-2 border-t-2 border-[#222222] space-y-2">
              <input
                type="text"
                placeholder="Optional officer notes..."
                value={validationNotes}
                onChange={(e) => setValidationNotes(e.target.value)}
                className="w-full p-2 border-2 border-[#222222] rounded-lg text-xs bg-[#FFFCF3] text-[#171717]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({ isOpen: true, type: 'rejected', cluster: selectedCluster })
                  }
                  className="px-3.5 py-2 text-xs font-bold bg-[#E9542F] hover:bg-[#D44420] text-white border-2 border-[#222222] rounded-lg cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({ isOpen: true, type: 'validated', cluster: selectedCluster })
                  }
                  className="px-4 py-2 text-xs font-bold bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222] rounded-lg cursor-pointer"
                >
                  Confirm Finding
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmAction.isOpen}
        title={confirmAction.type === 'validated' ? 'Confirm AI Suggestion?' : 'Reject AI Suggestion?'}
        message={`Mark "${confirmAction.cluster?.cluster_name}" as ${
          confirmAction.type === 'validated' ? 'confirmed' : 'rejected'
        }?`}
        confirmLabel={confirmAction.type === 'validated' ? 'Confirm' : 'Reject'}
        variant={confirmAction.type === 'validated' ? 'primary' : 'danger'}
        isLoading={isValidating}
        onConfirm={executeValidation}
        onCancel={() => setConfirmAction({ isOpen: false, type: 'validated', cluster: null })}
      />
    </div>
  );
};
