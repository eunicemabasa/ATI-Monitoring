import React, { useState, useMemo } from 'react';
import { AuthUser, TrainingRecord, CategoryItem } from '../types';
import { DEFAULT_COMMODITY_CATEGORIES } from '../utils/storage';
import { AtiLogo } from './AtiLogo';
import {
  Search,
  X,
  Users,
  BookOpen,
  Clock,
  CheckCircle2,
  Calendar,
  LayoutGrid,
  LogOut,
  FileSpreadsheet,
  ChevronRight,
  ChevronLeft,
  Eye,
  Sprout,
} from 'lucide-react';

type VisitorTab = 'records' | 'employees' | 'categories' | 'years';

interface VisitorPortalViewProps {
  currentUser: AuthUser;
  records: TrainingRecord[];
  categories: CategoryItem[];
  customYears?: string[];
  removedYears?: string[];
  onViewRecord: (record: TrainingRecord) => void;
  onOpenExportToSheets?: () => void;
  onSignOut: () => void;
}

const getCategoryVisual = (code: string, name: string) => {
  const key = `${code} ${name}`.toLowerCase();
  if (key.includes('rice')) {
    return {
      iconWell: 'bg-amber-50 text-amber-800 border-amber-200',
      barColor: 'bg-amber-600',
      codeColor: 'text-amber-800',
    };
  }
  if (key.includes('corn') || key.includes('cassava')) {
    return {
      iconWell: 'bg-yellow-50 text-yellow-800 border-yellow-200',
      barColor: 'bg-yellow-600',
      codeColor: 'text-yellow-800',
    };
  }
  if (key.includes('live') || key.includes('poultry')) {
    return {
      iconWell: 'bg-rose-50 text-rose-800 border-rose-200',
      barColor: 'bg-rose-600',
      codeColor: 'text-rose-800',
    };
  }
  if (key.includes('high') || key.includes('hvcdp')) {
    return {
      iconWell: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      barColor: 'bg-emerald-700',
      codeColor: 'text-emerald-800',
    };
  }
  if (key.includes('orga')) {
    return {
      iconWell: 'bg-teal-50 text-teal-800 border-teal-200',
      barColor: 'bg-teal-700',
      codeColor: 'text-teal-800',
    };
  }
  return {
    iconWell: 'bg-sky-50 text-sky-800 border-sky-200',
    barColor: 'bg-sky-700',
    codeColor: 'text-sky-800',
  };
};

export const VisitorPortalView: React.FC<VisitorPortalViewProps> = ({
  currentUser,
  records,
  categories,
  customYears = [],
  removedYears = [],
  onViewRecord,
  onOpenExportToSheets,
  onSignOut,
}) => {
  const [activeTab, setActiveTab] = useState<VisitorTab>('records');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedOffice, setSelectedOffice] = useState<string>('all');
  const [selectedEmployeeName, setSelectedEmployeeName] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 15;

  const effectiveCategories = useMemo(() => {
    const base = categories && categories.length > 0 ? [...categories] : [...DEFAULT_COMMODITY_CATEGORIES];
    const known = new Set(base.map((c) => c.name.trim().toLowerCase()));
    records.forEach((r) => {
      const catName = (r.category || '').trim();
      if (catName && !known.has(catName.toLowerCase())) {
        known.add(catName.toLowerCase());
        base.push({
          id: catName,
          name: catName,
          code: catName.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'CAT',
          description: `Agricultural & institutional L&D training under ${catName}.`,
          typeOfLd: r.typeOfLd || 'Technical',
          isCustom: true,
        });
      }
    });
    return base;
  }, [categories, records]);

  // Available years sorted ascending starting from 2024
  const availableYears = useMemo(() => {
    const recorded = records
      .map((r) => (r.completionDate || r.startDate || '').substring(0, 4))
      .filter((y) => y && /^\d{4}$/.test(y) && parseInt(y, 10) >= 2024);

    return Array.from(
      new Set(['2024', '2025', '2026', ...recorded, ...customYears])
    )
      .filter((yr) => !removedYears.includes(yr))
      .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  }, [records, customYears, removedYears]);

  // Available offices
  const availableOffices = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.department && r.department.trim()) {
        set.add(r.department.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [records]);

  // Filtered records based on search & dropdowns
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      const dateStr = r.completionDate || r.startDate || '';
      if (selectedYear !== 'all' && !dateStr.startsWith(selectedYear)) {
        return false;
      }
      if (selectedCategory !== 'all') {
        const recCat = (r.category || '').toLowerCase();
        const target = selectedCategory.toLowerCase();
        if (recCat !== target && !recCat.includes(target) && !target.includes(recCat)) {
          return false;
        }
      }
      if (selectedOffice !== 'all' && r.department !== selectedOffice) {
        return false;
      }
      if (q) {
        const matches =
          r.employeeName.toLowerCase().includes(q) ||
          (r.employeeId && r.employeeId.toLowerCase().includes(q)) ||
          (r.jobTitle && r.jobTitle.toLowerCase().includes(q)) ||
          r.courseTitle.toLowerCase().includes(q) ||
          (r.department && r.department.toLowerCase().includes(q)) ||
          (r.category && r.category.toLowerCase().includes(q)) ||
          (r.provider && r.provider.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [records, searchQuery, selectedYear, selectedCategory, selectedOffice]);

  // Summary metrics
  const summary = useMemo(() => {
    const uniqueEmployees = new Set(filteredRecords.map((r) => r.employeeName)).size;
    const totalHours = filteredRecords.reduce((sum, r) => sum + (r.durationHours || 0), 0);
    const completedCount = filteredRecords.filter((r) => r.status === 'Completed').length;
    const completionPct =
      filteredRecords.length > 0 ? Math.round((completedCount / filteredRecords.length) * 100) : 0;
    const avgHoursPerStaff =
      uniqueEmployees > 0 ? (totalHours / uniqueEmployees).toFixed(1) : '0';

    return {
      totalRecords: filteredRecords.length,
      uniqueEmployees,
      totalHours,
      completedCount,
      completionPct,
      avgHoursPerStaff,
    };
  }, [filteredRecords]);

  // Pagination for records table
  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRecords = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, safePage]);

  // Grouped Employees list
  const employeeDirectory = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        office: string;
        position: string;
        totalHours: number;
        completedCount: number;
        records: TrainingRecord[];
      }
    >();

    filteredRecords.forEach((r) => {
      if (!map.has(r.employeeName)) {
        map.set(r.employeeName, {
          name: r.employeeName,
          office: r.department || 'Central Office',
          position: r.jobTitle || '',
          totalHours: 0,
          completedCount: 0,
          records: [],
        });
      }
      const entry = map.get(r.employeeName)!;
      entry.records.push(r);
      entry.totalHours += r.durationHours || 0;
      if (r.status === 'Completed') entry.completedCount += 1;
    });

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredRecords]);

  const activeEmployee = useMemo(() => {
    if (selectedEmployeeName) {
      const match = employeeDirectory.find((e) => e.name === selectedEmployeeName);
      if (match) return match;
    }
    return employeeDirectory[0] || null;
  }, [employeeDirectory, selectedEmployeeName]);

  // Category breakdown
  const categoryDirectory = useMemo(() => {
    return effectiveCategories.map((cat) => {
      const catRecords = records.filter((r) => {
        const rc = (r.category || '').toLowerCase();
        const tc = cat.name.toLowerCase();
        return rc === tc || rc.includes(tc) || tc.includes(rc);
      });
      const totalHours = catRecords.reduce((sum, r) => sum + (r.durationHours || 0), 0);
      const uniqueEmployees = new Set(catRecords.map((r) => r.employeeName)).size;
      return {
        ...cat,
        recordCount: catRecords.length,
        totalHours,
        uniqueEmployees,
      };
    });
  }, [effectiveCategories, records]);

  const maxCategoryHours = useMemo(() => {
    return Math.max(1, ...categoryDirectory.map((c) => c.totalHours));
  }, [categoryDirectory]);

  // Year breakdown
  const yearDirectory = useMemo(() => {
    return availableYears.map((yr) => {
      const yrRecords = records.filter((r) => {
        const d = r.completionDate || r.startDate || '';
        return d.startsWith(yr);
      });
      const totalHours = yrRecords.reduce((sum, r) => sum + (r.durationHours || 0), 0);
      const uniqueEmployees = new Set(yrRecords.map((r) => r.employeeName)).size;
      const completedCount = yrRecords.filter((r) => r.status === 'Completed').length;
      return {
        year: yr,
        recordCount: yrRecords.length,
        totalHours,
        uniqueEmployees,
        completedCount,
      };
    });
  }, [availableYears, records]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedYear !== 'all' ||
    selectedCategory !== 'all' ||
    selectedOffice !== 'all';

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedYear('all');
    setSelectedCategory('all');
    setSelectedOffice('all');
    setCurrentPage(1);
  };

  return (
    <div id="visitor-portal-page" className="min-h-screen agri-canvas-bg text-stone-900 font-sans flex flex-col">
      {/* Top Bar: Clean 3-Zone Header with ATI Emerald Accent */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-t-2 border-t-[#0d281e] border-b border-stone-200/90 shadow-2xs px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Title (Single-line) */}
        <div className="flex items-center space-x-2.5 whitespace-nowrap shrink-0">
          <AtiLogo size="sm" />
          <span className="text-base sm:text-lg font-bold tracking-tight text-[#0d281e] font-classic">
            ATI L&amp;D Directory
          </span>
        </div>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {[
            { id: 'records' as VisitorTab, label: 'All Records' },
            { id: 'employees' as VisitorTab, label: 'Employees' },
            { id: 'categories' as VisitorTab, label: 'Categories' },
            { id: 'years' as VisitorTab, label: 'By Year' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`visitor-nav-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  isActive
                    ? 'text-[#0d281e] font-semibold border-[#c5a059]'
                    : 'text-stone-600 hover:text-[#0d281e] border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Clean Sign Out Action */}
        <div className="flex items-center shrink-0">
          <button
            id="visitor-signout-btn"
            onClick={onSignOut}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:text-[#0d281e] bg-[#f4f7f4] hover:bg-[#e8efe8] border border-stone-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5 text-stone-600" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Mobile Nav Strip */}
      <div className="md:hidden bg-white border-b border-stone-200 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {[
          { id: 'records' as VisitorTab, label: 'All Records' },
          { id: 'employees' as VisitorTab, label: 'Employees' },
          { id: 'categories' as VisitorTab, label: 'Categories' },
          { id: 'years' as VisitorTab, label: 'By Year' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 text-xs rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#0d281e] text-white font-semibold'
                : 'text-stone-600 bg-stone-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Stately ATI Emerald Welcome Hero Banner (Strictly Read-Only Notice) */}
        <div className="rounded-2xl bg-gradient-to-br from-[#0b261b] via-[#123929] to-[#1a4b36] border border-[#dfb76c]/30 shadow-lg p-6 sm:p-8 text-white relative overflow-hidden">
          <img
            src="/landing-bg.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-luminosity pointer-events-none"
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center space-x-4 sm:space-x-5">
              <AtiLogo size="lg" className="shrink-0 hidden sm:inline-flex" />
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#dfb76c] font-medium">
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>View-Only Visitor Access</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-stone-200">{currentUser.name || 'Visitor'}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-classic">
                  Employee Training Records Directory
                </h1>
                <p className="text-sm text-stone-200/90 max-w-2xl">
                  Browse and search official Learning &amp; Development training programs, personnel records, and annual summaries.
                </p>
              </div>
            </div>

            {onOpenExportToSheets && (
              <button
                id="visitor-export-btn"
                onClick={onOpenExportToSheets}
                className="inline-flex items-center space-x-2 px-4 py-2.5 bg-[#dfb76c] hover:bg-[#e8c680] text-[#071710] text-xs font-bold rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-center"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Download Report (.xlsx)</span>
              </button>
            )}
          </div>
        </div>

        {/* Simple Search & Filter Bar (Shown on All Records & Employees tabs) */}
        {(activeTab === 'records' || activeTab === 'employees') && (
          <div className="agri-card rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              {/* Primary Search Input */}
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="visitor-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search name, training course, office, or category..."
                  className="w-full pl-10 pr-8 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:bg-white focus:border-[#0d281e] transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setCurrentPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Year Filter */}
              <div className="md:col-span-2">
                <select
                  aria-label="Filter by Year"
                  value={selectedYear}
                  onChange={(e) => {
                    setSelectedYear(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-3 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:bg-white focus:border-[#0d281e] cursor-pointer"
                >
                  <option value="all">All Years</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      Year {yr}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category Filter */}
              <div className="md:col-span-3">
                <select
                  aria-label="Filter by Category"
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-3 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:bg-white focus:border-[#0d281e] cursor-pointer"
                >
                  <option value="all">All Categories</option>
                  {effectiveCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Office Filter */}
              <div className="md:col-span-2">
                <select
                  aria-label="Filter by Office"
                  value={selectedOffice}
                  onChange={(e) => {
                    setSelectedOffice(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-3 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:bg-white focus:border-[#0d281e] cursor-pointer"
                >
                  <option value="all">All Offices</option>
                  {availableOffices.map((off) => (
                    <option key={off} value={off}>
                      {off}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs text-stone-600">
                <span>
                  Showing <strong className="font-mono tabular-nums text-[#0d281e]">{filteredRecords.length}</strong> matching records
                </span>
                <button
                  onClick={handleClearFilters}
                  className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        )}

        {/* Color-Accented 4-Metric Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 agri-card rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-stone-200 overflow-hidden">
          <div className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500">Training Records</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#0d281e] flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[#071710] font-mono tabular-nums mt-2">
              {summary.totalRecords.toLocaleString()}
            </div>
            <p className="text-[11px] text-stone-500 mt-1">Directory entries</p>
          </div>

          <div className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500">Employees</span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[#071710] font-mono tabular-nums mt-2">
              {summary.uniqueEmployees.toLocaleString()}
            </div>
            <p className="text-[11px] text-stone-500 mt-1">Staff represented</p>
          </div>

          <div className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500">Training Hours</span>
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[#071710] font-mono tabular-nums mt-2">
              {summary.totalHours.toLocaleString()} <span className="text-xs font-normal text-stone-500">hrs</span>
            </div>
            <p className="text-[11px] text-stone-500 font-mono tabular-nums mt-1">
              {summary.avgHoursPerStaff} hrs avg per staff
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500">Completed</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-100/80 text-emerald-800 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[#0d281e] font-mono tabular-nums mt-2">
              {summary.completedCount.toLocaleString()}
            </div>
            <div className="mt-1.5 flex items-center space-x-2">
              <div className="flex-1 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full"
                  style={{ width: `${summary.completionPct}%` }}
                />
              </div>
              <span className="text-[11px] font-mono tabular-nums font-semibold text-emerald-800">
                {summary.completionPct}%
              </span>
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* TAB 1: ALL RECORDS (READ-ONLY TABLE)                             */}
        {/* ================================================================ */}
        {activeTab === 'records' && (
          <div className="agri-card rounded-xl overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-[#eef4ee] via-[#f5f7f4] to-white border-b border-stone-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#071710]">
                  Training Records List
                </h2>
                <p className="text-[11px] text-stone-500">
                  Click any row to view full training details
                </p>
              </div>
              <span className="text-xs text-[#0d281e] font-semibold font-mono tabular-nums">
                {filteredRecords.length} total
              </span>
            </div>

            {paginatedRecords.length === 0 ? (
              <div className="py-14 px-4 text-center space-y-2">
                <p className="text-sm font-semibold text-stone-800">No training records match your search</p>
                <p className="text-xs text-stone-500">Try clearing or adjusting your filters above.</p>
                {hasActiveFilters && (
                  <button
                    onClick={handleClearFilters}
                    className="mt-2 px-4 py-2 text-xs font-semibold bg-[#0d281e] text-white rounded-lg cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#f4f7f4] border-b border-stone-200 text-[#071710] font-semibold">
                      <th className="py-3 px-4">Employee</th>
                      <th className="py-3 px-4">Office</th>
                      <th className="py-3 px-4">Training Course</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4 text-right">Hours</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {paginatedRecords.map((rec) => (
                      <tr
                        key={rec.id}
                        onClick={() => onViewRecord(rec)}
                        className="hover:bg-[#f8faf7] transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-4 font-semibold text-stone-900 whitespace-nowrap">
                          {rec.employeeName}
                        </td>
                        <td className="py-3.5 px-4 text-stone-600 whitespace-nowrap">
                          {rec.department}
                        </td>
                        <td className="py-3.5 px-4 text-stone-800 max-w-xs truncate" title={rec.courseTitle}>
                          {rec.courseTitle}
                        </td>
                        <td className="py-3.5 px-4 text-emerald-800 font-medium whitespace-nowrap">
                          {rec.category}
                        </td>
                        <td className="py-3.5 px-4 text-stone-500 font-mono tabular-nums whitespace-nowrap">
                          {rec.completionDate || rec.startDate}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0d281e] whitespace-nowrap">
                          {rec.durationHours} hrs
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-xs font-semibold ${
                              rec.status === 'Completed'
                                ? 'text-emerald-700'
                                : rec.status === 'Overdue'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {rec.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onViewRecord(rec);
                            }}
                            className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
                          >
                            View →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Simple Pagination */}
            {totalPages > 1 && (
              <div className="px-5 py-3 border-t border-stone-200 bg-[#f4f7f4] flex items-center justify-between text-xs text-stone-600">
                <span className="font-mono tabular-nums">
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center px-3 py-1.5 bg-white border border-stone-300 rounded-md disabled:opacity-40 hover:bg-stone-50 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center px-3 py-1.5 bg-white border border-stone-300 rounded-md disabled:opacity-40 hover:bg-stone-50 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5 ml-1" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: EMPLOYEES DIRECTORY (READ-ONLY)                           */}
        {/* ================================================================ */}
        {activeTab === 'employees' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Employee List */}
            <div className="lg:col-span-5 agri-card rounded-xl overflow-hidden flex flex-col max-h-[600px]">
              <div className="px-4 py-3 border-b border-stone-200 bg-[#f4f7f4] flex items-center justify-between text-xs">
                <span className="font-bold text-[#071710]">Employees ({employeeDirectory.length})</span>
                <span className="text-stone-500">Select to view</span>
              </div>
              <div className="overflow-y-auto divide-y divide-stone-100">
                {employeeDirectory.length === 0 ? (
                  <div className="p-8 text-center text-xs text-stone-500">
                    No employees match your filter.
                  </div>
                ) : (
                  employeeDirectory.map((emp) => {
                    const isSelected = activeEmployee?.name === emp.name;
                    const initials = emp.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();

                    return (
                      <button
                        key={emp.name}
                        type="button"
                        onClick={() => setSelectedEmployeeName(emp.name)}
                        className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-r from-[#0d281e] to-[#163f2f] text-white'
                            : 'hover:bg-[#f8faf7] text-stone-900'
                        }`}
                      >
                        <div className="flex items-center space-x-3 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                              isSelected
                                ? 'bg-[#dfb76c] text-[#071710]'
                                : 'bg-emerald-50 text-[#0d281e] border border-emerald-200'
                            }`}
                          >
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">{emp.name}</div>
                            <div
                              className={`text-xs truncate mt-0.5 ${
                                isSelected ? 'text-stone-300' : 'text-stone-500'
                              }`}
                            >
                              {emp.office}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`text-xs font-mono tabular-nums font-bold ${
                              isSelected ? 'text-[#dfb76c]' : 'text-[#0d281e]'
                            }`}
                          >
                            {emp.totalHours} hrs
                          </div>
                          <div
                            className={`text-[11px] font-mono tabular-nums ${
                              isSelected ? 'text-stone-300' : 'text-stone-400'
                            }`}
                          >
                            {emp.records.length} {emp.records.length === 1 ? 'record' : 'records'}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Selected Employee Read-Only Trainings */}
            <div className="lg:col-span-7 agri-card rounded-xl overflow-hidden">
              {activeEmployee ? (
                <div>
                  <div className="bg-gradient-to-r from-[#eef4ee] via-[#f5f7f4] to-white px-5 sm:px-6 py-5 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-[#071710] font-classic">
                        {activeEmployee.name}
                      </h2>
                      <p className="text-xs text-stone-600 mt-0.5">
                        {activeEmployee.office}
                        {activeEmployee.position ? ` · ${activeEmployee.position}` : ''}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <div className="text-xl font-bold text-[#0d281e] font-mono tabular-nums">
                        {activeEmployee.totalHours} hrs
                      </div>
                      <div className="text-xs text-stone-600 font-mono tabular-nums">
                        {activeEmployee.completedCount} of {activeEmployee.records.length} completed
                      </div>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6">
                    <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                      {activeEmployee.records.map((rec) => (
                        <div
                          key={rec.id}
                          onClick={() => onViewRecord(rec)}
                          className="p-3.5 rounded-lg border border-stone-200 hover:border-[#0d281e]/40 hover:bg-[#f8faf7] transition-colors cursor-pointer flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-semibold text-stone-900 truncate">
                              {rec.courseTitle}
                            </div>
                            <div className="text-xs text-stone-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                              <span className="text-emerald-800 font-medium">{rec.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {rec.completionDate || rec.startDate}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums font-medium text-stone-700">
                                {rec.durationHours} hrs
                              </span>
                            </div>
                          </div>
                          <span
                            className={`text-xs font-semibold shrink-0 ${
                              rec.status === 'Completed'
                                ? 'text-emerald-700'
                                : rec.status === 'Overdue'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {rec.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-16 text-center text-sm text-stone-500">
                  Select an employee from the list to view their training records.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: CATEGORIES DIRECTORY (READ-ONLY)                          */}
        {/* ================================================================ */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categoryDirectory.map((cat) => {
              const visual = getCategoryVisual(cat.code, cat.name);
              const sharePct = Math.max(4, Math.round((cat.totalHours / maxCategoryHours) * 100));

              return (
                <div
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.name);
                    setActiveTab('records');
                    setCurrentPage(1);
                  }}
                  className="agri-card rounded-xl p-5 hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-9 h-9 rounded-lg border flex items-center justify-center ${visual.iconWell}`}>
                        <Sprout className="w-4 h-4" />
                      </div>
                      <span className={`font-mono text-xs font-bold ${visual.codeColor}`}>
                        {cat.code}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#071710] font-classic">{cat.name}</h3>
                    <p className="text-xs text-stone-600 mt-1.5 leading-relaxed line-clamp-2">
                      {cat.description}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${visual.barColor}`}
                        style={{ width: `${cat.totalHours > 0 ? sharePct : 0}%` }}
                      />
                    </div>
                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                      <span className="text-stone-600 font-mono tabular-nums">
                        {cat.recordCount} records · <strong className="text-[#071710]">{cat.totalHours} hrs</strong>
                      </span>
                      <span className="font-semibold text-[#0d281e] inline-flex items-center group-hover:translate-x-0.5 transition-transform">
                        Explore <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 4: BY YEAR DIRECTORY (READ-ONLY)                             */}
        {/* ================================================================ */}
        {activeTab === 'years' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {yearDirectory.map((yr) => {
              const yrPct =
                yr.recordCount > 0 ? Math.round((yr.completedCount / yr.recordCount) * 100) : 0;
              const isCurrent = yr.year === '2026';

              return (
                <div
                  key={yr.year}
                  onClick={() => {
                    setSelectedYear(yr.year);
                    setActiveTab('records');
                    setCurrentPage(1);
                  }}
                  className={`agri-card rounded-xl overflow-hidden hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between group ${
                    isCurrent ? 'border-[#0d281e]/40' : ''
                  }`}
                >
                  <div>
                    <div className="bg-gradient-to-r from-[#eef4ee] via-[#f5f7f4] to-white px-5 py-4 border-b border-stone-200 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-medium text-stone-500 block">
                          Calendar Year
                        </span>
                        <div className="text-2xl font-bold text-[#071710] font-mono tabular-nums">
                          {yr.year}
                        </div>
                      </div>
                      <div className="w-9 h-9 rounded-lg bg-[#0d281e] text-[#dfb76c] flex items-center justify-center shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                    </div>

                    <div className="p-5 space-y-2 text-xs text-stone-600">
                      <div className="flex justify-between">
                        <span>Employees Trained</span>
                        <span className="font-mono tabular-nums font-semibold text-stone-900">
                          {yr.uniqueEmployees}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Records</span>
                        <span className="font-mono tabular-nums font-semibold text-stone-900">
                          {yr.recordCount}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Hours</span>
                        <span className="font-mono tabular-nums font-semibold text-[#0d281e]">
                          {yr.totalHours} hrs
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Completed</span>
                        <span className="font-mono tabular-nums font-semibold text-emerald-700">
                          {yr.completedCount} ({yrPct}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 space-y-3">
                    <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0d281e] rounded-full"
                        style={{ width: `${yrPct}%` }}
                      />
                    </div>
                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs font-semibold text-[#0d281e]">
                      <span>View {yr.year} Records</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
