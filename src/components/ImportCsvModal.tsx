import React, { useState, useRef } from 'react';
import { TrainingRecord } from '../types';
import {
  parseCsvContent,
  generateSampleCsvTemplate,
  generateDaAtiMatrixCsvTemplate,
} from '../utils/csv';
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
  FileText,
  Table,
  Sprout,
  Layers,
  Save,
} from 'lucide-react';

interface ImportCsvModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (newRecords: TrainingRecord[], replaceExisting: boolean) => Promise<boolean | void> | void;
  onOpenUniversalHub?: () => void;
}

export const ImportCsvModal: React.FC<ImportCsvModalProps> = ({
  isOpen,
  onClose,
  onImport,
  onOpenUniversalHub,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedRecords, setParsedRecords] = useState<TrainingRecord[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [detectedFormat, setDetectedFormat] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      setParseErrors(['Please upload a valid .csv format file.']);
      return;
    }
    setSelectedFile(file);
    setIsProcessing(true);
    setParseErrors([]);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) {
        setParseErrors(['The selected file appears to be empty.']);
        setIsProcessing(false);
        return;
      }

      // Check format
      const upper = text.toUpperCase();
      if (
        upper.includes('TITLE OF THE TRAINING') ||
        upper.includes('TITLE OF TRAINING') ||
        (upper.includes('2024') && upper.includes('2025') && upper.includes('2026'))
      ) {
        setDetectedFormat('DA-ATI Multi-Year Training Matrix (2024-2026)');
      } else {
        setDetectedFormat('Standard Tabular CSV Format');
      }

      const result = parseCsvContent(text);
      setParsedRecords(result.records);
      setParseErrors(result.errors);
      setIsProcessing(false);
    };
    reader.onerror = () => {
      setParseErrors(['Failed to read file from disk.']);
      setIsProcessing(false);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDownloadMatrixTemplate = () => {
    const csv = generateDaAtiMatrixCsvTemplate();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'DA_ATI_MultiYear_Matrix_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadFlatTemplate = () => {
    const csv = generateSampleCsvTemplate();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'DA_ATI_Standard_Flat_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = async () => {
    if (parsedRecords.length === 0 || isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const ok = await onImport(parsedRecords, replaceExisting);
      if (ok === false) {
        setSaveError('Failed to save records to the cloud database. Please ensure you are signed in as Super Admin.');
        setIsSaving(false);
        return;
      }
      handleReset();
      onClose();
    } catch {
      setSaveError('An unexpected error occurred while saving records.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setParsedRecords([]);
    setParseErrors([]);
    setSaveError(null);
    setDetectedFormat('');
    setReplaceExisting(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div
      id="csv-import-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto"
    >
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden my-8 animate-in fade-in zoom-in-95">
        {/* Header in Luxury Ivory & Gold */}
        <div className="bg-gradient-to-r from-white via-[#faf7f0] to-[#f4ebe0] px-6 py-4 text-[#071710] flex items-center justify-between border-b border-[#c5a059]/30">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-[#c5a059]/20 border border-[#c5a059]/40 rounded-lg text-[#8d6910] shadow-2xs">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="font-bold text-base font-classic text-[#071710] tracking-wide">
                  Central Database Import (System Records)
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#c5a059]/15 text-[#8d6910] border border-[#c5a059]/40 font-mono">
                  Global System Records
                </span>
              </div>
              <p className="text-xs text-[#8d6910] mt-0.5">
                Imports official DA-ATI training records directly into the central database and Firestore for active monitoring
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              handleReset();
              onClose();
            }}
            className="text-stone-400 hover:text-[#071710] p-1.5 rounded-lg hover:bg-[#071710]/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Sample template download prompt with 2 formats */}
          <div className="p-3.5 bg-[#fbf7ed] border border-[#c5a059]/40 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FileSpreadsheet className="w-4 h-4 text-[#9e761c] shrink-0" />
                <span className="text-xs font-semibold text-[#0d281e]">
                  Need a template or reference format?
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleDownloadMatrixTemplate}
                  className="inline-flex items-center space-x-1 font-semibold text-xs text-[#0d281e] bg-white border border-[#c5a059]/50 hover:bg-[#faf5e8] px-2.5 py-1.5 rounded-lg shrink-0 transition-colors shadow-2xs cursor-pointer"
                  title="Official DA-ATI multi-year training matrix (2024-2026) with employee roster"
                >
                  <Download className="w-3.5 h-3.5 text-[#9e761c]" />
                  <span>DA-ATI Matrix Template</span>
                </button>

                <button
                  onClick={handleDownloadFlatTemplate}
                  className="inline-flex items-center space-x-1 font-medium text-xs text-stone-600 bg-white border border-stone-200 hover:bg-stone-50 px-2.5 py-1.5 rounded-lg shrink-0 transition-colors shadow-2xs cursor-pointer"
                  title="Standard single-row per training record CSV"
                >
                  <Download className="w-3.5 h-3.5 text-stone-500" />
                  <span>Flat Template</span>
                </button>

                {onOpenUniversalHub && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenUniversalHub();
                    }}
                    className="inline-flex items-center space-x-1 font-semibold text-xs text-[#0d281e] bg-[#fbf5e6] border border-[#c5a059]/60 hover:bg-[#faf0d8] px-2.5 py-1.5 rounded-lg shrink-0 transition-colors shadow-2xs cursor-pointer ml-auto"
                    title="Open dedicated side panel for any CSV format"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#8d6910]" />
                    <span>Open Universal CSV Hub →</span>
                  </button>
                )}
              </div>
            </div>
            <p className="text-[11px] text-stone-600">
              The system automatically parses <span className="font-semibold text-[#0d281e]">DA-ATI Multi-Year matrices</span> (tracking 2024, 2025, 2026 columns, Employee Rosters, and Training Titles/Dates/Type/Hours) and maps them directly to Agricultural Pillars and L&D domains.
            </p>
          </div>

          {/* Drag & Drop Upload Zone */}
          {!selectedFile ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-[#c5a059] bg-[#fbf7ed] scale-[0.99]'
                  : 'border-stone-300 hover:border-[#c5a059]/80 hover:bg-[#faf5e8]/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileInputChange}
                className="hidden"
              />
              <div className="w-12 h-12 bg-[#0d281e]/10 border border-[#c5a059]/30 text-[#0d281e] rounded-full flex items-center justify-center mx-auto mb-3 shadow-2xs">
                <Upload className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800 font-classic">
                Click to upload or drag and drop your DA-ATI CSV
              </p>
              <p className="text-xs text-stone-500 mt-1">
                Supports DA-ATI Multi-Year Matrices (with Name, First Name, Last Name, 2024-2026 training blocks) and standard format
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Selected File Card */}
              <div className="flex items-center justify-between p-3.5 bg-stone-50 border border-stone-200 rounded-xl">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-[#0d281e]/10 text-[#0d281e] border border-[#c5a059]/30 rounded-lg">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <p className="text-xs font-bold text-slate-900 font-classic">{selectedFile.name}</p>
                      {detectedFormat && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#0d281e]/10 text-[#0d281e] border border-[#c5a059]/30">
                          {detectedFormat}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-500 font-mono mt-0.5">
                      {(selectedFile.size / 1024).toFixed(1)} KB • {parsedRecords.length} training records ready to import
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleReset}
                  className="text-xs text-rose-700 hover:text-rose-900 font-semibold px-2 py-1 cursor-pointer"
                >
                  Choose Different File
                </button>
              </div>

              {/* Validation Feedback */}
              {parseErrors.length > 0 && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1 max-h-32 overflow-y-auto">
                  <div className="font-semibold flex items-center space-x-1 text-rose-900">
                    <AlertCircle className="w-4 h-4 mr-1 text-rose-600" />
                    <span>Errors / warnings encountered ({parseErrors.length}):</span>
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                    {parseErrors.slice(0, 5).map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                    {parseErrors.length > 5 && (
                      <li>...and {parseErrors.length - 5} more issues.</li>
                    )}
                  </ul>
                </div>
              )}

              {/* Parsed Preview Table */}
              {parsedRecords.length > 0 && (
                <div className="border border-stone-200 rounded-xl overflow-hidden shadow-2xs">
                  <div className="bg-[#071710] px-4 py-2.5 text-xs font-semibold text-[#dfb76c] flex items-center justify-between border-b border-[#c5a059]/30">
                    <div className="flex items-center space-x-2">
                      <Table className="w-3.5 h-3.5 text-[#c5a059]" />
                      <span className="font-classic">
                        Parsed Training Records Preview (Showing first {Math.min(parsedRecords.length, 5)})
                      </span>
                    </div>
                    <span className="text-[11px] text-[#0d281e] font-bold bg-[#fbf7ed] border border-[#c5a059]/40 px-2 py-0.5 rounded font-mono">
                      {parsedRecords.length} Total Valid Records
                    </span>
                  </div>

                  <div className="overflow-x-auto max-h-56">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-stone-50 text-stone-600 uppercase border-b border-stone-200 font-medium">
                        <tr>
                          <th className="py-2 px-3">Personnel</th>
                          <th className="py-2 px-3">Training Course Title</th>
                          <th className="py-2 px-3">Category / Pillar</th>
                          <th className="py-2 px-3">L&D Type</th>
                          <th className="py-2 px-3">Date</th>
                          <th className="py-2 px-3">Hours</th>
                          <th className="py-2 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 bg-white">
                        {parsedRecords.slice(0, 5).map((r, idx) => (
                          <tr key={idx} className="hover:bg-stone-50/80 transition-colors">
                            <td className="py-2 px-3 font-semibold text-slate-800 font-classic whitespace-nowrap">
                              {r.employeeName}
                            </td>
                            <td className="py-2 px-3 text-slate-700 truncate max-w-[200px]" title={r.courseTitle}>
                              {r.courseTitle}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#0d281e]/10 text-[#0d281e]">
                                {r.category}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-stone-600 whitespace-nowrap">
                              {r.typeOfLd || 'Technical'}
                            </td>
                            <td className="py-2 px-3 text-stone-500 font-mono text-[10px] whitespace-nowrap">
                              {r.startDate}
                            </td>
                            <td className="py-2 px-3 font-semibold text-slate-900 font-classic whitespace-nowrap">
                              {r.durationHours} hrs
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                                {r.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Import Options */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    className="rounded text-[#0d281e] focus:ring-[#c5a059]"
                  />
                  <span className="text-slate-700 font-medium">
                    Replace existing records with this imported batch (uncheck to append &amp; merge into existing dataset)
                  </span>
                </label>
                <p className="text-[11px] text-emerald-800 flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    Clicking <strong>Save Imported CSV</strong> publishes these records to the Central Database and updates the Viewer&apos;s Only directory immediately.
                  </span>
                </p>
              </div>

              {saveError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
          <button
            disabled={isSaving}
            onClick={() => {
              handleReset();
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-200 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            id="confirm-csv-import-action-btn"
            disabled={parsedRecords.length === 0 || isProcessing || isSaving}
            onClick={handleConfirmImport}
            className="px-5 py-2 text-xs font-semibold text-[#dfb76c] bg-[#0d281e] hover:bg-[#153e2e] border border-[#c5a059]/50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-2xs transition-all flex items-center space-x-2 cursor-pointer font-classic"
          >
            <Save className="w-4 h-4 text-[#c5a059]" />
            <span>
              {isSaving
                ? 'Saving Imported CSV...'
                : isProcessing
                ? 'Processing Matrix...'
                : `Save Imported CSV (${parsedRecords.length} Records)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
