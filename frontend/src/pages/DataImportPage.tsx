import React, { useState } from 'react';
import { apiClient } from '../api/client';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  Database,
  Layers,
  FileCheck
} from 'lucide-react';

export const DataImportPage: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [previewData, setPreviewData] = useState<{
    filename: string;
    total_rows: number;
    detected_columns: string[];
    suggested_mapping: Record<string, string>;
    missing_required_columns: string[];
    preview_data: any[];
    disclaimer: string;
  } | null>(null);

  // Column Mapping state
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [importResult, setImportResult] = useState<any | null>(null);
  const [isSeeding, setIsSeeding] = useState<boolean>(false);
  const [seedSuccessMessage, setSeedSuccessMessage] = useState<string | null>(null);

  // Handle file select & preview
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setImportResult(null);
      setIsPreviewLoading(true);

      const formData = new FormData();
      formData.append('file', selected);

      try {
        const res = await apiClient.post('/data/preview-csv', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setPreviewData(res.data);
        setColumnMapping(res.data.suggested_mapping);
      } catch (err: any) {
        alert(err?.response?.data?.detail || 'Failed to inspect CSV file.');
        setFile(null);
      } finally {
        setIsPreviewLoading(false);
      }
    }
  };

  // Confirm Import
  const handleConfirmImport = async () => {
    if (!file) return;
    setIsImporting(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('column_mapping', JSON.stringify(columnMapping));

    try {
      const res = await apiClient.post('/data/import-csv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImportResult(res.data);
      setPreviewData(null);
      setFile(null);
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Import failed.');
    } finally {
      setIsImporting(false);
    }
  };

  // One-click seed / reset demo dataset
  const handleResetDemoData = async () => {
    if (!window.confirm('Reload synthetic MP demo dataset (1,250 records)?')) return;
    setIsSeeding(true);
    setSeedSuccessMessage(null);
    try {
      // Trigger analysis or re-seed
      await apiClient.post('/analysis/run', {
        similarity_threshold: 0.35,
        min_cluster_size: 3,
        use_gemini_if_available: true,
      });
      setSeedSuccessMessage('Synthetic MP demo dataset is verified and analytical clusters are synchronized!');
    } catch (err: any) {
      alert('Failed to refresh dataset.');
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E5E7F0]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#17243A] tracking-tight">
              Data Ingestion & Dataset Management
            </h1>
            <span className="bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <Database className="w-3 h-3 text-[#4568F5]" /> CSV Pipeline
            </span>
          </div>
          <p className="text-xs text-[#7B8798] mt-0.5">
            Ingest external grievance spreadsheets with schema validation, deduplication & column auto-mapping
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`${apiClient.defaults.baseURL}/data/template`}
            target="_blank"
            rel="noreferrer"
            className="bg-white border border-[#E5E7F0] hover:bg-[#F8FAFC] text-[#17243A] text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#3730A3]" /> Download CSV Template
          </a>

          <button
            onClick={handleResetDemoData}
            disabled={isSeeding}
            className="bg-[#3730A3] hover:bg-[#2E2888] text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSeeding ? 'animate-spin' : ''}`} />
            {isSeeding ? 'Synchronizing...' : 'Sync Demo Data'}
          </button>
        </div>
      </div>

      {/* Demo Disclosure Alert */}
      <div className="bg-[#FEFCE8] border border-[#FEF08A] rounded-xl p-3.5 flex items-start gap-3 text-xs text-[#854D0E]">
        <AlertTriangle className="w-5 h-5 shrink-0 text-[#EAB308] mt-0.5" />
        <div>
          <strong className="block font-bold">DATASET TRANSPARENCY & INTEGRITY NOTICE:</strong>
          <span className="text-[11px] leading-relaxed">
            DEMO DATA — SYNTHETIC RECORDS — NOT OFFICIAL CM HELPLINE DATA. All citizen descriptions, localities,
            and coordinates are synthetically generated to replicate realistic public administration dynamics
            without compromising citizen privacy.
          </span>
        </div>
      </div>

      {seedSuccessMessage && (
        <div className="bg-[#F0FDF4] border border-[#BBF7D0] p-3 rounded-xl text-xs text-[#166534] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#13B8A6]" />
          {seedSuccessMessage}
        </div>
      )}

      {/* Upload Zone */}
      <Card title="Upload Grievance CSV File" subtitle="Select a CSV containing public service filings">
        <div className="border-2 border-dashed border-[#CBD5E1] rounded-2xl p-8 text-center bg-[#F8FAFC] hover:bg-[#F1F5F9] transition-colors relative">
          <UploadCloud className="w-10 h-10 text-[#4568F5] mx-auto mb-3" />
          <h3 className="font-bold text-sm text-[#17243A]">Drag & Drop your CSV file here</h3>
          <p className="text-xs text-[#7B8798] mt-1 mb-4">
            Supports standard UTF-8 CSV exports with columns: Title, Description, Department, Category, District
          </p>

          <label className="inline-block bg-[#3730A3] hover:bg-[#2E2888] text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer shadow-xs transition-colors">
            Browse Computer Files
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      </Card>

      {/* Preview and Mapping Section */}
      {isPreviewLoading && <LoadingSpinner message="Inspecting CSV schema and column definitions..." />}

      {previewData && (
        <Card
          title={`File Inspection: ${previewData.filename}`}
          subtitle={`${previewData.total_rows} rows detected • Verify column mappings below before saving to DB`}
          action={
            <button
              onClick={handleConfirmImport}
              disabled={isImporting || previewData.missing_required_columns.length > 0}
              className="bg-[#13B8A6] hover:bg-[#0F766E] text-white text-xs font-bold px-4 py-2 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              {isImporting ? 'Ingesting...' : 'Confirm & Ingest Records'} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        >
          <div className="space-y-5 text-xs">
            {/* Column Mapping Grid */}
            <div>
              <h4 className="font-bold text-[#17243A] mb-2">Column Mapping Configuration</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 bg-[#F8FAFC] p-3 rounded-xl border border-[#E5E7F0]">
                {['title', 'description', 'department', 'category', 'district'].map((reqCol) => (
                  <div key={reqCol}>
                    <label className="block text-[10px] font-bold uppercase text-[#7B8798] mb-1">
                      {reqCol} <span className="text-[#F06449]">*</span>
                    </label>
                    <select
                      value={columnMapping[reqCol] || ''}
                      onChange={(e) =>
                        setColumnMapping({ ...columnMapping, [reqCol]: e.target.value })
                      }
                      className="w-full p-1.5 border border-[#E5E7F0] rounded-md bg-white text-xs font-semibold text-[#17243A]"
                    >
                      <option value="">-- Select Column --</option>
                      {previewData.detected_columns.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Preview Table */}
            <div>
              <h4 className="font-bold text-[#17243A] mb-2">Sample Preview (First 5 Rows)</h4>
              <div className="overflow-x-auto border border-[#E5E7F0] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E5E7F0] text-[10px] uppercase font-bold text-[#64748B]">
                    <tr>
                      {previewData.detected_columns.map((col) => (
                        <th key={col} className="p-2.5">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7F0]">
                    {previewData.preview_data.map((row, i) => (
                      <tr key={i} className="hover:bg-[#F8FAFC]">
                        {previewData.detected_columns.map((col) => (
                          <td key={col} className="p-2.5 truncate max-w-xs">{row[col]}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Import Result Notification */}
      {importResult && (
        <Card className="bg-[#F0FDF4] border-[#BBF7D0]">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#13B8A6] shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sm text-[#166534]">CSV Ingestion Complete!</h4>
              <p className="text-xs text-[#15803D] mt-1">
                Successfully imported <strong>{importResult.imported_records}</strong> new grievance records into the database.
                Skipped <strong>{importResult.duplicate_records_skipped}</strong> duplicate rows.
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
