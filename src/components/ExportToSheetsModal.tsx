import React, { useState } from 'react';
import { TrainingRecord } from '../types';
import {
  exportCategoriesSpreadsheet,
  exportNamesSpreadsheet,
  exportOrganizedSpreadsheet,
  ExportArrangement,
} from '../utils/excelExport';
import { exportRecordsToCsv } from '../utils/csv';
import { AtiLogo } from './AtiLogo';
import {
  X,
  FileSpreadsheet,
  Download,
  ExternalLink,
  CheckCircle2,
  Wheat,
  User,
  LayoutGrid,
  Rows,
  Columns,
  Table as TableIcon,
  Sparkles,
} from 'lucide-react';
import { COMMODITY_CATEGORIES } from '../data/mockRecords';

interface ExportToSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  records: TrainingRecord[];
  initialMode?: 'categories' | 'names' | 'matrix';
  activeCategory?: string | null;
  onShowToast?: (msg: string, type?: 'success' | 'info') => void;
}

export const ExportToSheetsModal: React.FC<ExportToSheetsModalProps> = ({
  isOpen,
  onClose,
  records,
  initialMode = 'categories',
  activeCategory,
  onShowToast,
}) => {
  const [exportTarget, setExportTarget] = useState<'categories' | 'names' | 'matrix'>(initialMode);
  const [selectedCategory, setSelectedCategory] = useState<string>(activeCategory || 'all');
  const [arrangement, setArrangement] = useState<ExportArrangement>('crosstab');
  const [format, setFormat] = useState<'xlsx' | 'csv'>('xlsx');

  if (!isOpen) return null;

  const handleExecuteExport = () => {
    if (exportTarget === 'categories') {
      if (format === 'xlsx') {
        exportCategoriesSpreadsheet(records, {
          specificCategory: selectedCategory === 'all' ? undefined : selectedCategory,
          arrangement,
        });
        onShowToast?.(
          `Exported Categories spreadsheet (${selectedCategory === 'all' ? 'All 6 Programs' : selectedCategory}) in ${arrangement} arrangement.`,
          'success'
        );
      } else {
        const targetRecords = selectedCategory === 'all' ? records : records.filter((r) => r.category === selectedCategory);
        exportRecordsToCsv(targetRecords, `DA_ATI_Categories_${selectedCategory.replace(/\s+/g, '_')}.csv`);
        onShowToast?.(`Exported Categories to CSV.`, 'success');
      }
    } else if (exportTarget === 'names') {
      if (format === 'xlsx') {
        exportNamesSpreadsheet(records, { arrangement });
        onShowToast?.(
          `Exported Personnel Names spreadsheet in ${arrangement} arrangement.`,
          'success'
        );
      } else {
        exportRecordsToCsv(records, `DA_ATI_Personnel_Names_${new Date().toISOString().split('T')[0]}.csv`);
        onShowToast?.(`Exported Names to CSV.`, 'success');
      }
    } else {
      // Unified Matrix
      if (format === 'xlsx') {
        exportOrganizedSpreadsheet(records, 'DA_ATI_Categories_and_Names_Matrix');
        onShowToast?.(
          `Exported complete Categories & Names workbook with formulas.`,
          'success'
        );
      } else {
        exportRecordsToCsv(records, `DA_ATI_Categories_and_Names.csv`);
        onShowToast?.(`Exported matrix to CSV.`, 'success');
      }
    }
    onClose();
  };

  return (
    <div
      id="export-to-sheets-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-[#c5a059]/40 overflow-hidden transform transition-all animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-white via-[#faf7f0] to-[#f4ebe0] px-6 py-4 text-[#071710] flex items-center justify-between border-b border-[#c5a059]/30">
          <div className="flex items-center space-x-3">
            <AtiLogo size="sm" className="shadow-xs" />
            <div>
              <div className="flex items-center space-x-2">
                <FileSpreadsheet className="w-4 h-4 text-[#8d6910]" />
                <h2 className="font-bold text-base font-classic text-[#071710]">
                  Export Categories & Names
                </h2>
              </div>
              <p className="text-xs text-[#8d6910]">
                Generate clean, clear, and readable spreadsheets in any column/row arrangement
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-[#071710] p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-xs text-stone-700 max-h-[80vh] overflow-y-auto">
          {/* Target Selector: Categories vs Names */}
          <div>
            <label className="block text-xs font-bold text-[#071710] mb-2 font-classic uppercase tracking-wider">
              1. What would you like to export?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Categories */}
              <button
                type="button"
                onClick={() => setExportTarget('categories')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  exportTarget === 'categories'
                    ? 'border-[#c5a059] bg-[#faf8f2] shadow-sm ring-1 ring-[#c5a059]'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center space-x-1.5">
                    <Wheat className="w-4 h-4 text-[#c5a059]" />
                    <span className="font-bold text-xs text-slate-800">By Categories</span>
                  </div>
                  {exportTarget === 'categories' && <CheckCircle2 className="w-4 h-4 text-[#0d281e]" />}
                </div>
                <p className="text-[11px] text-stone-500 leading-tight">
                  Rice, Corn, Livestock, HVCDP, Organic & Urban programs
                </p>
              </button>

              {/* Names */}
              <button
                type="button"
                onClick={() => setExportTarget('names')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  exportTarget === 'names'
                    ? 'border-[#c5a059] bg-[#faf8f2] shadow-sm ring-1 ring-[#c5a059]'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center space-x-1.5">
                    <User className="w-4 h-4 text-[#c5a059]" />
                    <span className="font-bold text-xs text-slate-800">By Names</span>
                  </div>
                  {exportTarget === 'names' && <CheckCircle2 className="w-4 h-4 text-[#0d281e]" />}
                </div>
                <p className="text-[11px] text-stone-500 leading-tight">
                  Personnel roster, course history, and CSC 40-hr compliance
                </p>
              </button>

              {/* Matrix (Both) */}
              <button
                type="button"
                onClick={() => setExportTarget('matrix')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  exportTarget === 'matrix'
                    ? 'border-[#c5a059] bg-[#faf8f2] shadow-sm ring-1 ring-[#c5a059]'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center space-x-1.5">
                    <LayoutGrid className="w-4 h-4 text-[#c5a059]" />
                    <span className="font-bold text-xs text-slate-800">Both (Matrix)</span>
                  </div>
                  {exportTarget === 'matrix' && <CheckCircle2 className="w-4 h-4 text-[#0d281e]" />}
                </div>
                <p className="text-[11px] text-stone-500 leading-tight">
                  Cross-matrix grid linking all Names with all 6 Categories
                </p>
              </button>
            </div>
          </div>

          {/* Specific Category Selector (if Categories is selected) */}
          {exportTarget === 'categories' && (
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 animate-in fade-in duration-150">
              <label className="block text-[11px] font-bold text-stone-700 mb-1.5">
                Select Agricultural Program:
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg bg-white text-slate-800 focus:outline-hidden focus:border-[#c5a059] focus:ring-1 focus:ring-[#c5a059]"
              >
                <option value="all">All 6 Agricultural Programs (Master Category Matrix)</option>
                {COMMODITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Arrangement of Columns & Rows */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-[#071710] font-classic uppercase tracking-wider">
                2. Arrangement of Columns & Rows
              </label>
              <span className="text-[10px] text-stone-500 italic">Clear & readable in all layouts</span>
            </div>

            <div className="space-y-2">
              {/* Option A: Cross-Tab Matrix */}
              <label
                className={`flex items-start space-x-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  arrangement === 'crosstab'
                    ? 'border-[#c5a059] bg-[#faf8f2] shadow-2xs'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="arrangement"
                  checked={arrangement === 'crosstab'}
                  onChange={() => setArrangement('crosstab')}
                  className="mt-0.5 text-[#0d281e] focus:ring-[#c5a059]"
                />
                <div className="flex-1">
                  <div className="flex items-center space-x-1.5">
                    <TableIcon className="w-3.5 h-3.5 text-[#0d281e]" />
                    <span className="font-bold text-xs text-slate-800">
                      Cross-Tabulation Matrix (Rows: Names × Columns: Categories)
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 bg-emerald-100 text-emerald-800 font-bold rounded">
                      Formulas Included
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Each row represents an employee; each column represents an agricultural commodity program with hours. Includes dynamic row totals and column totals.
                  </p>
                </div>
              </label>

              {/* Option B: Grouped Rows */}
              <label
                className={`flex items-start space-x-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  arrangement === 'grouped'
                    ? 'border-[#c5a059] bg-[#faf8f2] shadow-2xs'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="arrangement"
                  checked={arrangement === 'grouped'}
                  onChange={() => setArrangement('grouped')}
                  className="mt-0.5 text-[#0d281e] focus:ring-[#c5a059]"
                />
                <div className="flex-1">
                  <div className="flex items-center space-x-1.5">
                    <Rows className="w-3.5 h-3.5 text-[#0d281e]" />
                    <span className="font-bold text-xs text-slate-800">
                      Grouped Sections (Distinct Row Blocks with Subtotals)
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    {exportTarget === 'categories'
                      ? 'Categories serve as section header rows with employee names listed underneath.'
                      : 'Employee Names serve as section header rows with their completed categories listed underneath.'}
                  </p>
                </div>
              </label>

              {/* Option C: Columnar List */}
              <label
                className={`flex items-start space-x-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  arrangement === 'tabular'
                    ? 'border-[#c5a059] bg-[#faf8f2] shadow-2xs'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="arrangement"
                  checked={arrangement === 'tabular'}
                  onChange={() => setArrangement('tabular')}
                  className="mt-0.5 text-[#0d281e] focus:ring-[#c5a059]"
                />
                <div className="flex-1">
                  <div className="flex items-center space-x-1.5">
                    <Columns className="w-3.5 h-3.5 text-[#0d281e]" />
                    <span className="font-bold text-xs text-slate-800">
                      Clean Columnar Roster (All Data Side-by-Side)
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Standard multi-column sheet with Category, Name, Title, Office, Hours, and Status neatly aligned with auto-fitted column widths.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Format Selection */}
          <div className="flex items-center justify-between pt-2 border-t border-stone-200">
            <div>
              <span className="font-bold text-xs text-slate-800">Spreadsheet Format:</span>
              <p className="text-[11px] text-stone-500">Excel / Google Sheets compatible</p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setFormat('xlsx')}
                className={`px-3 py-1.5 text-xs rounded-lg border font-semibold cursor-pointer transition-colors ${
                  format === 'xlsx'
                    ? 'bg-[#0d281e] text-[#dfb76c] border-[#c5a059]'
                    : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                }`}
              >
                .xlsx (Formulas & Colors)
              </button>
              <button
                type="button"
                onClick={() => setFormat('csv')}
                className={`px-3 py-1.5 text-xs rounded-lg border font-semibold cursor-pointer transition-colors ${
                  format === 'csv'
                    ? 'bg-[#0d281e] text-[#dfb76c] border-[#c5a059]'
                    : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                }`}
              >
                .csv (Plain Text)
              </button>
            </div>
          </div>

          {/* Direct Google Sheets Shortcut */}
          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="text-emerald-900 font-medium">
                Want to open immediately in Google Sheets?
              </span>
            </div>
            <a
              href="https://sheets.new"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1 text-emerald-800 hover:text-emerald-950 font-bold underline cursor-pointer shrink-0"
            >
              <span>Open sheets.new</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-800 cursor-pointer"
          >
            Cancel
          </button>

          <button
            id="execute-sheets-export-btn"
            type="button"
            onClick={handleExecuteExport}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0d281e] to-[#164332] hover:from-[#164332] hover:to-[#1e5842] text-[#fcf9ee] border border-[#c5a059]/60 font-bold text-xs shadow-md transition-all cursor-pointer group"
          >
            <Download className="w-4 h-4 text-[#dfb76c] group-hover:scale-110 transition-transform" />
            <span>
              Export {exportTarget === 'categories' ? 'Categories' : exportTarget === 'names' ? 'Names' : 'Matrix'} ({format.toUpperCase()})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
