import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { RootCauseCluster } from '../types';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  Cpu,
  Sparkles,
  CheckCircle,
  XCircle,
  HelpCircle,
  Sliders,
  Play,
  Repeat,
  MapPin,
  Clock,
  ArrowRight,
  Shield,
  Layers,
  FileText
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const AnalysisPage: React.FC = () => {
  const [clusters, setClusters] = useState<RootCauseCluster[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  // Analysis Parameters
  const [similarityThreshold, setSimilarityThreshold] = useState<number>(0.35);
  const [minClusterSize, setMinClusterSize] = useState<number>(3);
  const [useGemini, setUseGemini] = useState<boolean>(true);

  // Filter
  const [selectedDept, setSelectedDept] = useState<string>('');
  const [selectedDist, setSelectedDist] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Selected Cluster for Detailed Inspection & Validation
  const [selectedCluster, setSelectedCluster] = useState<RootCauseCluster | null>(null);
  const [validationNotes, setValidationNotes] = useState<string>('');
  const [isValidating, setIsValidating] = useState<boolean>(false);

  const fetchClusters = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedDept) params.append('department', selectedDept);
      if (selectedDist) params.append('district', selectedDist);
      if (statusFilter) params.append('status', statusFilter);

      const res = await apiClient.get(`/analysis/clusters?${params.toString()}`);
      setClusters(res.data);
    } catch (err) {
      console.error('Failed to fetch clusters:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClusters();
  }, [selectedDept, selectedDist, statusFilter]);

  // Trigger analytical clustering
  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      await apiClient.post('/analysis/run', {
        similarity_threshold: similarityThreshold,
        min_cluster_size: minClusterSize,
        use_gemini_if_available: useGemini,
      });
      await fetchClusters();
    } catch (err) {
      console.error('Analysis execution failed:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Officer validation update
  const handleValidateCluster = async (status: 'validated' | 'rejected') => {
    if (!selectedCluster) return;
    setIsValidating(true);
    try {
      const res = await apiClient.patch(`/analysis/clusters/${selectedCluster.id}/validate`, {
        status,
        validation_notes: validationNotes,
      });
      setSelectedCluster(res.data);
      fetchClusters();
    } catch (err) {
      console.error('Validation update failed:', err);
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E5E7F0]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#17243A] tracking-tight">
              AI Root Cause Intelligence Engine
            </h1>
            <span className="bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#4568F5]" /> NLP Semantic Clustering
            </span>
          </div>
          <p className="text-xs text-[#7B8798] mt-0.5">
            Empirical identification of recurring failure patterns and evidence-backed root cause hypotheses
          </p>
        </div>

        <button
          onClick={handleRunAnalysis}
          disabled={isAnalyzing}
          className="bg-[#3730A3] hover:bg-[#2E2888] text-white text-xs font-bold px-4 py-2 rounded-lg shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {isAnalyzing ? (
            <>Running TF-IDF Engine...</>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" /> Re-Run Cluster Analysis
            </>
          )}
        </button>
      </div>

      {/* Analysis Tuning Toolbar */}
      <Card className="p-4! bg-[#F8FAFC]">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#64748B]" />
              <span className="font-bold text-[#17243A]">Cosine Similarity Threshold:</span>
              <span className="font-extrabold text-[#3730A3]">{similarityThreshold.toFixed(2)}</span>
              <input
                type="range"
                min="0.25"
                max="0.65"
                step="0.05"
                value={similarityThreshold}
                onChange={(e) => setSimilarityThreshold(parseFloat(e.target.value))}
                className="w-24 accent-[#3730A3] cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="font-bold text-[#17243A]">Min Cluster Size:</span>
              <span className="font-extrabold text-[#3730A3]">{minClusterSize}</span>
              <input
                type="range"
                min="2"
                max="8"
                step="1"
                value={minClusterSize}
                onChange={(e) => setMinClusterSize(parseInt(e.target.value))}
                className="w-20 accent-[#3730A3] cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs border border-[#E5E7F0] rounded-md px-2 py-1 bg-white text-[#17243A]"
            >
              <option value="">All Validation Statuses</option>
              <option value="hypothesis">Hypothesis (Awaiting Review)</option>
              <option value="validated">Officer Validated</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Clusters Grid */}
      {isLoading ? (
        <LoadingSpinner message="Scanning semantic similarity vectors across MP districts..." />
      ) : clusters.length === 0 ? (
        <Card className="text-center py-12">
          <HelpCircle className="w-10 h-10 text-[#94A3B8] mx-auto mb-2" />
          <h3 className="font-bold text-sm text-[#17243A]">No Recurring Clusters Found</h3>
          <p className="text-xs text-[#7B8798] mt-1">
            Adjust the similarity threshold slider above and click Re-Run Cluster Analysis.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {clusters.map((c) => (
            <div
              key={c.id}
              onClick={() => { setSelectedCluster(c); setValidationNotes(c.validation_notes || ''); }}
              className="bg-white rounded-xl border border-[#E5E7F0] p-5 shadow-xs hover:border-[#3730A3] hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
            >
              <div>
                {/* Header tags */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge
                    variant={
                      c.status === 'validated'
                        ? 'success'
                        : c.status === 'rejected'
                        ? 'danger'
                        : 'warning'
                    }
                    size="sm"
                    dot
                  >
                    {c.status.toUpperCase()}
                  </Badge>

                  <span className="text-[10px] font-bold text-[#13B8A6] bg-[#F0FDF4] border border-[#BBF7D0] px-2 py-0.5 rounded-full">
                    {Math.round(c.confidence_score * 100)}% Confidence
                  </span>
                </div>

                <h3 className="font-bold text-sm text-[#17243A] leading-snug line-clamp-2 mb-2">
                  {c.cluster_name}
                </h3>

                {/* Sub details */}
                <div className="flex items-center gap-3 text-[11px] text-[#7B8798] mb-3">
                  <span className="flex items-center gap-1 font-semibold text-[#17243A]">
                    <MapPin className="w-3.5 h-3.5 text-[#64748B]" /> {c.district}
                  </span>
                  <span>•</span>
                  <span>{c.category}</span>
                </div>

                {/* Pattern & Root Cause */}
                <div className="space-y-2 text-xs">
                  <div className="bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E5E7F0]">
                    <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-wider block mb-0.5">
                      Observed Pattern:
                    </span>
                    <p className="text-[11px] text-[#334155] leading-relaxed line-clamp-2">
                      {c.observed_pattern}
                    </p>
                  </div>

                  <div className="bg-[#EEF2FF] p-2.5 rounded-lg border border-[#C7D2FE]">
                    <span className="text-[9px] font-bold text-[#3730A3] uppercase tracking-wider block mb-0.5">
                      Hypothesized Root Cause:
                    </span>
                    <p className="text-[11px] text-[#3730A3] font-semibold leading-relaxed line-clamp-2">
                      {c.possible_root_cause}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottom footer */}
              <div className="mt-4 pt-3 border-t border-[#E5E7F0] flex items-center justify-between text-xs">
                <span className="font-bold text-[#F06449] flex items-center gap-1 text-[11px]">
                  <Repeat className="w-3 h-3" /> {c.complaint_count} Complaints linked
                </span>
                <span className="text-xs font-bold text-[#3730A3] hover:underline flex items-center gap-1">
                  Inspect & Validate <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cluster Detailed Inspection & Officer Validation Modal */}
      <Modal
        isOpen={selectedCluster !== null}
        onClose={() => setSelectedCluster(null)}
        title={selectedCluster?.cluster_name || 'Cluster Dossier'}
        subtitle="Empirical evidence trace, locality hotspots & officer validation"
        maxWidth="xl"
      >
        {selectedCluster && (
          <div className="space-y-5 text-xs">
            {/* Top Stat Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-[#E5E7F0]">
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">District & Dept</span>
                <div className="font-bold text-[#17243A]">
                  {selectedCluster.district} ({selectedCluster.department.split(' ')[0]})
                </div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">Linked Filings</span>
                <div className="font-bold text-[#F06449]">{selectedCluster.complaint_count} Records</div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">Time Window</span>
                <div className="font-bold text-[#17243A]">{selectedCluster.time_window || 'Past 30d'}</div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#7B8798] uppercase">Evidence Strength</span>
                <div className="font-bold text-[#13B8A6]">
                  {Math.round(selectedCluster.confidence_score * 100)}% Confidence
                </div>
              </div>
            </div>

            {/* Pattern vs Hypothesis */}
            <div className="space-y-3">
              <div>
                <h4 className="font-bold text-[#17243A] mb-1">Empirically Observed Pattern</h4>
                <p className="p-3 bg-[#F8FAFC] border border-[#E5E7F0] rounded-xl text-[#334155] leading-relaxed">
                  {selectedCluster.observed_pattern}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-[#3730A3] mb-1">AI-Generated Root Cause Hypothesis</h4>
                <div className="p-3 bg-[#EEF2FF] border border-[#C7D2FE] rounded-xl text-[#3730A3] font-semibold leading-relaxed">
                  {selectedCluster.possible_root_cause}
                </div>
                <p className="text-[10px] text-[#7B8798] mt-1 italic">
                  Note: Presented as an AI hypothesis derived from text similarity and locality concentration.
                  Requires field officer review.
                </p>
              </div>
            </div>

            {/* Supporting Evidence Breakdown */}
            {selectedCluster.supporting_evidence && (
              <div className="space-y-3">
                <h4 className="font-bold text-[#17243A]">Extracted NLP Evidence & Localities</h4>
                
                {/* Keywords & Localities pills */}
                <div className="flex flex-wrap gap-1.5">
                  {selectedCluster.supporting_evidence.keywords?.map((kw, i) => (
                    <span
                      key={i}
                      className="bg-white border border-[#CBD5E1] text-[#334155] px-2 py-0.5 rounded-md text-[11px] font-medium"
                    >
                      #{kw}
                    </span>
                  ))}
                  {selectedCluster.supporting_evidence.localities?.map((loc, i) => (
                    <span
                      key={i}
                      className="bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] px-2 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1"
                    >
                      <MapPin className="w-2.5 h-2.5" /> {loc}
                    </span>
                  ))}
                </div>

                {/* Sample Complaints */}
                {selectedCluster.supporting_evidence.sample_complaints && (
                  <div className="space-y-2 mt-2">
                    <span className="text-[11px] font-bold text-[#64748B]">Representative Grievance Filings:</span>
                    {selectedCluster.supporting_evidence.sample_complaints.map((sc, i) => (
                      <div
                        key={i}
                        className="p-2.5 bg-white border border-[#E5E7F0] rounded-lg text-xs flex items-center justify-between"
                      >
                        <div>
                          <span className="font-bold text-[#3730A3] mr-2">{sc.grievance_id}</span>
                          <span className="text-[#17243A]">{sc.title}</span>
                        </div>
                        <span className="text-[10px] text-[#7B8798]">{sc.locality}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Officer Validation Section */}
            <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E5E7F0] space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#17243A] flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-[#3730A3]" /> Officer Validation & Audit Status
                </span>
                <Badge
                  variant={
                    selectedCluster.status === 'validated'
                      ? 'success'
                      : selectedCluster.status === 'rejected'
                      ? 'danger'
                      : 'warning'
                  }
                  size="sm"
                >
                  {selectedCluster.status}
                </Badge>
              </div>

              {selectedCluster.validated_by && (
                <div className="text-[11px] text-[#475569] bg-white p-2 rounded-lg border border-[#E5E7F0]">
                  Verified by: <strong className="text-[#17243A]">{selectedCluster.validated_by}</strong> on{' '}
                  {new Date(selectedCluster.validated_at || '').toLocaleDateString()}
                  {selectedCluster.validation_notes && (
                    <div className="mt-1 italic">"{selectedCluster.validation_notes}"</div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-[#17243A] mb-1">
                  Validation Notes / Engineering Observations:
                </label>
                <textarea
                  rows={2}
                  value={validationNotes}
                  onChange={(e) => setValidationNotes(e.target.value)}
                  placeholder="Enter field inspection confirmation, valve serial, or reason for validation/rejection..."
                  className="w-full p-2 border border-[#E5E7F0] rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#3730A3]"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleValidateCluster('validated')}
                    disabled={isValidating}
                    className="bg-[#13B8A6] hover:bg-[#0F766E] text-white font-bold text-xs px-3.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Validate as Verified Root Cause
                  </button>
                  <button
                    onClick={() => handleValidateCluster('rejected')}
                    disabled={isValidating}
                    className="bg-white hover:bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] font-bold text-xs px-3.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5 text-[#F06449]" /> Reject Hypothesis
                  </button>
                </div>

                <Link
                  to="/recommendations"
                  className="text-xs font-bold text-[#4568F5] hover:underline flex items-center gap-1"
                >
                  View Preventive Action →
                </Link>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
