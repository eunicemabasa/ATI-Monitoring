import React, { useState, useMemo } from 'react';
import { TrainingRecord, FilterState, TrainingStatus } from '../types';
import { DEPARTMENTS, CATEGORIES, DELIVERY_MODES } from '../data/mockRecords';
import { exportRecordsToCsv } from '../utils/csv';
import { exportFilteredSpreadsheet, exportOrganizedSpreadsheet } from '../utils/excelExport';
import {
  Search,
  Filter,
  Download,
  Upload,
  Plus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  Calendar,
  AlertCircle,
  Award,
  X,
  FileSpreadsheet,
  CheckSquare,
  Square,
} from 'lucide-react';

interface RecordsTableProps {
  records: TrainingRecord[];
  filters: FilterState;
  isSuperAdmin?: boolean;
  onFilterChange: (filters: FilterState) => void;
  onOpenAddModal: () => void;
  onOpenImportModal: () => void;
  onViewRecord: (record: TrainingRecord) => void;
  onEditRecord: (record: TrainingRecord) => void;
  onDeleteRecord: (recordId: string) => void;
  onBulkDelete: (recordIds: string[]) => void;
  onBulkStatusUpdate: (recordIds: string[], status: TrainingStatus) => void;
  onOpenExportToSheets?: () => void;
}

type SortField =
  | 'employeeName'
  | 'courseTitle'
  | 'department'
  | 'category'
  | 'durationHours'
  | 'startDate'
  | 'completionDate'
  | 'status';

export const RecordsTable: React.FC<RecordsTableProps> = ({
  records,
  filters,
  isSuperAdmin = false,
  onFilterChange,
  onOpenAddModal,
  onOpenImportModal,
  onViewRecord,
  onEditRecord,
  onDeleteRecord,
  onBulkDelete,
  onBulkStatusUpdate,
  onOpenExportToSheets,
}) => {
  const [sortField, setSortField] = useState<SortField>('startDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Unique filter values derived from records
  const uniqueYears = useMemo(() => {
    const set = new Set<string>(['2024', '2025', '2026']);
    records.forEach((r) => {
      const yr = (r.completionDate || r.startDate || '').substring(0, 4);
      if (yr && yr.length === 4 && !isNaN(Number(yr))) set.add(yr);
    });
    return Array.from(set).sort();
  }, [records]);

  const uniqueDepartments = useMemo(() => {
    const set = new Set<string>(DEPARTMENTS);
    records.forEach((r) => {
      if (r.department && r.department.trim()) set.add(r.department.trim());
    });
    return Array.from(set).sort();
  }, [records]);

  const uniqueCategories = useMemo(() => {
    const set = new Set<string>(CATEGORIES);
    records.forEach((r) => {
      if (r.category && r.category.trim()) set.add(r.category.trim());
    });
    return Array.from(set).sort();
  }, [records]);

  // Filter records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      // Search text query - comprehensive multi-field matching
      if (filters.search) {
        const query = filters.search.toLowerCase().trim();
        const matchesQuery =
          r.employeeName.toLowerCase().includes(query) ||
          (r.employeeId && r.employeeId.toLowerCase().includes(query)) ||
          (r.employeeEmail && r.employeeEmail.toLowerCase().includes(query)) ||
          (r.jobTitle && r.jobTitle.toLowerCase().includes(query)) ||
          r.courseTitle.toLowerCase().includes(query) ||
          (r.department && r.department.toLowerCase().includes(query)) ||
          (r.provider && r.provider.toLowerCase().includes(query)) ||
          (r.category && r.category.toLowerCase().includes(query)) ||
          (r.typeOfLd && r.typeOfLd.toLowerCase().includes(query)) ||
          (r.certificateId && r.certificateId.toLowerCase().includes(query));
        if (!matchesQuery) return false;
      }

      // Year filter
      if (filters.year && filters.year !== 'all') {
        const dateStr = r.completionDate || r.startDate || '';
        if (!dateStr.startsWith(filters.year)) return false;
      }

      // Type of L&D filter
      if (filters.typeOfLd && filters.typeOfLd !== 'all') {
        const itemType = (r.typeOfLd || 'Technical').toLowerCase();
        if (itemType !== filters.typeOfLd.toLowerCase()) return false;
      }

      // Status filter
      if (filters.status && filters.status !== 'all') {
        if (r.status !== filters.status) return false;
      }

      // Department filter
      if (filters.department && filters.department !== 'all') {
        if (r.department !== filters.department) return false;
      }

      // Category filter
      if (filters.category && filters.category !== 'all') {
        if (r.category !== filters.category) return false;
      }

      // Delivery mode filter
      if (filters.deliveryMode && filters.deliveryMode !== 'all') {
        if (r.deliveryMode !== filters.deliveryMode) return false;
      }

      // Mandatory filter
      if (filters.isMandatory === 'mandatory' && !r.isMandatory) return false;
      if (filters.isMandatory === 'elective' && r.isMandatory) return false;

      return true;
    });
  }, [records, filters]);

  // Sorted records
  const sortedRecords = useMemo(() => {
    return [...filteredRecords].sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];

      if (valA === undefined || valA === null) valA = '';
      if (valB === undefined || valB === null) valB = '';

      if (typeof valA === 'string') {
        return sortDirection === 'asc'
          ? valA.localeCompare(valB)
          : valB.localeCompare(valA);
      }
      if (typeof valA === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }
      return 0;
    });
  }, [filteredRecords, sortField, sortDirection]);

  // Paginated records
  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / pageSize));
  const currentRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRecords.slice(start, start + pageSize);
  }, [sortedRecords, currentPage, pageSize]);

  // Multi-select handlers
  const handleSelectAll = () => {
    if (selectedIds.size === currentRecords.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(currentRecords.map((r) => r.id)));
    }
  };

  const handleToggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const activeFilterCount =
    (filters.status !== 'all' && filters.status ? 1 : 0) +
    (filters.department !== 'all' && filters.department ? 1 : 0) +
    (filters.category !== 'all' && filters.category ? 1 : 0) +
    (filters.deliveryMode !== 'all' && filters.deliveryMode ? 1 : 0) +
    (filters.isMandatory !== 'all' ? 1 : 0) +
    (filters.year && filters.year !== 'all' ? 1 : 0) +
    (filters.typeOfLd && filters.typeOfLd !== 'all' ? 1 : 0);

  const resetAllFilters = () => {
    onFilterChange({
      search: '',
      status: 'all',
      department: 'all',
      category: 'all',
      deliveryMode: 'all',
      isMandatory: 'all',
      dateRange: 'all',
      year: 'all',
      typeOfLd: 'all',
    });
  };

  const handleExportFiltered = () => {
    exportRecordsToCsv(filteredRecords, `LD_Training_Filtered_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const handleExportSelected = () => {
    const selectedList = records.filter((r) => selectedIds.has(r.id));
    if (selectedList.length === 0) return;
    exportRecordsToCsv(selectedList, `LD_Training_Selected_${selectedList.length}_records.csv`);
  };

  const getStatusBadge = (status: TrainingStatus) => {
    switch (status) {
      case 'Completed':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#0d281e]/10 text-[#0d281e] border border-[#133a2b]/30">
            <CheckCircle2 className="w-3 h-3 mr-1 text-[#0d281e]" />
            Completed
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#fdf9ee] text-[#916b0f] border border-[#c5a059]/40">
            <Clock className="w-3 h-3 mr-1 text-[#b8860b]" />
            In Progress
          </span>
        );
      case 'Scheduled':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#f0f6f3] text-[#1b4332] border border-[#1b4332]/30">
            <Calendar className="w-3 h-3 mr-1 text-[#1b4332]" />
            Scheduled
          </span>
        );
      case 'Overdue':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertCircle className="w-3 h-3 mr-1 text-rose-600" />
            Overdue
          </span>
        );
    }
  };

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 text-stone-400 ml-1 opacity-40 group-hover:opacity-100" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-[#0d281e] ml-1" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#0d281e] ml-1" />
    );
  };

  return (
    <div className="space-y-4">
      {/* Direct Table Control Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#c5a059]/30 shadow-xs space-y-4">
        {/* Top Row: Search + Direct Action Buttons */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Direct Search Bar */}
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              id="records-search-input"
              placeholder="Search by participant name, course title, office, ID..."
              value={filters.search}
              onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
              className="w-full pl-9 pr-8 py-2.5 text-xs bg-stone-50/80 border border-stone-200 rounded-xl focus:outline-hidden focus:bg-white focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 text-slate-800 transition-colors shadow-2xs"
            />
            {filters.search && (
              <button
                onClick={() => onFilterChange({ ...filters, search: '' })}
                className="absolute right-2.5 top-2.5 p-1 text-stone-400 hover:text-stone-600 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Export CSV */}
            <button
              id="table-export-csv-btn"
              onClick={handleExportFiltered}
              className="inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold text-stone-700 bg-white border border-stone-200 hover:border-[#c5a059] hover:text-[#0d281e] rounded-xl transition-all cursor-pointer shadow-2xs hover:bg-[#faf7ee]"
              title="Download filtered records as CSV file"
            >
              <Download className="w-3.5 h-3.5 text-stone-500" />
              <span>Export CSV</span>
            </button>

            {/* Export to Formatted Sheets / Excel */}
            <button
              id="table-export-sheets-btn"
              onClick={() => {
                if (onOpenExportToSheets) {
                  onOpenExportToSheets();
                } else {
                  exportFilteredSpreadsheet(
                    filteredRecords,
                    'Filtered Training Records',
                    'DA_ATI_Filtered_Records'
                  );
                }
              }}
              className="inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold text-[#0d281e] bg-[#faf8f2] border border-[#c5a059]/60 hover:bg-[#f3edd9] hover:border-[#c5a059] rounded-xl transition-all cursor-pointer shadow-2xs"
              title="Export organized and well-formulated spreadsheet to Google Sheets & Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-800" />
              <span>Export Sheets</span>
            </button>

          </div>
        </div>

        {/* Direct 1-Click Filter Strips: Year & Type of L&D */}
        <div className="pt-2 border-t border-stone-100 space-y-2.5">
          {/* Year Selector Strip */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider font-mono mr-1">
              Year:
            </span>
            <button
              type="button"
              onClick={() => onFilterChange({ ...filters, year: 'all' })}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition-all cursor-pointer border ${
                !filters.year || filters.year === 'all'
                  ? 'bg-[#0d281e] text-[#dfb76c] border-[#c5a059] font-bold shadow-2xs'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-[#c5a059]/60 hover:bg-[#faf7ee]'
              }`}
            >
              All Years
            </button>
            {uniqueYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => onFilterChange({ ...filters, year: yr })}
                className={`px-3 py-1 text-xs font-mono font-medium rounded-lg transition-all cursor-pointer border ${
                  filters.year === yr
                    ? 'bg-[#0d281e] text-[#dfb76c] border-[#c5a059] font-bold shadow-2xs'
                    : 'bg-white text-stone-700 border-stone-200 hover:border-[#c5a059]/60 hover:bg-[#faf7ee]'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>

          {/* Type of L&D Selector Strip */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider font-mono mr-1">
              Type:
            </span>
            {['all', 'Technical', 'Foundational', 'Leadership'].map((t) => {
              const isSelected = (!filters.typeOfLd && t === 'all') || filters.typeOfLd === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => onFilterChange({ ...filters, typeOfLd: t })}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-[#0d281e] text-[#dfb76c] border-[#c5a059] font-bold shadow-2xs'
                      : 'bg-white text-stone-700 border-stone-200 hover:border-[#c5a059]/60 hover:bg-[#faf7ee]'
                  }`}
                >
                  {t === 'all' ? 'All Types' : t}
                </button>
              );
            })}
          </div>

          {/* Direct Dropdowns Row: Commodity, Office, Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 pt-1">
            {/* Commodity Category */}
            <div>
              <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono mb-1">
                Commodity / Category
              </label>
              <select
                id="filter-category-select"
                value={filters.category}
                onChange={(e) => onFilterChange({ ...filters, category: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-stone-50/80 border border-stone-200 rounded-lg text-slate-800 focus:bg-white focus:outline-hidden focus:border-[#c5a059] focus:ring-1 focus:ring-[#c5a059]"
              >
                <option value="all">All Commodity Categories</option>
                {uniqueCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Office / Division */}
            <div>
              <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono mb-1">
                Office / Division
              </label>
              <select
                id="filter-office-select"
                value={filters.department}
                onChange={(e) => onFilterChange({ ...filters, department: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-stone-50/80 border border-stone-200 rounded-lg text-slate-800 focus:bg-white focus:outline-hidden focus:border-[#c5a059] focus:ring-1 focus:ring-[#c5a059]"
              >
                <option value="all">All Offices & Divisions</option>
                {uniqueDepartments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono mb-1">
                Completion Status
              </label>
              <select
                id="filter-status-select"
                value={filters.status}
                onChange={(e) => onFilterChange({ ...filters, status: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-stone-50/80 border border-stone-200 rounded-lg text-slate-800 focus:bg-white focus:outline-hidden focus:border-[#c5a059] focus:ring-1 focus:ring-[#c5a059]"
              >
                <option value="all">All Statuses</option>
                <option value="Completed">Completed</option>
                <option value="In Progress">In Progress</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>

            {/* Active Filters Clear / Info */}
            <div className="flex items-end justify-between sm:justify-start gap-2 pb-0.5">
              {activeFilterCount > 0 ? (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="w-full sm:w-auto px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center space-x-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear Filters ({activeFilterCount})</span>
                </button>
              ) : (
                <span className="text-[11px] text-stone-400 py-1.5">
                  Showing all active records
                </span>
              )}
            </div>
          </div>
        </div>

        </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-xl border border-[#133a2b]/15 shadow-2xs overflow-hidden">
        {/* Table summary stats bar */}
        <div className="px-4 py-3 bg-stone-50/70 border-b border-stone-100 flex items-center justify-between text-xs text-stone-500">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-slate-800 font-classic">{filteredRecords.length}</span>
            <span>records found</span>
            {filteredRecords.length !== records.length && (
              <span>(filtered from {records.length} total)</span>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <span>Show:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="text-xs bg-white border border-stone-200 rounded px-2 py-0.5 focus:outline-hidden focus:border-[#c5a059]"
            >
              <option value={10}>10 per page</option>
              <option value={25}>25 per page</option>
              <option value={50}>50 per page</option>
            </select>
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#fbfbf9] text-stone-500 border-b border-[#133a2b]/15 uppercase text-[11px] font-semibold tracking-wider select-none">
                

                <th
                  onClick={() => handleSort('employeeName')}
                  className="py-3 px-3 cursor-pointer group hover:bg-[#faf7ee]/60 transition-colors"
                >
                  <div className="flex items-center">
                    <span>Employee</span>
                    {renderSortIndicator('employeeName')}
                  </div>
                </th>

                <th
                  onClick={() => handleSort('courseTitle')}
                  className="py-3 px-3 cursor-pointer group hover:bg-[#faf7ee]/60 transition-colors"
                >
                  <div className="flex items-center">
                    <span>Course Title & Category</span>
                    {renderSortIndicator('courseTitle')}
                  </div>
                </th>

                <th
                  onClick={() => handleSort('department')}
                  className="py-3 px-3 cursor-pointer group hover:bg-[#faf7ee]/60 transition-colors hidden md:table-cell"
                >
                  <div className="flex items-center">
                    <span>Department</span>
                    {renderSortIndicator('department')}
                  </div>
                </th>

                <th
                  onClick={() => handleSort('durationHours')}
                  className="py-3 px-3 cursor-pointer group hover:bg-[#faf7ee]/60 transition-colors"
                >
                  <div className="flex items-center">
                    <span>Hours</span>
                    {renderSortIndicator('durationHours')}
                  </div>
                </th>

                <th
                  onClick={() => handleSort('startDate')}
                  className="py-3 px-3 cursor-pointer group hover:bg-[#faf7ee]/60 transition-colors hidden lg:table-cell"
                >
                  <div className="flex items-center">
                    <span>Dates</span>
                    {renderSortIndicator('startDate')}
                  </div>
                </th>

                <th
                  onClick={() => handleSort('status')}
                  className="py-3 px-3 cursor-pointer group hover:bg-[#faf7ee]/60 transition-colors"
                >
                  <div className="flex items-center">
                    <span>Status</span>
                    {renderSortIndicator('status')}
                  </div>
                </th>

                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-stone-100 text-stone-700">
              {currentRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-stone-400">
                    <FileSpreadsheet className="w-10 h-10 mx-auto mb-2 text-stone-300" />
                    <p className="font-semibold text-slate-700 text-sm font-classic">No training records found</p>
                    <p className="text-xs text-stone-400 mt-0.5">
                      Try clearing filters or search query, or add a new record.
                    </p>
                    <button
                      onClick={resetAllFilters}
                      className="mt-3 px-3 py-1.5 text-xs font-semibold text-[#0d281e] bg-[#0d281e]/10 border border-[#c5a059]/40 hover:bg-[#0d281e]/15 rounded-lg transition-colors"
                    >
                      Clear All Filters
                    </button>
                  </td>
                </tr>
              ) : (
                currentRecords.map((record) => {
                  const isSelected = selectedIds.has(record.id);
                  return (
                    <tr
                      key={record.id}
                      className={`hover:bg-[#faf8f2]/50 transition-colors ${
                        isSelected ? 'bg-[#faf6ea]/60' : ''
                      }`}
                    >
                      

                      {/* Employee Column */}
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 leading-tight">
                          {record.employeeName}
                        </div>
                        <div className="text-[11px] text-stone-500 mt-0.5">
                          {record.jobTitle || <span className="text-stone-400 italic text-[10px]">Unassigned</span>}
                        </div>
                      </td>

                      {/* Course Title & Category */}
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800 leading-snug">
                          {record.courseTitle}
                          {record.isMandatory && (
                            <span className="ml-1.5 inline-block text-[10px] font-bold text-[#8d6910] bg-[#fbf5e6] border border-[#c5a059]/40 px-1.5 py-0.2 rounded">
                              Required
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-stone-500 flex items-center space-x-2 mt-0.5">
                          <span className="text-stone-600 font-medium">{record.category}</span>
                          <span>•</span>
                          <span className="text-stone-400">{record.provider}</span>
                        </div>
                      </td>

                      {/* Department */}
                      <td className="py-3 px-3 hidden md:table-cell">
                        <span className="inline-block px-2 py-0.5 bg-stone-100 text-stone-700 rounded text-[11px] font-medium">
                          {record.department}
                        </span>
                      </td>

                      {/* Hours */}
                      <td className="py-3 px-3 font-bold text-slate-900 font-classic">
                        {record.durationHours} hrs
                        <div className="text-[10px] text-stone-400 font-normal font-sans">
                          {record.deliveryMode}
                        </div>
                      </td>

                      {/* Dates */}
                      <td className="py-3 px-3 hidden lg:table-cell">
                        <div className="text-stone-700 text-[11px] font-mono">
                          <span className="text-stone-400 text-[10px]">Start:</span> {record.startDate}
                        </div>
                        {record.completionDate ? (
                          <div className="text-[#0d281e] text-[11px] font-medium font-mono">
                            <span className="text-stone-400 text-[10px]">Done:</span>{' '}
                            {record.completionDate}
                          </div>
                        ) : (
                          <div className="text-stone-400 text-[10px] italic">In progress</div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3">
                        {getStatusBadge(record.status)}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => onViewRecord(record)}
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-[#0d281e] bg-[#0d281e]/8 hover:bg-[#0d281e]/15 border border-[#c5a059]/40 hover:border-[#c5a059] rounded-lg transition-all cursor-pointer shadow-2xs hover:scale-105"
                          title="View Training Details & Certificate"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#0d281e]" />
                          <span>View Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="px-4 py-3 bg-stone-50/70 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <div>
            Showing {(currentPage - 1) * pageSize + 1} to{' '}
            {Math.min(currentPage * pageSize, sortedRecords.length)} of {sortedRecords.length} records
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-2.5 py-1 border border-stone-200 rounded-md bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-stone-50 font-medium"
            >
              Previous
            </button>

            {Array.from({ length: totalPages }).map((_, idx) => {
              const pageNum = idx + 1;
              if (
                totalPages > 6 &&
                Math.abs(pageNum - currentPage) > 2 &&
                pageNum !== 1 &&
                pageNum !== totalPages
              ) {
                if (Math.abs(pageNum - currentPage) === 3) {
                  return <span key={pageNum} className="px-1">...</span>;
                }
                return null;
              }
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-7 h-7 rounded-md font-medium text-xs transition-colors ${
                    currentPage === pageNum
                      ? 'bg-[#0d281e] text-[#dfb76c] border border-[#c5a059]/40 font-bold'
                      : 'border border-stone-200 bg-white hover:bg-stone-50 text-stone-700'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className="px-2.5 py-1 border border-stone-200 rounded-md bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-stone-50 font-medium"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
