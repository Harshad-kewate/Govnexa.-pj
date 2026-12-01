import React, { useState } from 'react';
import { apiClient } from '../api/client';
import { Card } from '../components/common/Card';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { SectionHeader } from '../components/common/SectionHeader';
import { useToast } from '../context/ToastContext';
import { UploadCloud, Download, CheckCircle2, AlertTriangle, RefreshCw, Database } from 'lucide-react';

export const DataImportPage: React.FC = () => {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [previewData, setPreviewData] = useState<any | null>(null);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [importResult, setImportResult] = useState<any | null>(null);
  const [isSeeding, setIsSeeding] = useState<boolean>(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState<boolean>(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setUploadError(null);
      setImportResult(null);

      if (!selected.name.toLowerCase().endsWith('.csv')) {
        const msg = 'Only .csv files are allowed.';
        setUploadError(msg);
        showToast(msg, 'error');
        return;
      }
      if (selected.size > 10 * 1024 * 1024) {
        const msg = 'File exceeds 10MB limit.';
        setUploadError(msg);
        showToast(msg, 'error');
        return;
      }

      setFile(selected);
      setIsPreviewLoading(true);
      setUploadProgress(20);

      const formData = new FormData();
      formData.append('file', selected);

      try {
        const res = await apiClient.post('/data/preview-csv', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (evt) => {
            if (evt.total) setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
          },
        });
        setPreviewData(res.data);
        setColumnMapping(res.data.suggested_mapping || {});
        showToast('CSV uploaded. Confirm column mapping below.', 'info');
      } catch (err: any) {
        const detail = err?.response?.data?.detail || 'Could not inspect CSV file.';
        setUploadError(detail);
        showToast(detail, 'error');
        setFile(null);
      } finally {
        setIsPreviewLoading(false);
        setUploadProgress(0);
      }
    }
  };

  const handleConfirmImport = async () => {
    if (!file) return;
    setIsImporting(true);
    setUploadError(null);
    setUploadProgress(25);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('column_mapping', JSON.stringify(columnMapping));

    try {
      const res = await apiClient.post('/data/import-csv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        },
      });
      setImportResult(res.data);
      setPreviewData(null);
      setFile(null);
      showToast(`Imported ${res.data.imported_records} records!`, 'success');
    } catch (err: any) {
      const detail = err?.response?.data?.detail || 'Import failed.';
      setUploadError(detail);
      showToast(detail, 'error');
    } finally {
      setIsImporting(false);
      setUploadProgress(0);
    }
  };

  const handleResetDemoData = async () => {
    setIsSeeding(true);
    try {
      await apiClient.post('/analysis/run', {
        similarity_threshold: 0.35,
        min_cluster_size: 3,
        use_gemini_if_available: true,
      });
      showToast('AI analysis refreshed!', 'success');
    } catch {
      showToast('Refresh failed.', 'error');
    } finally {
      setIsSeeding(false);
      setIsResetConfirmOpen(false);
    }
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Import CSV Data"
        subtitle="Upload complaint spreadsheets with automatic duplicate checks"
        icon={Database}
        actions={
          <div className="flex flex-wrap gap-2">
            <a
              href={`${apiClient.defaults.baseURL}/data/template`}
              target="_blank"
              rel="noreferrer"
              className="bg-[#FFFCF3] border-2 border-[#222222] hover:bg-[#FFF3D6] text-[#171717] text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Download Template
            </a>
            <button
              type="button"
              onClick={() => setIsResetConfirmOpen(true)}
              disabled={isSeeding}
              className="bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-[#171717] text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSeeding ? 'animate-spin' : ''}`} />
              Refresh AI Clusters
            </button>
          </div>
        }
      />

      {uploadError && (
        <div role="alert" className="p-3 bg-[#E9542F]/15 border-2 border-[#E9542F] rounded-xl flex items-center gap-2 text-xs text-[#171717]">
          <AlertTriangle className="w-4 h-4 text-[#E9542F] shrink-0" />
          <span className="font-bold">{uploadError}</span>
        </div>
      )}

      <Card title="Upload CSV File" subtitle="Max 10MB • Required columns: Title, Description, Department, Category, District">
        <div className="border-2 border-dashed border-[#222222] rounded-xl p-8 text-center bg-[#FFF3D6]">
          <UploadCloud className="w-9 h-9 text-[#171717] mx-auto mb-2" />
          <p className="text-xs font-bold text-[#171717] mb-3">Choose a CSV file from your computer</p>
          <label className="inline-block bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-[#171717] text-xs font-bold px-4 py-2 rounded-lg cursor-pointer">
            Select CSV File
            <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        {(isPreviewLoading || isImporting) && uploadProgress > 0 && (
          <div className="mt-4 space-y-1">
            <div className="flex justify-between text-xs font-bold text-[#171717]">
              <span>Uploading...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full h-2.5 bg-[#F5EBDD] border border-[#222222] rounded-full overflow-hidden">
              <div className="h-full bg-[#FFD92F]" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}
      </Card>

      {isPreviewLoading && <LoadingSpinner message="Inspecting CSV..." />}

      {previewData && (
        <Card
          title={`File Ready: ${previewData.filename}`}
          subtitle={`${previewData.total_rows} rows detected`}
          action={
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={isImporting}
              className="bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] text-[#171717] text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
            >
              {isImporting ? 'Importing...' : 'Confirm Import'}
            </button>
          }
        >
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            {['title', 'description', 'department', 'category', 'district'].map((reqCol) => (
              <div key={reqCol}>
                <label className="block text-[10px] font-black uppercase text-[#525252] mb-1">
                  {reqCol}
                </label>
                <select
                  value={columnMapping[reqCol] || ''}
                  onChange={(e) => setColumnMapping({ ...columnMapping, [reqCol]: e.target.value })}
                  className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
                >
                  <option value="">-- Match --</option>
                  {previewData.detected_columns.map((c: string) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </Card>
      )}

      {importResult && (
        <Card className="bg-[#FFD92F]/35">
          <div className="flex items-center gap-2 text-xs text-[#171717]">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>
              <strong>Import Complete:</strong> Added {importResult.imported_records} new records, skipped {importResult.duplicate_records_skipped} duplicates.
            </span>
          </div>
        </Card>
      )}

      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        title="Refresh AI Analysis?"
        message="Re-group all complaints in the database to update AI suggestions."
        confirmLabel="Refresh"
        variant="primary"
        isLoading={isSeeding}
        onConfirm={handleResetDemoData}
        onCancel={() => setIsResetConfirmOpen(false)}
      />
    </div>
  );
};
