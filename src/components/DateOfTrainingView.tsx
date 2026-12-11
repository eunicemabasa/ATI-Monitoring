import React, { useState, useMemo, useEffect } from 'react';
import { TrainingRecord } from '../types';
import { getTypeOfLd } from '../utils/analytics';
import { AddYearModal } from './AddYearModal';
import { DeleteYearConfirmModal } from './DeleteYearConfirmModal';
import {
  Calendar,
  Users,
  CheckCircle2,
  Building2,
  ChevronRight,
  ArrowUpDown,
  Inbox,
  Search,
  X,
  Plus,
  Trash2,
} from 'lucide-react';

interface DateOfTrainingViewProps {
  records: TrainingRecord[];
  isSuperAdmin?: boolean;
  onViewRecord: (record: TrainingRecord) => void;
  onOpenAddModal?: () => void;
  customYears?: string[];
  removedYears?: string[];
  onAddYear?: (year: string) => void;
  onRemoveYear?: (year: string) => void;
  initialSearch?: string;
  selectedYear?: string;
  onSelectYear?: (year: string) => void;
}

export const DateOfTrainingView: React.FC<DateOfTrainingViewProps> = ({
  records,
  isSuperAdmin = false,
  onViewRecord,
  onOpenAddModal,
  customYears = [],
  removedYears = [],
  onAddYear,
  onRemoveYear,
  initialSearch = '',
  selectedYear: propSelectedYear,
  onSelectYear,
}) => {
  const [internalSelectedYear, setInternalSelectedYear] = useState<string>(propSelectedYear || 'all');
  const [sortAscending, setSortAscending] = useState<boolean>(true); // Default starts with 2024
  const [search, setSearch] = useState<string>(initialSearch);
  const [isAddYearModalOpen, setIsAddYearModalOpen] = useState(false);
  const [yearPendingRemoval, setYearPendingRemoval] = useState<{
    year: string;
    recordsCount: number;
  } | null>(null);

  useEffect(() => {
    if (propSelectedYear) {
      setInternalSelectedYear(propSelectedYear);
    }
  }, [propSelectedYear]);

  const selectedYear = propSelectedYear || internalSelectedYear;
  const handleSelectYear = (yr: string) => {
    setInternalSelectedYear(yr);
    if (onSelectYear) {
      onSelectYear(yr);
    }
  };

  const handleAddYearSubmit = (yr: string) => {
    if (onAddYear) {
      onAddYear(yr);
    }
    handleSelectYear(yr);
  };

  // Base monitoring years: strictly 2024, 2025, 2026 (current year).
  const BASE_YEARS = ['2024', '2025', '2026'];

  const availableYears = useMemo(() => {
    const fromRecords = Array.from(
      new Set(
        records
          .map((r) => (r.completionDate || r.startDate || '').substring(0, 4))
          .filter((y) => y && /^\d{4}$/.test(y) && parseInt(y, 10) >= 2024)
      )
    );

    // Baseline years 2024, 2025, 2026 are standard monitoring years. Custom/additional years like 2027 can be included and managed.
    const validCustom = customYears.filter((yr) => !removedYears.includes(yr));
    const merged = Array.from(new Set([...BASE_YEARS, ...fromRecords, ...validCustom]));

    return merged.sort((a, b) => {
      const diff = parseInt(a, 10) - parseInt(b, 10);
      return sortAscending ? diff : -diff;
    });
  }, [records, customYears, removedYears, sortAscending]);

  // Group records by year
  const recordsByYear = useMemo(() => {
    return availableYears.map((yearStr) => {
      const yearRecords = records.filter((r) => {
        const d = r.completionDate || r.startDate || '';
        if (!d.startsWith(yearStr)) return false;

        if (search.trim()) {
          const q = search.toLowerCase();
          const matches =
            r.employeeName.toLowerCase().includes(q) ||
            (r.employeeId && r.employeeId.toLowerCase().includes(q)) ||
            (r.employeeEmail && r.employeeEmail.toLowerCase().includes(q)) ||
            (r.jobTitle && r.jobTitle.toLowerCase().includes(q)) ||
            r.courseTitle.toLowerCase().includes(q) ||
            (r.department && r.department.toLowerCase().includes(q)) ||
            (r.provider && r.provider.toLowerCase().includes(q)) ||
            (r.category && r.category.toLowerCase().includes(q)) ||
            (r.typeOfLd && r.typeOfLd.toLowerCase().includes(q));
          if (!matches) return false;
        }

        return true;
      });

      const totalHours = yearRecords.reduce((sum, r) => sum + (r.durationHours || 0), 0);
      const uniqueEmployees = new Set<string>(yearRecords.map((r) => r.employeeName));
      const completedCount = yearRecords.filter((r) => r.status === 'Completed').length;
      const isCustom = customYears.includes(yearStr);

      return {
        year: yearStr,
        totalHours,
        records: yearRecords,
        uniqueEmployees,
        completedCount,
        isStartYear: yearStr === '2024',
        isCustom,
      };
    });
  }, [availableYears, records, search, customYears]);

  // Display groups based on selection
  const displayedGroups = useMemo(() => {
    const list = selectedYear === 'all' ? recordsByYear : recordsByYear.filter((g) => g.year === selectedYear);
    // When searching, only show years that actually have matching records
    if (search.trim()) {
      return list.filter((g) => g.records.length > 0);
    }
    return list;
  }, [recordsByYear, selectedYear, search]);

  const handlePromptRemoveYear = (yearStr: string, recordsCount: number) => {
    setYearPendingRemoval({
      year: yearStr,
      recordsCount,
    });
  };

  const handleConfirmRemoveYear = (yearStr: string) => {
    if (onRemoveYear) {
      onRemoveYear(yearStr);
    }
    if (selectedYear === yearStr) {
      handleSelectYear('all');
    }
    setYearPendingRemoval(null);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#071710] tracking-tight font-classic">
            Training Records by Year
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Annual L&amp;D participation and hours from 2024 to present.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          {isSuperAdmin && !availableYears.includes('2027') && (
            <button
              onClick={() => handleAddYearSubmit('2027')}
              id="dateview-include-2027-btn"
              className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-stone-50 text-[#0d281e] border border-stone-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Include 2027</span>
            </button>
          )}

          {isSuperAdmin && (
            <button
              onClick={() => setIsAddYearModalOpen(true)}
              id="dateview-add-year-btn"
              className="inline-flex items-center space-x-1.5 px-3 py-2 bg-[#0d281e] hover:bg-[#153e2e] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#dfb76c]" />
              <span>Add Year</span>
            </button>
          )}

          <button
            onClick={() => setSortAscending((prev) => !prev)}
            className="inline-flex items-center space-x-1 px-2.5 py-2 rounded-lg bg-white hover:bg-stone-50 text-stone-700 text-xs font-medium transition-colors cursor-pointer border border-stone-300"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-stone-500" />
            <span>{sortAscending ? 'Oldest First' : 'Latest First'}</span>
          </button>
        </div>
      </div>

      {/* Year Selector & Search Bar */}
      <div className="agri-card rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 md:pb-0">
          <button
            id="date-filter-all-years"
            onClick={() => handleSelectYear('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer shrink-0 ${
              selectedYear === 'all'
                ? 'bg-[#0d281e] text-white font-semibold'
                : 'bg-[#f4f7f4] text-stone-700 hover:text-[#071710] hover:bg-[#e8efe8]'
            }`}
          >
            All Years
          </button>

          {availableYears.map((yr) => {
            const isSelected = selectedYear === yr;
            const isCustom = customYears.includes(yr);
            const yrRecordsCount = records.filter((r) => {
              const d = r.completionDate || r.startDate || '';
              return d.startsWith(yr);
            }).length;

            return (
              <div key={yr} className="inline-flex items-center shrink-0">
                <button
                  id={`date-filter-year-${yr}`}
                  onClick={() => handleSelectYear(yr)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0d281e] text-white font-semibold'
                      : 'text-stone-600 hover:text-[#071710] hover:bg-stone-100'
                  }`}
                >
                  {yr}
                </button>

                {isSuperAdmin && onRemoveYear && isCustom && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePromptRemoveYear(yr, yrRecordsCount);
                    }}
                    className="p-1 text-stone-400 hover:text-rose-600 transition-colors cursor-pointer rounded hover:bg-rose-50"
                    title={`Remove Year ${yr}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="dateview-search-input"
            type="text"
            placeholder="Search within records..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-7 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:bg-white focus:border-[#0d281e] text-slate-800 transition-colors placeholder:text-stone-400"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5 cursor-pointer"
              title="Clear search"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Year Groups */}
      <div className="space-y-5">
        {displayedGroups.length === 0 ? (
          <div className="p-12 agri-card rounded-xl text-center text-stone-500 text-xs space-y-3">
            <Calendar className="w-7 h-7 text-stone-300 mx-auto" />
            <p className="font-semibold text-slate-800 text-sm">
              {search ? `No training records found for "${search}"` : 'No monitoring years active.'}
            </p>
            {search && (
              <button
                onClick={() => setSearch('')}
                className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
              >
                Clear search filter
              </button>
            )}
          </div>
        ) : (
          displayedGroups.map((group) => (
            <div
              key={group.year}
              id={`group-year-${group.year}`}
              className="agri-card rounded-xl overflow-hidden"
            >
              {/* Warm Botanical Emerald-Tinted Header */}
              <div className="bg-gradient-to-r from-[#eef4ee] via-[#f5f7f4] to-white border-b border-stone-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-lg bg-[#0d281e] text-[#dfb76c] flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold font-classic text-[#071710]">
                      Year {group.year}
                    </h2>
                    <p className="text-xs text-stone-600 font-mono tabular-nums">
                      {group.records.length} {group.records.length === 1 ? 'record' : 'records'} ·{' '}
                      <strong className="text-[#0d281e]">{group.totalHours} hrs</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <div className="flex items-center space-x-1.5 text-stone-600">
                    <Users className="w-3.5 h-3.5 text-[#0d281e]" />
                    <span>Employees:</span>
                    <span className="font-bold text-slate-900 font-mono tabular-nums">
                      {group.uniqueEmployees.size}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5 text-stone-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Completed:</span>
                    <span className="font-bold text-emerald-700 font-mono tabular-nums">
                      {group.completedCount}
                    </span>
                  </div>

                  {isSuperAdmin && onRemoveYear && group.isCustom && (
                    <button
                      id={`remove-year-btn-${group.year}`}
                      onClick={() => handlePromptRemoveYear(group.year, group.records.length)}
                      className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove Year
                    </button>
                  )}
                </div>
              </div>

              {/* Records Table */}
              <div>
                {group.records.length === 0 ? (
                  <div className="py-8 px-4 text-center text-stone-500 space-y-2.5">
                    <Inbox className="w-7 h-7 text-stone-300 mx-auto" />
                    <p className="text-xs font-medium text-stone-600">
                      No training records logged for {group.year} yet.
                    </p>
                    {isSuperAdmin && onOpenAddModal && (
                      <button
                        onClick={onOpenAddModal}
                        className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#0d281e] text-white text-xs font-medium cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Record</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-stone-50/80 border-b border-stone-200 text-stone-600 font-semibold">
                          <th className="py-3 px-4">Employee</th>
                          <th className="py-3 px-4">Office</th>
                          <th className="py-3 px-4">Training Course</th>
                          <th className="py-3 px-4">Type of L&amp;D</th>
                          <th className="py-3 px-4 text-right">Hours</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {group.records.map((rec) => {
                          const typeOfLd = getTypeOfLd(rec);
                          return (
                            <tr
                              key={rec.id}
                              onClick={() => onViewRecord(rec)}
                              className="hover:bg-stone-50/70 transition-colors cursor-pointer"
                            >
                              <td className="py-3 px-4">
                                <p className="font-semibold text-slate-900">{rec.employeeName}</p>
                                {rec.jobTitle && (
                                  <p className="text-[11px] text-stone-500">{rec.jobTitle}</p>
                                )}
                              </td>
                              <td className="py-3 px-4 text-stone-600">{rec.department}</td>
                              <td className="py-3 px-4 max-w-[280px]">
                                <p className="font-medium text-slate-800 line-clamp-1">{rec.courseTitle}</p>
                                {rec.provider && <p className="text-[11px] text-stone-400">{rec.provider}</p>}
                              </td>
                              <td className="py-3 px-4 text-stone-600">{typeOfLd}</td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-800">
                                {rec.durationHours} hrs
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`font-medium ${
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
                              <td className="py-3 px-4 text-right">
                                <span className="text-xs font-semibold text-[#0d281e] hover:underline inline-flex items-center gap-0.5">
                                  View <ChevronRight className="w-3.5 h-3.5" />
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Year Modal */}
      <AddYearModal
        isOpen={isAddYearModalOpen}
        onClose={() => setIsAddYearModalOpen(false)}
        existingYears={availableYears}
        onAddYear={handleAddYearSubmit}
      />

      {/* Delete Year Confirmation Modal */}
      <DeleteYearConfirmModal
        year={yearPendingRemoval ? yearPendingRemoval.year : null}
        recordsCount={yearPendingRemoval ? yearPendingRemoval.recordsCount : 0}
        isOpen={Boolean(yearPendingRemoval)}
        onClose={() => setYearPendingRemoval(null)}
        onConfirmDelete={handleConfirmRemoveYear}
      />
    </div>
  );
};
