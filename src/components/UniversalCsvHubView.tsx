import React, { useState, useRef, useMemo, useEffect } from 'react';
import { TrainingRecord } from '../types';
import XLSX from 'xlsx-js-style';
import {
  parseAdaptiveCsv,
  AdaptiveCsvParseResult,
  generateDaAtiMatrixCsvTemplate,
  generateRearrangedColumnsCsvTemplate,
  generateMinimalRosterCsvTemplate,
  generateSampleCsvTemplate,
  exportRecordsToCsv,
  exportMultiYearMatrixCsv,
  exportUniversalSheetCsv,
  splitCsvLines,
  parseCsvRow,
  detectDelimiter,
} from '../utils/csv';
import {
  exportOrganizedSpreadsheet,
  exportUniversalSheetOrganized,
  UniversalSheetExportData,
} from '../utils/excelExport';
import {
  FileSpreadsheet,
  Upload,
  Layers,
  CheckCircle2,
  AlertCircle,
  Download,
  Database,
  ArrowRight,
  Filter,
  Sparkles,
  RefreshCw,
  Eye,
  Sliders,
  Sprout,
  Users,
  Clock,
  Check,
  AlertTriangle,
  Code,
  ClipboardPaste,
  FileText,
  Table,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Columns,
  BarChart3,
  ShieldCheck,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Hash,
  Calendar,
  AlignLeft,
  Pencil,
  Plus,
  Copy,
  RotateCcw,
  Save,
  X,
  Edit2,
  CheckSquare,
} from 'lucide-react';

export interface UniversalSheet {
  name: string;
  headers: string[];
  rows: (string | number)[][];
  raw2D: (string | number)[][];
  totalRows: number;
  totalCols: number;
  headerRowIndex: number;
  columnTypes: Array<'text' | 'number' | 'date'>;
}

interface UniversalCsvHubViewProps {
  currentRecords: TrainingRecord[];
  isSuperAdmin?: boolean;
  onImportRecords?: (newRecords: TrainingRecord[], replaceExisting: boolean) => Promise<boolean | void> | void;
  onSyncToDatabase?: (newRecords: TrainingRecord[], replaceExisting: boolean) => Promise<boolean | void> | void;
  onOpenAddModal?: () => void;
  onNavigateToDashboard?: () => void;
  onNavigateToRecords?: () => void;
}

export const UniversalCsvHubView: React.FC<UniversalCsvHubViewProps> = ({
  currentRecords,
  isSuperAdmin = false,
  onImportRecords,
  onSyncToDatabase,
  onNavigateToDashboard,
  onNavigateToRecords,
}) => {
  // Main loaded file state
  const [fileName, setFileName] = useState<string>('');
  const [fileType, setFileType] = useState<'csv' | 'xlsx' | 'tsv' | 'pasted' | ''>('');
  const [rawTextContent, setRawTextContent] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);

  // Multi-sheet workbook state
  const [sheets, setSheets] = useState<UniversalSheet[]>([]);
  const [activeSheetIdx, setActiveSheetIdx] = useState<number>(0);
  const [isCombinedView, setIsCombinedView] = useState<boolean>(false);

  // Snapshot of originally loaded sheets for Undo / Revert capability
  const [initialSheetsSnapshot, setInitialSheetsSnapshot] = useState<UniversalSheet[] | null>(null);
  const [editsCount, setEditsCount] = useState<number>(0);

  // Tab & display state
  const [activeTab, setActiveTab] = useState<'all-data' | 'adapted-ld' | 'column-stats' | 'raw-inspector'>('all-data');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState<{ colIdx: number; direction: 'asc' | 'desc' } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);

  // Column selector drawer
  const [hiddenCols, setHiddenCols] = useState<Set<number>>(new Set());
  const [showColSelector, setShowColSelector] = useState(false);

  // Inline editing state (strictly disabled for non-SuperAdmins)
  const [isEditMode, setIsEditMode] = useState<boolean>(isSuperAdmin);
  const [editingCell, setEditingCell] = useState<{ rowIdx: number; colIdx: number; value: string } | null>(null);
  const [editingHeader, setEditingHeader] = useState<{ colIdx: number; name: string } | null>(null);

  // Modals for editing
  const [editingRowModal, setEditingRowModal] = useState<{ rowIdx: number; data: (string | number)[] } | null>(null);
  const [isAddRowModalOpen, setIsAddRowModalOpen] = useState<boolean>(false);
  const [newRowDraft, setNewRowDraft] = useState<Record<number, string>>({});
  const [isAddColModalOpen, setIsAddColModalOpen] = useState<boolean>(false);
  const [newColName, setNewColName] = useState<string>('');
  const [newColDefault, setNewColDefault] = useState<string>('');
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    confirmText?: string;
    variant?: 'danger' | 'warning' | 'primary';
    onConfirm: () => void;
  } | null>(null);

  // Export feedback & organized audit confirmation
  const [exportFeedback, setExportFeedback] = useState<{
    format: string;
    filename: string;
    sheetsCount: number;
    rowsCount: number;
    colsCount: number;
    timestamp: string;
  } | null>(null);

  // Adaptive L&D Mapping state
  const [parseResult, setParseResult] = useState<AdaptiveCsvParseResult | null>(null);
  const [manualColumnOverrides, setManualColumnOverrides] = useState<Record<string, number>>({});
  const [manualHeaderRow, setManualHeaderRow] = useState<number | undefined>(undefined);

  // In-Panel Isolated Execution & Save status
  const [inPanelSuccessMessage, setInPanelSuccessMessage] = useState<{
    count: number;
    replaced: boolean;
    timestamp: string;
  } | null>(null);
  const [showConfirmSync, setShowConfirmSync] = useState(false);
  const [syncAsReplace, setSyncAsReplace] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSavingToDb, setIsSavingToDb] = useState(false);
  const [saveErrorMsg, setSaveErrorMsg] = useState<string | null>(null);

  // Paste raw text modal
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [pastedText, setPastedText] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cellInputRef = useRef<HTMLInputElement>(null);

  // Focus cell input when editingCell is set
  useEffect(() => {
    if (editingCell && cellInputRef.current) {
      cellInputRef.current.focus();
      cellInputRef.current.select();
    }
  }, [editingCell]);

  // Helper to determine column data type
  const detectColumnType = (values: (string | number)[]): 'text' | 'number' | 'date' => {
    let numCount = 0;
    let dateCount = 0;
    let validCount = 0;

    for (const v of values.slice(0, 50)) {
      if (v === null || v === undefined || v === '') continue;
      validCount++;
      const str = String(v).trim();
      const num = typeof v === 'number' ? v : parseFloat(str.replace(/,/g, ''));
      if (typeof v === 'number' || (!isNaN(num) && /^-?\d+(\.\d+)?$/.test(str.replace(/,/g, '')))) {
        numCount++;
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(str) || /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(str)) {
        dateCount++;
      }
    }

    if (validCount === 0) return 'text';
    if (numCount / validCount > 0.65) return 'number';
    if (dateCount / validCount > 0.65) return 'date';
    return 'text';
  };

  // Helper to parse a 2D array into a UniversalSheet
  const createSheetFrom2D = (name: string, raw2D: (string | number)[][], headerIdx?: number): UniversalSheet => {
    if (!raw2D || raw2D.length === 0) {
      return {
        name,
        headers: ['Column 1'],
        rows: [],
        raw2D: [],
        totalRows: 0,
        totalCols: 1,
        headerRowIndex: 0,
        columnTypes: ['text'],
      };
    }

    // Determine header row: find row with maximum text strings in first 20 rows
    let bestRowIdx = headerIdx !== undefined ? headerIdx : 0;
    if (headerIdx === undefined) {
      let maxNonEmpty = -1;
      for (let i = 0; i < Math.min(raw2D.length, 20); i++) {
        const row = raw2D[i] || [];
        const nonEmpty = row.filter((c) => c !== null && c !== undefined && String(c).trim().length > 0).length;
        if (nonEmpty > maxNonEmpty && nonEmpty >= 2) {
          maxNonEmpty = nonEmpty;
          bestRowIdx = i;
        }
      }
    }

    const headerRow = raw2D[bestRowIdx] || [];
    // Ensure all columns have names
    const maxCols = Math.max(headerRow.length, ...raw2D.map((r) => r.length), 1);
    const headers: string[] = [];
    for (let c = 0; c < maxCols; c++) {
      const val = headerRow[c];
      const nameStr = val !== null && val !== undefined ? String(val).trim() : '';
      headers.push(nameStr || `Column ${c + 1}`);
    }

    // Data rows are all rows after headerRowIdx that have at least one non-empty cell
    const rows = raw2D
      .slice(bestRowIdx + 1)
      .filter((r) => r && r.some((c) => c !== null && c !== undefined && String(c).trim().length > 0));

    // Pad rows so every row has maxCols
    const paddedRows = rows.map((r) => {
      const padded = [...r];
      while (padded.length < maxCols) {
        padded.push('');
      }
      return padded;
    });

    // Detect column types
    const columnTypes: Array<'text' | 'number' | 'date'> = [];
    for (let c = 0; c < maxCols; c++) {
      const colVals = paddedRows.map((r) => r[c]);
      columnTypes.push(detectColumnType(colVals));
    }

    return {
      name,
      headers,
      rows: paddedRows,
      raw2D,
      totalRows: paddedRows.length,
      totalCols: maxCols,
      headerRowIndex: bestRowIdx,
      columnTypes,
    };
  };

  // Re-run adaptive L&D parser whenever active sheet is edited
  const recomputeAdaptiveLd = (sheet: UniversalSheet, overrides?: Record<string, number>, headerIdx?: number) => {
    const csvLines = [
      sheet.headers.join(','),
      ...sheet.rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')),
    ];
    const csvContent = csvLines.join('\n');
    setRawTextContent(csvContent);

    const res = parseAdaptiveCsv(
      csvContent,
      overrides && Object.keys(overrides).length > 0 ? overrides : manualColumnOverrides,
      headerIdx !== undefined ? headerIdx : 0
    );
    setParseResult(res);
  };

  // Ensure parseResult always reflects the latest sheet state after any inline/modal edits
  useEffect(() => {
    if (editsCount > 0 && !isCombinedView && sheets[activeSheetIdx]) {
      recomputeAdaptiveLd(sheets[activeSheetIdx]);
    }
  }, [sheets, activeSheetIdx, editsCount, isCombinedView]);

  // Process raw CSV/TSV/TXT text
  const handleProcessText = (
    text: string,
    name: string,
    overrides?: Record<string, number>,
    headerIdx?: number
  ) => {
    const cleanedText = text.replace(/^\uFEFF/, '');
    setRawTextContent(cleanedText);
    setFileName(name);
    setFileType(name.endsWith('.tsv') ? 'tsv' : 'csv');
    setInPanelSuccessMessage(null);
    setSaveErrorMsg(null);
    setHasUnsavedChanges(true);
    setCurrentPage(1);
    setSortConfig(null);
    setHiddenCols(new Set());
    setEditsCount(0);
    setEditingCell(null);
    setEditingHeader(null);

    const delimiter = detectDelimiter(cleanedText);
    const lines = splitCsvLines(cleanedText).filter((l) => l.trim().length > 0);
    const raw2D: string[][] = lines.map((l) => parseCsvRow(l, delimiter));

    const sheet = createSheetFrom2D(name.replace(/\.[^/.]+$/, ''), raw2D, headerIdx);
    setSheets([sheet]);
    setInitialSheetsSnapshot(JSON.parse(JSON.stringify([sheet])));
    setActiveSheetIdx(0);
    setIsCombinedView(false);

    // Run adaptive L&D parse
    const res = parseAdaptiveCsv(
      cleanedText,
      overrides && Object.keys(overrides).length > 0 ? overrides : undefined,
      headerIdx
    );
    setParseResult(res);
    if (!overrides || Object.keys(overrides).length === 0) {
      setManualColumnOverrides(res.columnMapping);
      setManualHeaderRow(res.headerRowIndex);
    }
  };

  // Process uploaded Excel / CSV file
  const handleFileUpload = async (file: File) => {
    try {
      const lowerName = file.name.toLowerCase();
      setFileName(file.name);
      setInPanelSuccessMessage(null);
      setSaveErrorMsg(null);
      setHasUnsavedChanges(true);
      setCurrentPage(1);
      setSortConfig(null);
      setHiddenCols(new Set());
      setEditsCount(0);
      setEditingCell(null);
      setEditingHeader(null);

      // If user uploaded an Excel file (.xlsx or .xls)
      if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
        setFileType('xlsx');
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });

        const parsedSheets: UniversalSheet[] = [];
        workbook.SheetNames.forEach((sName) => {
          const ws = workbook.Sheets[sName];
          if (!ws) return;
          const raw2D = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) as (string | number)[][];
          if (raw2D.length > 0) {
            parsedSheets.push(createSheetFrom2D(sName, raw2D));
          }
        });

        if (parsedSheets.length === 0) {
          parsedSheets.push(createSheetFrom2D('Sheet1', []));
        }

        setSheets(parsedSheets);
        setInitialSheetsSnapshot(JSON.parse(JSON.stringify(parsedSheets)));
        setActiveSheetIdx(0);
        setIsCombinedView(false);

        // Also run adaptive L&D parse on first sheet
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        if (firstSheet) {
          const csvText = XLSX.utils.sheet_to_csv(firstSheet);
          setRawTextContent(csvText);
          const res = parseAdaptiveCsv(csvText);
          setParseResult(res);
          setManualColumnOverrides(res.columnMapping);
          setManualHeaderRow(res.headerRowIndex);
        }
        return;
      }

      // Standard CSV / TSV / TXT reader
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        if (text) {
          setManualColumnOverrides({});
          setManualHeaderRow(undefined);
          handleProcessText(text, file.name);
        }
      };
      reader.readAsText(file);
    } catch (err) {
      console.error('File parsing error:', err);
    }
  };

  // Switch sheet
  const handleSelectSheet = (idx: number) => {
    setIsCombinedView(false);
    setActiveSheetIdx(idx);
    setCurrentPage(1);
    setSortConfig(null);
    setHiddenCols(new Set());
    setEditingCell(null);
    setEditingHeader(null);

    const targetSheet = sheets[idx];
    if (targetSheet) {
      recomputeAdaptiveLd(targetSheet);
    }
  };

  // Active sheet representation
  const activeSheet: UniversalSheet | null = useMemo(() => {
    if (sheets.length === 0) return null;
    if (isCombinedView) {
      const allHeaders = ['Source Sheet', ...Array.from(new Set(sheets.flatMap((s) => s.headers)))];
      const allRows: (string | number)[][] = [];

      sheets.forEach((s) => {
        s.rows.forEach((r) => {
          const combinedRow: (string | number)[] = [s.name];
          for (let i = 1; i < allHeaders.length; i++) {
            const h = allHeaders[i];
            const srcIdx = s.headers.indexOf(h);
            combinedRow.push(srcIdx >= 0 && r[srcIdx] !== undefined ? r[srcIdx] : '');
          }
          allRows.push(combinedRow);
        });
      });

      return {
        name: 'All Sheets Combined',
        headers: allHeaders,
        rows: allRows,
        raw2D: allRows,
        totalRows: allRows.length,
        totalCols: allHeaders.length,
        headerRowIndex: 0,
        columnTypes: allHeaders.map(() => 'text'),
      };
    }
    return sheets[activeSheetIdx] || sheets[0] || null;
  }, [sheets, activeSheetIdx, isCombinedView]);

  // =========================================================================
  // EDITING CAPABILITIES: Cell, Row, Column, Revert
  // =========================================================================

  // Update a single cell value
  const handleSaveCell = (rowIdx: number, colIdx: number, newVal: string | number) => {
    if (!activeSheet || isCombinedView) return;
    let nextSheet: UniversalSheet | null = null;

    setSheets((prev) => {
      const updatedSheets = [...prev];
      const curr = updatedSheets[activeSheetIdx];
      if (!curr) return prev;

      const newRows = [...curr.rows];
      const targetRow = [...(newRows[rowIdx] || [])];
      targetRow[colIdx] = newVal;
      newRows[rowIdx] = targetRow;

      const updatedSheet: UniversalSheet = {
        ...curr,
        rows: newRows,
      };
      updatedSheets[activeSheetIdx] = updatedSheet;
      nextSheet = updatedSheet;
      return updatedSheets;
    });

    setEditsCount((c) => c + 1);
    setHasUnsavedChanges(true);
    setEditingCell(null);
    if (nextSheet) {
      recomputeAdaptiveLd(nextSheet);
    }
  };

  // Update a column header name
  const handleSaveHeaderRename = (colIdx: number, newName: string) => {
    if (!activeSheet || isCombinedView || !newName.trim()) {
      setEditingHeader(null);
      return;
    }
    let nextSheet: UniversalSheet | null = null;

    setSheets((prev) => {
      const updatedSheets = [...prev];
      const curr = updatedSheets[activeSheetIdx];
      if (!curr) return prev;

      const newHeaders = [...curr.headers];
      newHeaders[colIdx] = newName.trim();

      const updatedSheet: UniversalSheet = {
        ...curr,
        headers: newHeaders,
      };
      updatedSheets[activeSheetIdx] = updatedSheet;
      nextSheet = updatedSheet;
      return updatedSheets;
    });

    setEditsCount((c) => c + 1);
    setHasUnsavedChanges(true);
    setEditingHeader(null);
    if (nextSheet) {
      recomputeAdaptiveLd(nextSheet);
    }
  };

  // Delete a row
  const handleDeleteRow = (rowIdx: number) => {
    if (!activeSheet || isCombinedView) return;
    let nextSheet: UniversalSheet | null = null;

    setSheets((prev) => {
      const updatedSheets = [...prev];
      const curr = updatedSheets[activeSheetIdx];
      if (!curr) return prev;

      const newRows = curr.rows.filter((_, idx) => idx !== rowIdx);
      const updatedSheet: UniversalSheet = {
        ...curr,
        rows: newRows,
        totalRows: newRows.length,
      };
      updatedSheets[activeSheetIdx] = updatedSheet;
      nextSheet = updatedSheet;
      return updatedSheets;
    });

    setEditsCount((c) => c + 1);
    setHasUnsavedChanges(true);
    if (nextSheet) {
      recomputeAdaptiveLd(nextSheet);
    }
  };

  // Duplicate a row
  const handleDuplicateRow = (rowIdx: number) => {
    if (!activeSheet || isCombinedView) return;
    let nextSheet: UniversalSheet | null = null;

    setSheets((prev) => {
      const updatedSheets = [...prev];
      const curr = updatedSheets[activeSheetIdx];
      if (!curr) return prev;

      const sourceRow = curr.rows[rowIdx] || [];
      const newRows = [...curr.rows];
      newRows.splice(rowIdx + 1, 0, [...sourceRow]);

      const updatedSheet: UniversalSheet = {
        ...curr,
        rows: newRows,
        totalRows: newRows.length,
      };
      updatedSheets[activeSheetIdx] = updatedSheet;
      nextSheet = updatedSheet;
      return updatedSheets;
    });

    setEditsCount((c) => c + 1);
    if (nextSheet) {
      recomputeAdaptiveLd(nextSheet);
    }
  };

  // Save row from Row Edit Modal
  const handleSaveRowModal = () => {
    if (!editingRowModal || !activeSheet || isCombinedView) return;
    const { rowIdx, data } = editingRowModal;
    let nextSheet: UniversalSheet | null = null;

    setSheets((prev) => {
      const updatedSheets = [...prev];
      const curr = updatedSheets[activeSheetIdx];
      if (!curr) return prev;

      const newRows = [...curr.rows];
      newRows[rowIdx] = [...data];

      const updatedSheet: UniversalSheet = {
        ...curr,
        rows: newRows,
      };
      updatedSheets[activeSheetIdx] = updatedSheet;
      nextSheet = updatedSheet;
      return updatedSheets;
    });

    setEditsCount((c) => c + 1);
    setHasUnsavedChanges(true);
    setEditingRowModal(null);
    if (nextSheet) {
      recomputeAdaptiveLd(nextSheet);
    }
  };

  // Add a new row via form
  const handleAddNewRow = () => {
    if (!activeSheet || isCombinedView) return;
    const newRow: (string | number)[] = activeSheet.headers.map((_, idx) => newRowDraft[idx] || '');
    let nextSheet: UniversalSheet | null = null;

    setSheets((prev) => {
      const updatedSheets = [...prev];
      const curr = updatedSheets[activeSheetIdx];
      if (!curr) return prev;

      const newRows = [newRow, ...curr.rows];
      const updatedSheet: UniversalSheet = {
        ...curr,
        rows: newRows,
        totalRows: newRows.length,
      };
      updatedSheets[activeSheetIdx] = updatedSheet;
      nextSheet = updatedSheet;
      return updatedSheets;
    });

    setEditsCount((c) => c + 1);
    setHasUnsavedChanges(true);
    setIsAddRowModalOpen(false);
    setNewRowDraft({});
    setCurrentPage(1);
    if (nextSheet) {
      recomputeAdaptiveLd(nextSheet);
    }
  };

  // Insert a quick blank row at top and activate cell editing
  const handleInsertBlankRow = () => {
    if (!activeSheet || isCombinedView) return;
    const emptyRow: (string | number)[] = activeSheet.headers.map(() => '');
    let nextSheet: UniversalSheet | null = null;

    setSheets((prev) => {
      const updatedSheets = [...prev];
      const curr = updatedSheets[activeSheetIdx];
      if (!curr) return prev;

      const newRows = [emptyRow, ...curr.rows];
      const updatedSheet: UniversalSheet = {
        ...curr,
        rows: newRows,
        totalRows: newRows.length,
      };
      updatedSheets[activeSheetIdx] = updatedSheet;
      nextSheet = updatedSheet;
      return updatedSheets;
    });

    setEditsCount((c) => c + 1);
    setHasUnsavedChanges(true);
    setCurrentPage(1);
    if (nextSheet) {
      recomputeAdaptiveLd(nextSheet);
    }
    setEditingCell({ rowIdx: 0, colIdx: 0, value: '' });
  };

  // Add a new column
  const handleAddNewColumn = () => {
    if (!activeSheet || isCombinedView || !newColName.trim()) return;
    const colName = newColName.trim();
    const defaultVal = newColDefault || '';
    let nextSheet: UniversalSheet | null = null;

    setSheets((prev) => {
      const updatedSheets = [...prev];
      const curr = updatedSheets[activeSheetIdx];
      if (!curr) return prev;

      const newHeaders = [...curr.headers, colName];
      const newRows = curr.rows.map((r) => [...r, defaultVal]);
      const newColTypes = [...curr.columnTypes, 'text' as const];

      const updatedSheet: UniversalSheet = {
        ...curr,
        headers: newHeaders,
        rows: newRows,
        totalCols: newHeaders.length,
        columnTypes: newColTypes,
      };
      updatedSheets[activeSheetIdx] = updatedSheet;
      nextSheet = updatedSheet;
      return updatedSheets;
    });

    setEditsCount((c) => c + 1);
    setHasUnsavedChanges(true);
    setIsAddColModalOpen(false);
    setNewColName('');
    setNewColDefault('');
    if (nextSheet) {
      recomputeAdaptiveLd(nextSheet);
    }
  };

  // Execute column deletion
  const executeDeleteColumn = (colIdx: number) => {
    if (!activeSheet || isCombinedView || activeSheet.headers.length <= 1) return;
    let nextSheet: UniversalSheet | null = null;

    setSheets((prev) => {
      const updatedSheets = [...prev];
      const curr = updatedSheets[activeSheetIdx];
      if (!curr) return prev;

      const newHeaders = curr.headers.filter((_, idx) => idx !== colIdx);
      const newRows = curr.rows.map((r) => r.filter((_, idx) => idx !== colIdx));
      const newColTypes = curr.columnTypes.filter((_, idx) => idx !== colIdx);

      const updatedSheet: UniversalSheet = {
        ...curr,
        headers: newHeaders,
        rows: newRows,
        totalCols: newHeaders.length,
        columnTypes: newColTypes,
      };
      updatedSheets[activeSheetIdx] = updatedSheet;
      nextSheet = updatedSheet;
      return updatedSheets;
    });

    setEditsCount((c) => c + 1);
    setHasUnsavedChanges(true);
    if (nextSheet) {
      recomputeAdaptiveLd(nextSheet);
    }
  };

  // Trigger column deletion with in-app confirmation
  const handleDeleteColumn = (colIdx: number) => {
    if (!activeSheet || isCombinedView || activeSheet.headers.length <= 1) return;
    const colName = activeSheet.headers[colIdx];
    setConfirmDialog({
      isOpen: true,
      title: `Delete Column "${colName}"?`,
      description: `Are you sure you want to delete column "${colName}"? This will permanently remove this column and all its values from the current sheet.`,
      confirmText: 'Delete Column',
      variant: 'danger',
      onConfirm: () => {
        executeDeleteColumn(colIdx);
        setConfirmDialog(null);
      },
    });
  };

  // Revert all edits to initial loaded state with in-app confirmation
  const handleRevertAllEdits = () => {
    if (!initialSheetsSnapshot) return;
    setConfirmDialog({
      isOpen: true,
      title: 'Revert All Spreadsheet Edits?',
      description: `Are you sure you want to discard all ${editsCount} edit(s) and restore this spreadsheet back to its original uploaded state?`,
      confirmText: 'Revert to Original',
      variant: 'danger',
      onConfirm: () => {
        const restored = JSON.parse(JSON.stringify(initialSheetsSnapshot));
        setSheets(restored);
        setEditsCount(0);
        setEditingCell(null);
        setEditingHeader(null);
        if (restored[activeSheetIdx]) {
          recomputeAdaptiveLd(restored[activeSheetIdx]);
        }
        setConfirmDialog(null);
      },
    });
  };

  // Search & sort filtered rows for Universal Grid
  const filteredAndSortedRows = useMemo(() => {
    if (!activeSheet) return [];
    // Store original index with each row for stable edit mapping
    let result = activeSheet.rows.map((row, origIdx) => ({ row, origIdx }));

    // Filter by search query across all cells
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(({ row }) =>
        row.some((cell) => cell !== null && cell !== undefined && String(cell).toLowerCase().includes(q))
      );
    }

    // Sort if configured
    if (sortConfig !== null) {
      const { colIdx, direction } = sortConfig;
      const isNum = activeSheet.columnTypes[colIdx] === 'number';

      result.sort((a, b) => {
        const valA = a.row[colIdx] !== null && a.row[colIdx] !== undefined ? a.row[colIdx] : '';
        const valB = b.row[colIdx] !== null && b.row[colIdx] !== undefined ? b.row[colIdx] : '';

        if (isNum) {
          const numA = typeof valA === 'number' ? valA : parseFloat(String(valA).replace(/,/g, '')) || 0;
          const numB = typeof valB === 'number' ? valB : parseFloat(String(valB).replace(/,/g, '')) || 0;
          return direction === 'asc' ? numA - numB : numB - numA;
        } else {
          const strA = String(valA).toLowerCase();
          const strB = String(valB).toLowerCase();
          const cmp = strA.localeCompare(strB);
          return direction === 'asc' ? cmp : -cmp;
        }
      });
    }

    return result;
  }, [activeSheet, searchQuery, sortConfig]);

  // Paginated rows for Universal Grid
  const paginatedRows = useMemo(() => {
    if (pageSize === -1) return filteredAndSortedRows; // All
    const start = (currentPage - 1) * pageSize;
    return filteredAndSortedRows.slice(start, start + pageSize);
  }, [filteredAndSortedRows, currentPage, pageSize]);

  const totalPages = useMemo(() => {
    if (pageSize === -1 || filteredAndSortedRows.length === 0) return 1;
    return Math.ceil(filteredAndSortedRows.length / pageSize);
  }, [filteredAndSortedRows.length, pageSize]);

  // Column Statistics for Insights Tab
  const columnStatistics = useMemo(() => {
    if (!activeSheet) return [];
    return activeSheet.headers.map((header, cIdx) => {
      const values = activeSheet.rows.map((r) => r[cIdx]);
      const nonNull = values.filter((v) => v !== null && v !== undefined && String(v).trim().length > 0);
      const fillRate = activeSheet.rows.length > 0 ? (nonNull.length / activeSheet.rows.length) * 100 : 0;

      const distinctSet = new Set(nonNull.map((v) => String(v).trim()));
      const type = activeSheet.columnTypes[cIdx] || 'text';

      // Sample values
      const sampleValues = Array.from(distinctSet).slice(0, 5);

      let sum: number | null = null;
      let avg: number | null = null;
      let min: number | null = null;
      let max: number | null = null;

      if (type === 'number' && nonNull.length > 0) {
        const numVals = nonNull
          .map((v) => (typeof v === 'number' ? v : parseFloat(String(v).replace(/,/g, ''))))
          .filter((n) => !isNaN(n));
        if (numVals.length > 0) {
          sum = numVals.reduce((acc, n) => acc + n, 0);
          avg = sum / numVals.length;
          min = Math.min(...numVals);
          max = Math.max(...numVals);
        }
      }

      return {
        colIdx: cIdx,
        header,
        type,
        fillRate,
        nonNullCount: nonNull.length,
        totalRows: activeSheet.rows.length,
        distinctCount: distinctSet.size,
        sampleValues,
        sum,
        avg,
        min,
        max,
      };
    });
  }, [activeSheet]);

  // Handle Sort toggle
  const handleToggleSort = (colIdx: number) => {
    setSortConfig((prev) => {
      if (!prev || prev.colIdx !== colIdx) {
        return { colIdx, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { colIdx, direction: 'desc' };
      }
      return null;
    });
  };

  // Handle Column Visibility
  const toggleColVisibility = (cIdx: number) => {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(cIdx)) {
        next.delete(cIdx);
      } else {
        next.add(cIdx);
      }
      return next;
    });
  };

  // Reset Hub Panel
  const handleClearPanel = () => {
    setFileName('');
    setFileType('');
    setRawTextContent('');
    setSheets([]);
    setInitialSheetsSnapshot(null);
    setActiveSheetIdx(0);
    setIsCombinedView(false);
    setParseResult(null);
    setManualColumnOverrides({});
    setManualHeaderRow(undefined);
    setInPanelSuccessMessage(null);
    setSaveErrorMsg(null);
    setHasUnsavedChanges(false);
    setSearchQuery('');
    setSortConfig(null);
    setCurrentPage(1);
    setHiddenCols(new Set());
    setEditsCount(0);
    setEditingCell(null);
    setEditingHeader(null);
  };

  // Load Built-in Samples
  const handleLoadSample = (type: 'matrix' | 'rearranged' | 'minimal' | 'standard') => {
    let sample = '';
    let name = '';
    if (type === 'matrix') {
      sample = generateDaAtiMatrixCsvTemplate();
      name = 'DA_ATI_MultiYear_Matrix_Sample.csv';
    } else if (type === 'rearranged') {
      sample = generateRearrangedColumnsCsvTemplate();
      name = 'Custom_Rearranged_Columns_Sample.csv';
    } else if (type === 'minimal') {
      sample = generateMinimalRosterCsvTemplate();
      name = 'Minimal_3Column_Roster_Sample.csv';
    } else {
      sample = generateSampleCsvTemplate();
      name = 'Standard_Tabular_Sample.csv';
    }
    setManualColumnOverrides({});
    setManualHeaderRow(undefined);
    handleProcessText(sample, name);
  };

  // Paste Text Handler
  const handleProcessPastedText = () => {
    if (!pastedText.trim()) return;
    setManualColumnOverrides({});
    setManualHeaderRow(undefined);
    handleProcessText(pastedText, 'Pasted_Data_Batch.csv');
    setIsPasteModalOpen(false);
    setPastedText('');
  };

  // Handle Manual Mapping Updates
  const handleUpdateMapping = (field: string, colIndex: number) => {
    const updated = { ...manualColumnOverrides, [field]: colIndex };
    setManualColumnOverrides(updated);
    if (rawTextContent) {
      const res = parseAdaptiveCsv(rawTextContent, updated, manualHeaderRow);
      setParseResult(res);
    }
  };

  // Save Imported CSV / Hub Edits to Live Database & Viewer Portal
  const handleExecuteSyncToDatabase = async () => {
    if (!parseResult || parseResult.records.length === 0 || isSavingToDb) return;
    const syncFn = onSyncToDatabase || onImportRecords;
    setIsSavingToDb(true);
    setSaveErrorMsg(null);
    try {
      if (syncFn) {
        const ok = await syncFn(parseResult.records, syncAsReplace);
        if (ok === false) {
          setSaveErrorMsg('Failed to save to cloud database. Please ensure you are signed in as Super Admin.');
          setIsSavingToDb(false);
          return;
        }
      }
      setShowConfirmSync(false);
      setHasUnsavedChanges(false);
      setInPanelSuccessMessage({
        count: parseResult.records.length,
        replaced: syncAsReplace,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } catch {
      setSaveErrorMsg('An error occurred while saving CSV records.');
    } finally {
      setIsSavingToDb(false);
    }
  };

  // EXPORT 1: Organized Excel (.xlsx) with DA-ATI branding, auto-widths, auto-filter, and summary
  const handleExportOrganizedExcel = (exportAllSheets = false) => {
    if (sheets.length === 0 && !activeSheet) return;

    let sheetsToExport: UniversalSheetExportData[];

    if (exportAllSheets && sheets.length > 1) {
      sheetsToExport = sheets.map((s) => ({
        sheetName: s.name,
        headers: s.headers,
        rows: s.rows,
      }));
    } else {
      sheetsToExport = [
        {
          sheetName: activeSheet?.name || 'Sheet1',
          headers: activeSheet?.headers || ['Column 1'],
          rows: activeSheet?.rows || [],
        },
      ];
    }

    const cleanBaseName = fileName.replace(/\.[^/.]+$/, '') || 'Universal_Data';
    const targetSuffix = exportAllSheets ? 'All_Sheets' : activeSheet?.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'Sheet';
    const finalFilename = `DA_ATI_Organized_${cleanBaseName}_${targetSuffix}_${new Date().toISOString().split('T')[0]}.xlsx`;

    exportUniversalSheetOrganized({
      filename: `${cleanBaseName}_${targetSuffix}`,
      sheets: sheetsToExport,
    });

    setExportFeedback({
      format: 'Excel Workbook (.xlsx)',
      filename: finalFilename,
      sheetsCount: sheetsToExport.length,
      rowsCount: sheetsToExport.reduce((acc, s) => acc + s.rows.length, 0),
      colsCount: sheetsToExport[0]?.headers.length || 0,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    });
  };

  // EXPORT 2: Organized CSV
  const handleExportOrganizedCsv = () => {
    if (!activeSheet) return;
    const cleanBase = fileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'Data';
    const finalFilename = `DA_ATI_Organized_${cleanBase}_${activeSheet.name}_${new Date().toISOString().split('T')[0]}.csv`;

    exportUniversalSheetCsv(
      `${cleanBase}_${activeSheet.name}`,
      activeSheet.headers,
      activeSheet.rows
    );

    setExportFeedback({
      format: 'Clean CSV (.csv)',
      filename: finalFilename,
      sheetsCount: 1,
      rowsCount: activeSheet.rows.length,
      colsCount: activeSheet.headers.length,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    });
  };

  // EXPORT 3: DA-ATI Matrix CSV
  const handleExportMatrixCsv = () => {
    if (!parseResult || parseResult.records.length === 0) return;
    const baseName = fileName ? fileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') : 'Records';
    const finalFilename = `DA_ATI_Matrix_${baseName}_${new Date().toISOString().split('T')[0]}.csv`;

    exportMultiYearMatrixCsv(parseResult.records, `Adapted_Matrix_${baseName}`);

    setExportFeedback({
      format: 'DA-ATI Matrix CSV',
      filename: finalFilename,
      sheetsCount: 1,
      rowsCount: parseResult.records.length,
      colsCount: 8,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    });
  };


  return (
    <div id="universal-csv-hub" className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner / Mission Header */}
      <div className="bg-gradient-to-r from-[#071911] via-[#0d281e] to-[#0a2118] text-white p-6 sm:p-7 rounded-2xl shadow-xl border border-[#c5a059]/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-[radial-gradient(ellipse_at_top_right,rgba(197,160,89,0.25),transparent_70%)] pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#c5a059]/20 border border-[#c5a059]/40 text-[#dfb76c] text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Universal CSV & Excel Studio • Fully Editable & Isolated Ingestion</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold font-classic text-[#fcf9ee] tracking-tight">
              Universal CSV & Excel Hub
            </h1>
            <p className="text-stone-300 text-xs sm:text-sm leading-relaxed">
              Upload any spreadsheet: <strong>multi-sheet Excel workbooks (.xlsx, .xls)</strong>, custom CSVs, or TSVs.
              Everything is <strong>fully editable directly in this panel</strong>: click any cell to edit inline, add/delete rows & columns,
              rename headers, and export organized spreadsheets. All changes remain safely inside this isolated Hub.
            </p>
          </div>

          {/* Current System Telemetry */}
          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            <div className="bg-white/10 backdrop-blur-xs px-4 py-2.5 rounded-xl border border-white/15 text-center">
              <span className="text-[11px] text-stone-300 block">System Database</span>
              <span className="text-xl font-bold text-[#dfb76c] font-classic">
                {currentRecords.length}
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-xs px-4 py-2.5 rounded-xl border border-white/15 text-center">
              <span className="text-[11px] text-stone-300 block">Hub Edit Status</span>
              <span className="text-xs font-bold text-emerald-400 block mt-1">
                {editsCount > 0 ? `⚡ ${editsCount} Edits Made` : 'Pristine / Unmodified'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Persistent Success Banner when Synced */}
      {inPanelSuccessMessage && (
        <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-400 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in slide-in-from-top-2">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-emerald-950 font-classic text-sm">
                Saved &amp; {inPanelSuccessMessage.replaced ? 'replaced database with' : 'merged'}{' '}
                {inPanelSuccessMessage.count} records!
              </h4>
              <p className="text-xs text-emerald-800">
                Saved to Central Database &amp; Firestore at {inPanelSuccessMessage.timestamp}. The Viewer&apos;s Only directory is now updated.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {onNavigateToDashboard && (
              <button
                onClick={onNavigateToDashboard}
                className="px-3.5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
              >
                Go to Dashboard →
              </button>
            )}
            <button
              onClick={() => setInPanelSuccessMessage(null)}
              className="text-stone-400 hover:text-stone-600 p-1.5"
              title="Dismiss"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Organized Export Confirmation Banner with Proper & Clean Spacing */}
      {exportFeedback && (
        <div className="p-5 sm:p-6 bg-gradient-to-r from-emerald-50 via-teal-50/80 to-amber-50/60 border-2 border-emerald-500/40 rounded-2xl shadow-sm space-y-4 animate-in slide-in-from-top-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center space-x-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#0d281e] text-[#dfb76c] flex items-center justify-center shrink-0 shadow-md border border-[#c5a059]/40">
                <FileSpreadsheet className="w-6 h-6 text-[#dfb76c]" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2 flex-wrap">
                  <h4 className="font-classic font-bold text-base text-[#0d281e]">
                    Export Successful & Formatted
                  </h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0d281e] text-[#dfb76c] text-[11px] font-bold shadow-2xs">
                    {exportFeedback.format}
                  </span>
                </div>
                <p className="text-xs text-stone-600 font-mono font-medium">
                  {exportFeedback.filename}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setExportFeedback(null)}
              className="text-stone-400 hover:text-stone-700 text-xs px-2.5 py-1.5 rounded-lg hover:bg-stone-200/50 transition-colors self-end sm:self-center cursor-pointer font-medium"
            >
              Dismiss ✕
            </button>
          </div>

          {/* Metrics summary cards with generous grid spacing */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white/90 p-3 rounded-xl border border-stone-200 shadow-2xs space-y-0.5">
              <span className="text-[10px] text-stone-500 block uppercase font-bold tracking-wider">Total Records</span>
              <span className="font-bold text-[#0d281e] font-classic text-base">{exportFeedback.rowsCount.toLocaleString()}</span>
            </div>
            <div className="bg-white/90 p-3 rounded-xl border border-stone-200 shadow-2xs space-y-0.5">
              <span className="text-[10px] text-stone-500 block uppercase font-bold tracking-wider">Columns</span>
              <span className="font-bold text-[#0d281e] font-classic text-base">{exportFeedback.colsCount} Cols</span>
            </div>
            <div className="bg-white/90 p-3 rounded-xl border border-stone-200 shadow-2xs space-y-0.5">
              <span className="text-[10px] text-stone-500 block uppercase font-bold tracking-wider">Sheets</span>
              <span className="font-bold text-[#0d281e] font-classic text-base">{exportFeedback.sheetsCount} {exportFeedback.sheetsCount === 1 ? 'Sheet' : 'Sheets'}</span>
            </div>
            <div className="bg-white/90 p-3 rounded-xl border border-stone-200 shadow-2xs space-y-0.5">
              <span className="text-[10px] text-stone-500 block uppercase font-bold tracking-wider">Export Time</span>
              <span className="font-bold text-stone-700 font-mono text-xs">{exportFeedback.timestamp}</span>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-[11px] text-stone-600 bg-white/60 p-2.5 rounded-xl border border-stone-200/60">
            <Sparkles className="w-4 h-4 text-[#c5a059] shrink-0" />
            <span>
              <strong>Organized Layout Verified:</strong> DA-ATI executive title banner, auto-fitted column widths, row padding, accounting totals with double underlines, and active AutoFilter enabled.
            </span>
          </div>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.tsv,.txt,.xlsx,.xls"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFileUpload(e.target.files[0]);
          }
          if (fileInputRef.current) fileInputRef.current.value = '';
        }}
        className="hidden"
      />

      {/* Upload Zone & Quick Sample Triggers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Drag & Drop Upload Card */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
              handleFileUpload(e.dataTransfer.files[0]);
            }
          }}
          className={`lg:col-span-2 p-6 sm:p-8 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center text-center cursor-pointer ${
            isDragging
              ? 'border-[#c5a059] bg-[#faf6ea]'
              : 'border-stone-300 hover:border-[#c5a059] bg-white hover:bg-[#fdfcf9]'
          }`}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="w-14 h-14 rounded-2xl bg-[#0d281e]/10 border border-[#0d281e]/20 text-[#0d281e] flex items-center justify-center mb-3.5 shadow-xs">
            <Upload className="w-7 h-7 text-[#0d281e]" />
          </div>
          <h3 className="font-bold text-base text-slate-900 font-classic mb-1">
            Drop your CSV, TSV, or Excel (.xlsx/.xls) file here, or click to browse
          </h3>
          <p className="text-xs text-stone-500 max-w-md mb-4">
            Adapts to ANY spreadsheet. Once imported, you can <strong>edit cells, add rows, rename columns</strong>, and export without modifying the live database.
          </p>
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-stone-100 border border-stone-200 rounded-full text-[11px] text-stone-600 font-medium">
              <span>Supports .xlsx, .xls, .csv, .tsv, .txt</span>
              <span>•</span>
              <span>Live In-Place Editing</span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPasteModalOpen(true);
              }}
              className="inline-flex items-center space-x-1 px-3 py-1 bg-[#fbf5e6] hover:bg-[#faeed0] text-[#0d281e] border border-[#c5a059]/50 rounded-full text-[11px] font-bold transition-colors cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-[#8d6910]" />
              <span>Paste Raw CSV / Text</span>
            </button>
          </div>
        </div>

        {/* Quick Test Sample Formats */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-xs uppercase tracking-wider text-[#0d281e] font-classic flex items-center gap-1.5 mb-1">
              <Layers className="w-3.5 h-3.5 text-[#c5a059]" />
              <span>Instant Test Formats</span>
            </h3>
            <p className="text-xs text-stone-500 mb-2">
              Load and test editing directly on standard agricultural structures:
            </p>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => handleLoadSample('matrix')}
              className="w-full text-left p-2.5 rounded-xl border border-stone-200 hover:border-[#c5a059] hover:bg-[#fbf7ed] transition-colors flex items-center justify-between text-xs group cursor-pointer"
            >
              <div>
                <span className="font-semibold text-slate-800 block group-hover:text-[#0d281e]">
                  DA-ATI Multi-Year Matrix
                </span>
                <span className="text-[10px] text-stone-400">
                  2024-2026 horizontal multi-column matrix
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#0d281e]" />
            </button>

            <button
              type="button"
              onClick={() => handleLoadSample('rearranged')}
              className="w-full text-left p-2.5 rounded-xl border border-stone-200 hover:border-[#c5a059] hover:bg-[#fbf7ed] transition-colors flex items-center justify-between text-xs group cursor-pointer"
            >
              <div>
                <span className="font-semibold text-slate-800 block group-hover:text-[#0d281e]">
                  Rearranged Custom Columns
                </span>
                <span className="text-[10px] text-stone-400">
                  Custom headers & arbitrary column sequence
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#0d281e]" />
            </button>

            <button
              type="button"
              onClick={() => handleLoadSample('minimal')}
              className="w-full text-left p-2.5 rounded-xl border border-stone-200 hover:border-[#c5a059] hover:bg-[#fbf7ed] transition-colors flex items-center justify-between text-xs group cursor-pointer"
            >
              <div>
                <span className="font-semibold text-slate-800 block group-hover:text-[#0d281e]">
                  Minimal 3-Column Roster
                </span>
                <span className="text-[10px] text-stone-400">
                  Staff, Course, and Hours only
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#0d281e]" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Processed Inspection & Editing Workspace */}
      {activeSheet && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-md overflow-hidden space-y-6 p-6">
          {/* Diagnostic & Sheet Header Bar */}
          <div className="p-4 sm:p-5 bg-[#faf7ed] border border-[#c5a059]/40 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2 flex-wrap gap-1">
                <span className="px-2.5 py-0.5 rounded-md bg-[#0d281e] text-[#dfb76c] text-[11px] font-bold uppercase tracking-wider">
                  {fileType ? fileType.toUpperCase() : 'SPREADSHEET'}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-700" />
                  <span>Panel-Isolated</span>
                </span>
                <span className="text-xs text-stone-600 font-mono">
                  {sheets.length} Sheet(s) Detected
                </span>
                <span className="text-xs text-stone-400">•</span>
                <span className="text-xs text-stone-600">
                  Current Sheet: <strong>{activeSheet.name}</strong>
                </span>
                {hasUnsavedChanges && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                    Unsaved CSV Changes
                  </span>
                )}
                {editsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                    {editsCount} Edits Active
                  </span>
                )}
              </div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-slate-900 font-classic truncate">
                  File: {fileName || 'Uploaded Tabular Data'}
                </h2>
                <button
                  type="button"
                  onClick={handleClearPanel}
                  className="text-[11px] text-stone-500 hover:text-rose-600 underline font-medium cursor-pointer shrink-0 ml-2"
                  title="Clear uploaded file from this hub panel"
                >
                  Clear Panel
                </button>
              </div>
            </div>

            {/* Ingestion Stats & Save Action */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="text-right">
                <span className="text-lg font-bold text-[#0d281e] font-classic block">
                  {activeSheet.totalRows} Rows • {activeSheet.totalCols} Columns
                </span>
                <span className="text-[11px] text-stone-500">
                  Header Row: #{activeSheet.headerRowIndex + 1} · {parseResult?.records.length || 0} Mapped Records
                </span>
              </div>

              {/* Primary Save Imported CSV Button */}
              {isSuperAdmin ? (
                <div className="flex items-center space-x-2">
                  <button
                    id="hub-save-imported-csv-btn"
                    onClick={() => {
                      setSaveErrorMsg(null);
                      setShowConfirmSync(true);
                    }}
                    disabled={!parseResult || parseResult.records.length === 0 || isSavingToDb}
                    className="px-4 py-2.5 rounded-xl bg-[#0d281e] hover:bg-[#143a2c] text-[#dfb76c] border border-[#c5a059]/60 font-bold text-xs transition-colors flex items-center space-x-2 shadow-sm cursor-pointer disabled:opacity-50"
                    title="Save imported CSV records to Central Database and update the Viewer's Only portal"
                  >
                    <Save className="w-4 h-4 text-[#dfb76c]" />
                    <span>{isSavingToDb ? 'Saving...' : 'Save Imported CSV'}</span>
                  </button>
                </div>
              ) : (
                <div className="px-3 py-1.5 rounded-xl bg-stone-100 border border-stone-200 text-stone-500 text-xs italic">
                  Isolated Sandbox (Save restricted to HR Super Admin)
                </div>
              )}
            </div>
          </div>

          {/* Multi-Sheet Tab Navigation (If multiple sheets detected) */}
          {sheets.length > 1 && (
            <div className="p-3 bg-stone-100/80 border border-stone-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
                <div className="flex items-center space-x-1.5 text-[#0d281e]">
                  <FileSpreadsheet className="w-4 h-4 text-[#0d281e]" />
                  <span>Workbook Sheets ({sheets.length}):</span>
                </div>
                <span className="text-[11px] text-stone-500">
                  Click any sheet to adapt, view, and edit its contents
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {sheets.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectSheet(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center space-x-1.5 shadow-2xs ${
                      !isCombinedView && activeSheetIdx === idx
                        ? 'bg-[#0d281e] text-[#dfb76c] ring-2 ring-[#c5a059]'
                        : 'bg-white text-stone-700 hover:bg-stone-50 border border-stone-200'
                    }`}
                  >
                    <span>📄</span>
                    <span className="font-classic">{s.name}</span>
                    <span className="text-[10px] opacity-75 font-mono">
                      ({s.totalRows}r, {s.totalCols}c)
                    </span>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setIsCombinedView(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 shadow-xs ${
                    isCombinedView
                      ? 'bg-[#8d6910] text-white ring-2 ring-[#dfb76c]'
                      : 'bg-stone-200 text-[#0d281e] hover:bg-stone-300 border border-stone-300'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-[#8d6910]" />
                  <span>Combine All {sheets.length} Sheets</span>
                </button>
              </div>
            </div>
          )}

          {/* Navigation Sub-Tabs & Export Controls */}
          <div className="flex items-center justify-between border-b border-stone-200 pb-3 flex-wrap gap-3">
            {/* View Mode Switcher */}
            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
              {/* Tab 1: All Sheet Data (Universal Grid) */}
              <button
                type="button"
                onClick={() => setActiveTab('all-data')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center space-x-1.5 ${
                  activeTab === 'all-data'
                    ? 'bg-[#0d281e] text-[#dfb76c]'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                <Table className="w-3.5 h-3.5" />
                <span>All Sheet Data ({activeSheet.totalRows} Rows, {activeSheet.totalCols} Cols)</span>
              </button>

              {/* Tab 2: Adapted L&D Matrix View */}
              <button
                type="button"
                onClick={() => setActiveTab('adapted-ld')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center space-x-1.5 ${
                  activeTab === 'adapted-ld'
                    ? 'bg-[#0d281e] text-[#dfb76c]'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                <Sprout className="w-3.5 h-3.5" />
                <span>Adapted L&D Matrix ({parseResult?.records.length || 0})</span>
              </button>

              {/* Tab 3: Column Stats & Insights */}
              <button
                type="button"
                onClick={() => setActiveTab('column-stats')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center space-x-1.5 ${
                  activeTab === 'column-stats'
                    ? 'bg-[#0d281e] text-[#dfb76c]'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Column Inventory & Stats</span>
              </button>

              {/* Tab 4: Raw Inspector */}
              <button
                type="button"
                onClick={() => setActiveTab('raw-inspector')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center space-x-1.5 ${
                  activeTab === 'raw-inspector'
                    ? 'bg-[#0d281e] text-[#dfb76c]'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                <Code className="w-3.5 h-3.5" />
                <span>Raw Rows</span>
              </button>
            </div>

            {/* Quick Export Tools for Ingested Sheet */}
            <div className="flex items-center space-x-2 flex-wrap gap-y-1.5">
              {sheets.length > 1 ? (
                <div className="inline-flex rounded-lg shadow-xs overflow-hidden border border-[#143a2c]">
                  <button
                    type="button"
                    onClick={() => handleExportOrganizedExcel(false)}
                    className="px-2.5 py-1.5 text-xs text-white bg-[#0d281e] hover:bg-[#143a2c] transition-colors flex items-center space-x-1 cursor-pointer font-semibold"
                    title="Export currently active sheet formatted as clean Excel (.xlsx)"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#dfb76c]" />
                    <span>Export Active Sheet (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportOrganizedExcel(true)}
                    className="px-2.5 py-1.5 text-xs text-[#dfb76c] bg-[#071911] hover:bg-[#0d281e] border-l border-[#143a2c] transition-colors flex items-center space-x-1 cursor-pointer font-bold"
                    title="Export all sheets in workbook with executive cover summary tab"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#dfb76c]" />
                    <span>All Sheets ({sheets.length})</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleExportOrganizedExcel(false)}
                  className="px-3 py-1.5 text-xs text-white bg-[#0d281e] hover:bg-[#143a2c] rounded-lg transition-colors flex items-center space-x-1.5 cursor-pointer font-semibold shadow-xs"
                  title="Download formatted Excel workbook (.xlsx) with DA-ATI branding, auto-widths, auto-filters and summary tab"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#dfb76c]" />
                  <span>Export Organized Excel (.xlsx)</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleExportOrganizedCsv}
                className="px-2.5 py-1.5 text-xs text-stone-700 hover:text-slate-900 border border-stone-300 rounded-lg bg-white hover:bg-stone-50 transition-colors flex items-center space-x-1 cursor-pointer font-semibold shadow-2xs"
                title="Download current sheet as organized CSV with UTF-8 BOM"
              >
                <Download className="w-3.5 h-3.5 text-[#c5a059]" />
                <span>Export Clean CSV</span>
              </button>

              {parseResult && parseResult.records.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportMatrixCsv}
                  className="px-2.5 py-1.5 text-xs text-[#0d281e] hover:text-black border border-[#c5a059]/40 rounded-lg bg-[#faf6ea] hover:bg-[#f5edd2] transition-colors flex items-center space-x-1 cursor-pointer font-semibold shadow-2xs"
                  title="Export mapped records as official DA-ATI Multi-Year Matrix layout"
                >
                  <Table className="w-3.5 h-3.5 text-[#8d6910]" />
                  <span>DA-ATI Matrix</span>
                </button>
              )}
            </div>
          </div>

          {/* TAB 1: Universal Sheet Data Explorer (Shows ALL Columns and ALL Rows + EDITING SUITE) */}
          {activeTab === 'all-data' && (
            <div className="space-y-4">
              {/* Editing Controls & Action Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-stone-50 p-3 rounded-xl border border-stone-200">
                {/* Search input */}
                <div className="flex items-center space-x-2 flex-1 max-w-sm">
                  <div className="relative w-full">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search across all columns and rows..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-stone-300 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-1 focus:ring-[#c5a059]"
                    />
                  </div>
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-stone-400 hover:text-stone-600 text-xs cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Edit Suite Action Buttons (Super Admin Only) */}
                <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                  {isSuperAdmin && (
                    <>
                      {/* Edit Mode Toggle Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditMode(!isEditMode);
                          setEditingCell(null);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer shadow-2xs ${
                          isEditMode
                            ? 'bg-amber-100 text-amber-900 border border-amber-300 ring-1 ring-amber-400'
                            : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-300'
                        }`}
                        title="Toggle click-to-edit for any cell in the table"
                      >
                        <Pencil className="w-3.5 h-3.5 text-[#c5a059]" />
                        <span>{isEditMode ? 'Edit Mode: ON' : 'Enable Edit Mode'}</span>
                      </button>

                      {/* Add New Row Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setNewRowDraft({});
                          setIsAddRowModalOpen(true);
                        }}
                        disabled={isCombinedView}
                        className="px-3 py-1.5 bg-[#0d281e] text-white hover:bg-[#153e2e] disabled:opacity-50 rounded-lg text-xs font-semibold flex items-center space-x-1.5 cursor-pointer shadow-xs transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#dfb76c]" />
                        <span>Add Row</span>
                      </button>

                      {/* Insert Blank Row Quick Action */}
                      <button
                        type="button"
                        onClick={handleInsertBlankRow}
                        disabled={isCombinedView}
                        className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 disabled:opacity-50 rounded-lg text-xs font-semibold flex items-center space-x-1 cursor-pointer transition-colors"
                        title="Insert a blank row at top and start typing directly"
                      >
                        <Plus className="w-3.5 h-3.5 text-stone-500" />
                        <span>Insert Blank</span>
                      </button>

                      {/* Add New Column Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setNewColName('');
                          setNewColDefault('');
                          setIsAddColModalOpen(true);
                        }}
                        className="px-3 py-1.5 bg-white border border-stone-300 hover:bg-stone-50 rounded-lg text-xs font-semibold text-stone-700 flex items-center space-x-1.5 cursor-pointer shadow-2xs transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#8d6910]" />
                        <span>Add Column</span>
                      </button>

                      {/* Revert Edits Button */}
                      {editsCount > 0 && (
                        <button
                          type="button"
                          onClick={handleRevertAllEdits}
                          className="px-2.5 py-1.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-lg text-xs font-semibold text-rose-700 flex items-center space-x-1 cursor-pointer transition-colors"
                          title="Undo all modifications made to this spreadsheet"
                        >
                          <RotateCcw className="w-3 h-3 text-rose-600" />
                          <span>Revert All</span>
                        </button>
                      )}

                      {/* Quick Save CSV Button in Toolbar */}
                      <button
                        type="button"
                        onClick={() => {
                          setSaveErrorMsg(null);
                          setShowConfirmSync(true);
                        }}
                        disabled={!parseResult || parseResult.records.length === 0 || isSavingToDb}
                        className="px-3 py-1.5 bg-[#dfb76c] hover:bg-[#e8c680] text-[#071710] disabled:opacity-50 rounded-lg text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs transition-colors"
                        title="Save this CSV dataset to Central Database and update the Viewer's Only page"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save CSV</span>
                      </button>
                    </>
                  )}

                  {/* Columns Selector Button */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowColSelector(!showColSelector)}
                      className="px-2.5 py-1.5 bg-white border border-stone-300 hover:bg-stone-50 rounded-lg text-xs font-semibold text-stone-700 flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                    >
                      <Columns className="w-3.5 h-3.5 text-stone-500" />
                      <span>Cols ({activeSheet.headers.length - hiddenCols.size}/{activeSheet.headers.length})</span>
                    </button>

                    {showColSelector && (
                      <div className="absolute right-0 top-full mt-1.5 z-20 w-64 bg-white border border-stone-300 rounded-xl shadow-xl p-3 max-h-72 overflow-y-auto space-y-1.5 animate-in fade-in">
                        <div className="flex items-center justify-between border-b pb-1.5 text-[11px] font-bold text-stone-700">
                          <span>Visible Columns</span>
                          <button
                            onClick={() => setHiddenCols(new Set())}
                            className="text-[#0d281e] hover:underline"
                          >
                            Show All
                          </button>
                        </div>
                        {activeSheet.headers.map((h, cIdx) => (
                          <label
                            key={cIdx}
                            className="flex items-center space-x-2 text-xs text-stone-700 hover:bg-stone-50 p-1 rounded cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={!hiddenCols.has(cIdx)}
                              onChange={() => toggleColVisibility(cIdx)}
                              className="rounded text-[#0d281e] focus:ring-[#c5a059]"
                            />
                            <span className="truncate max-w-[190px]">{h}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Page Size Selector */}
                  <div className="flex items-center space-x-1 text-xs text-stone-600">
                    <span>Show:</span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(parseInt(e.target.value, 10));
                        setCurrentPage(1);
                      }}
                      className="px-2 py-1 bg-white border border-stone-300 rounded-md text-xs font-semibold text-stone-700 focus:outline-hidden focus:ring-1 focus:ring-[#c5a059]"
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                      <option value={250}>250</option>
                      <option value={-1}>All ({filteredAndSortedRows.length})</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Editing Affordance Helper Banner */}
              {isSuperAdmin && isEditMode && (
                <div className="px-3.5 py-2 bg-amber-50/80 border border-amber-200 rounded-lg flex items-center justify-between text-xs text-amber-900 animate-in fade-in">
                  <div className="flex items-center space-x-2">
                    <Pencil className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>
                      <strong>Editable Spreadsheet Mode Active:</strong> Click directly into any cell to edit it inline (press <strong>Enter</strong> or click outside to save). Click the <strong>pencil icon</strong> on any column header to rename it, or use the <strong>Actions</strong> column to edit or delete rows.
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-amber-800 shrink-0 ml-2">
                    {editsCount} edit(s) made
                  </span>
                </div>
              )}

              {/* The Universal Editable Data Grid Table */}
              <div className="border border-stone-200 rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#0d281e] text-white font-classic sticky top-0 z-10 shadow-xs">
                      <tr>
                        <th className="py-2.5 px-3 text-center w-12 border-r border-[#143a2c]">#</th>
                        {/* Row Actions header (Super Admin Only) */}
                        {isSuperAdmin && (
                          <th className="py-2.5 px-2.5 text-center w-24 border-r border-[#143a2c] whitespace-nowrap">
                            Actions
                          </th>
                        )}

                        {/* Column Headers with Edit / Rename Capability */}
                        {activeSheet.headers.map((h, cIdx) => {
                          if (hiddenCols.has(cIdx)) return null;
                          const isSorted = sortConfig?.colIdx === cIdx;
                          const colType = activeSheet.columnTypes[cIdx];
                          const isRenaming = editingHeader?.colIdx === cIdx;

                          return (
                            <th
                              key={cIdx}
                              className="py-2.5 px-3 border-r border-[#143a2c] whitespace-nowrap select-none group"
                            >
                              {isRenaming ? (
                                <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                                  <input
                                    type="text"
                                    value={editingHeader.name}
                                    onChange={(e) =>
                                      setEditingHeader({ colIdx: cIdx, name: e.target.value })
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleSaveHeaderRename(cIdx, editingHeader.name);
                                      if (e.key === 'Escape') setEditingHeader(null);
                                    }}
                                    className="px-1.5 py-0.5 text-xs text-slate-900 bg-white rounded font-bold border-2 border-[#dfb76c] focus:outline-hidden"
                                    autoFocus
                                  />
                                  <button
                                    onClick={() => handleSaveHeaderRename(cIdx, editingHeader.name)}
                                    className="p-1 text-emerald-400 hover:text-white"
                                    title="Save Rename"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setEditingHeader(null)}
                                    className="p-1 text-stone-400 hover:text-white"
                                    title="Cancel"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between space-x-2">
                                  <div
                                    onClick={() => handleToggleSort(cIdx)}
                                    className="flex items-center space-x-1.5 cursor-pointer hover:text-[#dfb76c] transition-colors"
                                  >
                                    <span className="font-bold tracking-wide">{h}</span>
                                    {colType === 'number' && (
                                      <span className="text-[9px] px-1 py-0.2 bg-[#dfb76c]/20 text-[#dfb76c] rounded font-mono">
                                        123
                                      </span>
                                    )}
                                    {colType === 'date' && (
                                      <span className="text-[9px] px-1 py-0.2 bg-emerald-400/20 text-emerald-300 rounded font-mono">
                                        📅
                                      </span>
                                    )}
                                    {isSorted ? (
                                      sortConfig.direction === 'asc' ? (
                                        <ArrowUp className="w-3 h-3 text-[#dfb76c]" />
                                      ) : (
                                        <ArrowDown className="w-3 h-3 text-[#dfb76c]" />
                                      )
                                    ) : (
                                      <ArrowUpDown className="w-2.5 h-2.5 text-stone-400 opacity-60" />
                                    )}
                                  </div>

                                  {/* Rename & Column Delete Trigger (Super Admin Only) */}
                                  {isSuperAdmin && (
                                    <div className="flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setEditingHeader({ colIdx: cIdx, name: h });
                                        }}
                                        className="p-1 text-stone-300 hover:text-[#dfb76c] rounded hover:bg-white/10"
                                        title="Rename Column"
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                      {activeSheet.headers.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteColumn(cIdx);
                                          }}
                                          className="p-1 text-stone-400 hover:text-rose-400 rounded hover:bg-white/10"
                                          title="Delete Column"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 bg-white">
                      {paginatedRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={activeSheet.headers.length + 2}
                            className="py-12 text-center text-stone-400"
                          >
                            No matching rows found in this sheet.
                          </td>
                        </tr>
                      ) : (
                        paginatedRows.map(({ row, origIdx }, rIdx) => {
                          const globalRowIdx = (currentPage - 1) * (pageSize === -1 ? 0 : pageSize) + rIdx + 1;
                          const isEven = rIdx % 2 === 0;

                          return (
                            <tr
                              key={origIdx}
                              className={`transition-colors ${isEven ? 'bg-white' : 'bg-[#faf8f3]'} hover:bg-[#f6f2e8] group`}
                            >
                              {/* Row number */}
                              <td className="py-2 px-3 text-center text-stone-400 font-mono text-[11px] border-r border-stone-200">
                                {globalRowIdx}
                              </td>

                              {/* Row Actions Column (Super Admin Only) */}
                              {isSuperAdmin && (
                                <td className="py-1 px-2 text-center border-r border-stone-200 whitespace-nowrap">
                                  <div className="flex items-center justify-center space-x-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingRowModal({ rowIdx: origIdx, data: [...row] })}
                                      className="p-1 text-stone-500 hover:text-[#0d281e] hover:bg-[#0d281e]/10 rounded cursor-pointer"
                                      title="Edit Row Details in Modal"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDuplicateRow(origIdx)}
                                      className="p-1 text-stone-500 hover:text-[#0d281e] hover:bg-[#0d281e]/10 rounded cursor-pointer"
                                      title="Duplicate Row"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteRow(origIdx)}
                                      className="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                      title="Delete Row"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </td>
                              )}

                              {/* Editable Cells */}
                              {activeSheet.headers.map((_, cIdx) => {
                                if (hiddenCols.has(cIdx)) return null;
                                const cell = row[cIdx];
                                const isNum = activeSheet.columnTypes[cIdx] === 'number';
                                const isDate = activeSheet.columnTypes[cIdx] === 'date';
                                const cellStr = cell !== null && cell !== undefined ? String(cell) : '';
                                const isEditingThisCell =
                                  isSuperAdmin && editingCell?.rowIdx === origIdx && editingCell?.colIdx === cIdx;

                                return (
                                  <td
                                    key={cIdx}
                                    onClick={() => {
                                      if (isSuperAdmin && isEditMode && !isEditingThisCell) {
                                        setEditingCell({
                                          rowIdx: origIdx,
                                          colIdx: cIdx,
                                          value: cellStr,
                                        });
                                      }
                                    }}
                                    className={`py-2 px-3.5 border-r border-stone-100 whitespace-nowrap max-w-xs relative ${
                                      isEditingThisCell
                                        ? 'p-0 bg-amber-50 ring-2 ring-[#c5a059] z-10'
                                        : isSuperAdmin && isEditMode
                                        ? 'cursor-text hover:bg-amber-50/60'
                                        : ''
                                    } ${
                                      isNum
                                        ? 'text-right font-mono font-semibold text-[#0d281e]'
                                        : isDate
                                        ? 'text-center font-mono text-stone-600'
                                        : 'text-left text-slate-800'
                                    }`}
                                  >
                                    {isEditingThisCell ? (
                                      <div className="flex items-center">
                                        <input
                                          ref={cellInputRef}
                                          type="text"
                                          value={editingCell.value}
                                          onChange={(e) =>
                                            setEditingCell({
                                              ...editingCell,
                                              value: e.target.value,
                                            })
                                          }
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              handleSaveCell(origIdx, cIdx, editingCell.value);
                                            } else if (e.key === 'Escape') {
                                              setEditingCell(null);
                                            } else if (e.key === 'Tab') {
                                              e.preventDefault();
                                              handleSaveCell(origIdx, cIdx, editingCell.value);
                                              const visibleCols = activeSheet.headers
                                                .map((_, i) => i)
                                                .filter((i) => !hiddenCols.has(i));
                                              const currPos = visibleCols.indexOf(cIdx);
                                              if (e.shiftKey) {
                                                if (currPos > 0) {
                                                  const prevCol = visibleCols[currPos - 1];
                                                  const prevVal = String(row[prevCol] ?? '');
                                                  setEditingCell({ rowIdx: origIdx, colIdx: prevCol, value: prevVal });
                                                }
                                              } else {
                                                if (currPos < visibleCols.length - 1) {
                                                  const nextCol = visibleCols[currPos + 1];
                                                  const nextVal = String(row[nextCol] ?? '');
                                                  setEditingCell({ rowIdx: origIdx, colIdx: nextCol, value: nextVal });
                                                } else if (origIdx < activeSheet.rows.length - 1) {
                                                  const nextCol = visibleCols[0];
                                                  const nextRow = activeSheet.rows[origIdx + 1];
                                                  const nextVal = String(nextRow?.[nextCol] ?? '');
                                                  setEditingCell({ rowIdx: origIdx + 1, colIdx: nextCol, value: nextVal });
                                                }
                                              }
                                            }
                                          }}
                                          onBlur={() => {
                                            handleSaveCell(origIdx, cIdx, editingCell.value);
                                          }}
                                          className="w-full px-2 py-1 bg-amber-50/90 text-xs text-slate-900 font-mono font-medium border-0 focus:outline-hidden"
                                        />
                                      </div>
                                    ) : (
                                      <div className="flex items-center justify-between group/cell">
                                        <span className="truncate">
                                          {cellStr || <span className="text-stone-300 italic">—</span>}
                                        </span>
                                        {isSuperAdmin && isEditMode && (
                                          <Pencil className="w-2.5 h-2.5 text-stone-300 group-hover/cell:text-[#8d6910] opacity-0 group-hover/cell:opacity-100 ml-1 shrink-0" />
                                        )}
                                      </div>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="p-3 bg-stone-50 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <span className="text-stone-600">
                      Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> (
                      {filteredAndSortedRows.length} total rows)
                    </span>
                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => setCurrentPage(1)}
                        disabled={currentPage === 1}
                        className="px-2.5 py-1 rounded border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                      >
                        First
                      </button>
                      <button
                        onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                        disabled={currentPage === 1}
                        className="px-2.5 py-1 rounded border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-40 cursor-pointer flex items-center space-x-1"
                      >
                        <ChevronLeft className="w-3 h-3" />
                        <span>Prev</span>
                      </button>

                      {/* Quick page numbers */}
                      {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
                        let pageNum = currentPage;
                        if (currentPage <= 3) pageNum = i + 1;
                        else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                        else pageNum = currentPage - 2 + i;
                        if (pageNum < 1 || pageNum > totalPages) return null;

                        return (
                          <button
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`w-7 h-7 rounded text-xs font-semibold cursor-pointer ${
                              currentPage === pageNum
                                ? 'bg-[#0d281e] text-[#dfb76c]'
                                : 'border border-stone-300 bg-white hover:bg-stone-100 text-stone-700'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}

                      <button
                        onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        className="px-2.5 py-1 rounded border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-40 cursor-pointer flex items-center space-x-1"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setCurrentPage(totalPages)}
                        disabled={currentPage === totalPages}
                        className="px-2.5 py-1 rounded border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                      >
                        Last
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Adapted L&D Matrix View (If sheet contains training data) */}
          {activeTab === 'adapted-ld' && (
            <div className="space-y-5">
              {/* Interactive Column Mapping Accordion & Header Row Selector */}
              <div className="border border-stone-200 rounded-xl p-4 bg-stone-50/70 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <Sliders className="w-4 h-4 text-[#c5a059]" />
                    <h3 className="font-bold text-xs uppercase tracking-wider text-[#0d281e] font-classic">
                      Adaptive L&D Schema Mapping (Maps Arbitrary Columns to System Standard)
                    </h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    <label className="text-[11px] font-semibold text-stone-600">
                      Header Row:
                    </label>
                    <select
                      value={manualHeaderRow ?? parseResult?.headerRowIndex ?? activeSheet.headerRowIndex}
                      onChange={(e) => {
                        const rIdx = parseInt(e.target.value, 10);
                        setManualHeaderRow(rIdx);
                        if (rawTextContent) {
                          handleProcessText(rawTextContent, fileName, manualColumnOverrides, rIdx);
                        }
                      }}
                      className="text-xs px-2 py-1 bg-white border border-stone-300 rounded-md font-semibold text-[#0d281e] focus:ring-1 focus:ring-[#c5a059]"
                    >
                      {Array.from({ length: Math.min(25, (activeSheet.raw2D?.length || 15) + 5) }).map((_, rIdx) => (
                        <option key={rIdx} value={rIdx}>
                          Row {rIdx + 1} {rIdx === (parseResult?.headerRowIndex ?? activeSheet.headerRowIndex) ? '(Detected)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {/* Employee Name */}
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Employee Name
                    </label>
                    <select
                      value={manualColumnOverrides['employeeName'] ?? -1}
                      onChange={(e) => handleUpdateMapping('employeeName', parseInt(e.target.value, 10))}
                      className="w-full text-xs px-2 py-1.5 bg-white border border-stone-300 rounded-lg focus:ring-1 focus:ring-[#c5a059]"
                    >
                      <option value={-1}>-- Auto Detect --</option>
                      {activeSheet.headers.map((h, idx) => (
                        <option key={idx} value={idx}>
                          Col {idx + 1}: {h || `Column ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Course Title */}
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Course Title
                    </label>
                    <select
                      value={manualColumnOverrides['courseTitle'] ?? -1}
                      onChange={(e) => handleUpdateMapping('courseTitle', parseInt(e.target.value, 10))}
                      className="w-full text-xs px-2 py-1.5 bg-white border border-stone-300 rounded-lg focus:ring-1 focus:ring-[#c5a059]"
                    >
                      <option value={-1}>-- Auto Detect --</option>
                      {activeSheet.headers.map((h, idx) => (
                        <option key={idx} value={idx}>
                          Col {idx + 1}: {h || `Column ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Training Hours */}
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Training Hours
                    </label>
                    <select
                      value={manualColumnOverrides['durationHours'] ?? -1}
                      onChange={(e) => handleUpdateMapping('durationHours', parseInt(e.target.value, 10))}
                      className="w-full text-xs px-2 py-1.5 bg-white border border-stone-300 rounded-lg focus:ring-1 focus:ring-[#c5a059]"
                    >
                      <option value={-1}>-- Auto Detect --</option>
                      {activeSheet.headers.map((h, idx) => (
                        <option key={idx} value={idx}>
                          Col {idx + 1}: {h || `Column ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Office / Division */}
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Division / Office
                    </label>
                    <select
                      value={manualColumnOverrides['department'] ?? -1}
                      onChange={(e) => handleUpdateMapping('department', parseInt(e.target.value, 10))}
                      className="w-full text-xs px-2 py-1.5 bg-white border border-stone-300 rounded-lg focus:ring-1 focus:ring-[#c5a059]"
                    >
                      <option value={-1}>-- Auto Detect --</option>
                      {activeSheet.headers.map((h, idx) => (
                        <option key={idx} value={idx}>
                          Col {idx + 1}: {h || `Column ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Category */}
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Commodity Pillar
                    </label>
                    <select
                      value={manualColumnOverrides['category'] ?? -1}
                      onChange={(e) => handleUpdateMapping('category', parseInt(e.target.value, 10))}
                      className="w-full text-xs px-2 py-1.5 bg-white border border-stone-300 rounded-lg focus:ring-1 focus:ring-[#c5a059]"
                    >
                      <option value={-1}>-- Auto Detect / Infer --</option>
                      {activeSheet.headers.map((h, idx) => (
                        <option key={idx} value={idx}>
                          Col {idx + 1}: {h || `Column ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Start Date */}
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Training Date
                    </label>
                    <select
                      value={manualColumnOverrides['startDate'] ?? -1}
                      onChange={(e) => handleUpdateMapping('startDate', parseInt(e.target.value, 10))}
                      className="w-full text-xs px-2 py-1.5 bg-white border border-stone-300 rounded-lg focus:ring-1 focus:ring-[#c5a059]"
                    >
                      <option value={-1}>-- Auto Detect --</option>
                      {activeSheet.headers.map((h, idx) => (
                        <option key={idx} value={idx}>
                          Col {idx + 1}: {h || `Column ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Adapted L&D Preview Table */}
              {parseResult && parseResult.records.length > 0 ? (
                <div className="overflow-x-auto border border-stone-200 rounded-xl max-h-96 overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#0d281e] text-white font-classic sticky top-0 z-10">
                      <tr>
                        <th className="py-2.5 px-3 text-center w-12">No.</th>
                        <th className="py-2.5 px-3">Personnel Full Name</th>
                        <th className="py-2.5 px-3">Division / Office</th>
                        <th className="py-2.5 px-3">Training Course Title</th>
                        <th className="py-2.5 px-3">Commodity Category</th>
                        <th className="py-2.5 px-3 text-center">Hours</th>
                        <th className="py-2.5 px-3 text-center">Dates</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {parseResult.records.map((r, idx) => (
                        <tr key={r.id || idx} className="hover:bg-stone-50 transition-colors">
                          <td className="py-2 px-3 text-center text-stone-400 font-mono">{idx + 1}</td>
                          <td className="py-2 px-3 font-semibold text-slate-900 font-classic">
                            {r.employeeName}
                          </td>
                          <td className="py-2 px-3 text-stone-600">{r.department}</td>
                          <td className="py-2 px-3 text-slate-800">{r.courseTitle}</td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 rounded-full bg-[#fbf7ed] border border-[#c5a059]/40 text-[#8d6910] text-[10px] font-semibold">
                              {r.category}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center font-bold text-[#0d281e] font-classic">
                            {r.durationHours} hrs
                          </td>
                          <td className="py-2 px-3 text-center text-stone-500 font-mono text-[11px]">
                            {r.startDate}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                r.status === 'Completed'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-stone-400 bg-stone-50 rounded-xl border border-stone-200">
                  <Sprout className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                  <p className="text-xs">
                    No recognized L&D training records were mapped from this sheet yet. Use the column mapping selectors above or view and edit all data in the <strong>All Sheet Data</strong> tab.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Column Inventory & Statistics */}
          {activeTab === 'column-stats' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#0d281e] font-classic">
                  Column Profiler & Completeness ({columnStatistics.length} Columns Detected)
                </h3>
                <span className="text-xs text-stone-500">
                  Total rows analyzed: <strong>{activeSheet.totalRows}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {columnStatistics.map((stat) => (
                  <div
                    key={stat.colIdx}
                    className="p-4 rounded-xl border border-stone-200 bg-white hover:border-[#c5a059] transition-all shadow-2xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-stone-100 text-stone-600 text-[10px] font-mono flex items-center justify-center shrink-0">
                          {stat.colIdx + 1}
                        </span>
                        <h4 className="font-bold text-xs text-slate-900 truncate" title={stat.header}>
                          {stat.header}
                        </h4>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#faf6ea] text-[#8d6910] border border-[#c5a059]/40 uppercase shrink-0">
                        {stat.type}
                      </span>
                    </div>

                    {/* Fill Rate Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-stone-600">
                        <span>Fill Rate ({stat.nonNullCount}/{stat.totalRows})</span>
                        <span className="font-semibold text-slate-800">{stat.fillRate.toFixed(1)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#c5a059] to-[#0d281e] rounded-full"
                          style={{ width: `${stat.fillRate}%` }}
                        />
                      </div>
                    </div>

                    {/* Numeric stats if applicable */}
                    {stat.type === 'number' && stat.sum !== null && (
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-stone-100 text-[11px]">
                        <div>
                          <span className="text-stone-400 block text-[10px]">Sum:</span>
                          <span className="font-mono font-bold text-[#0d281e]">
                            {stat.sum.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-400 block text-[10px]">Average:</span>
                          <span className="font-mono font-bold text-stone-700">
                            {stat.avg?.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Sample Values Chips */}
                    <div className="pt-1 border-t border-stone-100">
                      <span className="text-[10px] text-stone-400 block mb-1">
                        Sample Distinct Values ({stat.distinctCount} unique):
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {stat.sampleValues.map((v, i) => (
                          <span
                            key={i}
                            className="px-1.5 py-0.5 bg-stone-100 rounded text-[10px] text-stone-600 font-mono truncate max-w-[140px]"
                            title={v}
                          >
                            {v || '""'}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: Raw Inspector */}
          {activeTab === 'raw-inspector' && (
            <div className="space-y-3">
              <p className="text-xs text-stone-500">
                Original raw 2D grid as extracted from the sheet. Header row is highlighted in gold.
              </p>
              <div className="overflow-x-auto border border-stone-200 rounded-xl max-h-96 overflow-y-auto font-mono text-[11px]">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-stone-100 text-stone-700 sticky top-0">
                    <tr>
                      <th className="py-2 px-2 border-r border-stone-200 text-center w-12">#</th>
                      {activeSheet.headers.map((h, i) => (
                        <th key={i} className="py-2 px-2.5 border-r border-stone-200 truncate max-w-xs">
                          {h || `Col ${i + 1}`}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {activeSheet.raw2D.slice(0, 100).map((row, rIdx) => {
                      const isHeader = rIdx === activeSheet.headerRowIndex;
                      return (
                        <tr
                          key={rIdx}
                          className={isHeader ? 'bg-[#fbf7ed] font-bold text-[#8d6910]' : 'hover:bg-stone-50'}
                        >
                          <td className="py-1.5 px-2 text-center text-stone-400 border-r border-stone-200">
                            {rIdx + 1}
                          </td>
                          {activeSheet.headers.map((_, cIdx) => (
                            <td key={cIdx} className="py-1.5 px-2.5 border-r border-stone-100 truncate max-w-xs">
                              {row[cIdx] !== undefined && row[cIdx] !== null && String(row[cIdx]).trim() !== '' ? (
                                String(row[cIdx])
                              ) : (
                                <span className="text-stone-300">—</span>
                              )}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit Row Modal */}
      {editingRowModal && activeSheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-stone-200 p-6 space-y-4 animate-in zoom-in-95 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3 shrink-0">
              <div className="flex items-center space-x-2">
                <Pencil className="w-5 h-5 text-[#8d6910]" />
                <h3 className="font-bold text-base text-slate-900 font-classic">
                  Edit Row #{editingRowModal.rowIdx + 1} ({activeSheet.name})
                </h3>
              </div>
              <button
                onClick={() => setEditingRowModal(null)}
                className="text-stone-400 hover:text-stone-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-stone-500 shrink-0">
              Modify any field values for this row. Changes will automatically update the data grid and spreadsheet export.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto pr-1 flex-1 py-1">
              {activeSheet.headers.map((h, cIdx) => (
                <div key={cIdx} className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-700 block truncate" title={h}>
                    {h}
                  </label>
                  <input
                    type="text"
                    value={editingRowModal.data[cIdx] !== undefined ? String(editingRowModal.data[cIdx]) : ''}
                    onChange={(e) => {
                      const updated = [...editingRowModal.data];
                      updated[cIdx] = e.target.value;
                      setEditingRowModal({ ...editingRowModal, data: updated });
                    }}
                    className="w-full text-xs px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:bg-white"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t shrink-0">
              <button
                type="button"
                onClick={() => setEditingRowModal(null)}
                className="px-4 py-2 border border-stone-300 text-stone-700 rounded-xl text-xs font-semibold hover:bg-stone-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveRowModal}
                className="px-4 py-2 bg-[#0d281e] text-white rounded-xl text-xs font-semibold hover:bg-[#143a2c] cursor-pointer shadow-xs flex items-center space-x-1.5"
              >
                <Save className="w-3.5 h-3.5 text-[#dfb76c]" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Row Modal */}
      {isAddRowModalOpen && activeSheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-stone-200 p-6 space-y-4 animate-in zoom-in-95 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3 shrink-0">
              <div className="flex items-center space-x-2">
                <Plus className="w-5 h-5 text-[#8d6910]" />
                <h3 className="font-bold text-base text-slate-900 font-classic">
                  Add New Row to {activeSheet.name}
                </h3>
              </div>
              <button
                onClick={() => setIsAddRowModalOpen(false)}
                className="text-stone-400 hover:text-stone-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-stone-500 shrink-0">
              Enter values for the new record. The new row will be prepended to the sheet.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto pr-1 flex-1 py-1">
              {activeSheet.headers.map((h, cIdx) => (
                <div key={cIdx} className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-700 block truncate" title={h}>
                    {h}
                  </label>
                  <input
                    type="text"
                    placeholder={`Enter ${h}...`}
                    value={newRowDraft[cIdx] || ''}
                    onChange={(e) => {
                      setNewRowDraft({ ...newRowDraft, [cIdx]: e.target.value });
                    }}
                    className="w-full text-xs px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:bg-white"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t shrink-0">
              <button
                type="button"
                onClick={() => setIsAddRowModalOpen(false)}
                className="px-4 py-2 border border-stone-300 text-stone-700 rounded-xl text-xs font-semibold hover:bg-stone-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddNewRow}
                className="px-4 py-2 bg-[#0d281e] text-white rounded-xl text-xs font-semibold hover:bg-[#143a2c] cursor-pointer shadow-xs flex items-center space-x-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-[#dfb76c]" />
                <span>Add Record</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Column Modal */}
      {isAddColModalOpen && activeSheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <Columns className="w-5 h-5 text-[#8d6910]" />
                <h3 className="font-bold text-base text-slate-900 font-classic">
                  Add New Column to {activeSheet.name}
                </h3>
              </div>
              <button
                onClick={() => setIsAddColModalOpen(false)}
                className="text-stone-400 hover:text-stone-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-700 block">
                  Column Name / Header Title:
                </label>
                <input
                  type="text"
                  placeholder="e.g. Remarks, Supervisor, Venue, Budget..."
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:bg-white"
                  autoFocus
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-700 block">
                  Default Value for Existing Rows (Optional):
                </label>
                <input
                  type="text"
                  placeholder="e.g. N/A or leave blank"
                  value={newColDefault}
                  onChange={(e) => setNewColDefault(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setIsAddColModalOpen(false)}
                className="px-3.5 py-2 border border-stone-300 text-stone-700 rounded-xl text-xs font-semibold hover:bg-stone-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddNewColumn}
                disabled={!newColName.trim()}
                className="px-4 py-2 bg-[#0d281e] text-white rounded-xl text-xs font-semibold hover:bg-[#143a2c] disabled:opacity-50 cursor-pointer shadow-xs"
              >
                Add Column
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paste Raw Text Modal */}
      {isPasteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-stone-200 p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <ClipboardPaste className="w-5 h-5 text-[#8d6910]" />
                <h3 className="font-bold text-base text-slate-900 font-classic">
                  Paste Raw CSV, TSV, or Tabular Data
                </h3>
              </div>
              <button
                onClick={() => setIsPasteModalOpen(false)}
                className="text-stone-400 hover:text-stone-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-stone-500">
              Paste comma, tab, or semicolon separated lines directly from Excel, Google Sheets, or a text editor.
            </p>

            <textarea
              rows={10}
              placeholder="Paste table content here..."
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              className="w-full font-mono text-xs p-3 bg-stone-50 border border-stone-300 rounded-xl focus:outline-hidden focus:border-[#c5a059]"
            />

            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setIsPasteModalOpen(false)}
                className="px-4 py-2 border border-stone-300 text-stone-700 rounded-xl text-xs font-semibold hover:bg-stone-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleProcessPastedText}
                disabled={!pastedText.trim()}
                className="px-4 py-2 bg-[#0d281e] text-white rounded-xl text-xs font-semibold hover:bg-[#143a2c] disabled:opacity-50 cursor-pointer shadow-xs"
              >
                Ingest & Adapt Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Save Imported CSV Modal */}
      {showConfirmSync && parseResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center space-x-3 text-[#0d281e]">
              <Save className="w-6 h-6 text-[#c5a059]" />
              <h3 className="font-bold text-base font-classic">
                Save Imported CSV to Database
              </h3>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              This will save <strong>{parseResult.records.length} records</strong> from this CSV into the Central Database &amp; Firestore and immediately update the <strong>Viewer&apos;s Only</strong> page.
            </p>

            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2 text-xs">
              <label className="flex items-center space-x-2 cursor-pointer font-medium text-stone-700">
                <input
                  type="radio"
                  name="syncMode"
                  checked={!syncAsReplace}
                  onChange={() => setSyncAsReplace(false)}
                  className="text-[#0d281e]"
                />
                <span>Append &amp; merge with existing {currentRecords.length} database records</span>
              </label>

              <label className="flex items-center space-x-2 cursor-pointer font-medium text-rose-700">
                <input
                  type="radio"
                  name="syncMode"
                  checked={syncAsReplace}
                  onChange={() => setSyncAsReplace(true)}
                  className="text-rose-600"
                />
                <span>Replace all existing database records with this CSV</span>
              </label>
            </div>

            {saveErrorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{saveErrorMsg}</span>
              </div>
            )}

            <p className="text-[11px] text-stone-500 italic">
              Note: You will stay on this Universal CSV Hub panel after saving completes.
            </p>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                disabled={isSavingToDb}
                onClick={() => setShowConfirmSync(false)}
                className="px-3.5 py-2 border border-stone-300 text-stone-700 rounded-xl text-xs font-semibold hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingToDb}
                onClick={handleExecuteSyncToDatabase}
                className="px-4 py-2 bg-[#0d281e] text-[#dfb76c] border border-[#c5a059]/50 rounded-xl text-xs font-semibold hover:bg-[#143a2c] disabled:opacity-50 cursor-pointer shadow-xs inline-flex items-center space-x-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingToDb ? 'Saving...' : 'Save & Update Viewer Portal'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Universal In-App Confirmation Modal (Replaces window.confirm) */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center space-x-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  confirmDialog.variant === 'danger'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {confirmDialog.variant === 'danger' ? (
                  <Trash2 className="w-5 h-5" />
                ) : (
                  <AlertCircle className="w-5 h-5" />
                )}
              </div>
              <h3 className="font-bold text-base text-slate-900 font-classic">
                {confirmDialog.title}
              </h3>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              {confirmDialog.description}
            </p>

            <div className="flex justify-end space-x-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-3.5 py-2 border border-stone-300 text-stone-700 rounded-xl text-xs font-semibold hover:bg-stone-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className={`px-4 py-2 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-xs ${
                  confirmDialog.variant === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#0d281e] hover:bg-[#143a2c]'
                }`}
              >
                {confirmDialog.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
