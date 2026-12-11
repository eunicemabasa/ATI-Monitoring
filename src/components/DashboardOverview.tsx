import React, { useState, useMemo } from 'react';
import { TrainingRecord, VisitorLog, ActivityLog } from '../types';
import { getDepartmentSummaries } from '../utils/analytics';
import {
  Clock,
  Users,
  BookOpen,
  CheckCircle2,
  ArrowUpDown,
  ChevronRight,
  FileSpreadsheet,
} from 'lucide-react';
import { NavTab } from './Sidebar';

interface DashboardOverviewProps {
  records: TrainingRecord[];
  isSuperAdmin?: boolean;
  onSelectTab: (tab: NavTab) => void;
  onFilterByCategory: (category: string) => void;
  onFilterByDepartment: (dept: string) => void;
  onFilterByStatus: (status: string) => void;
  onViewRecord: (record: TrainingRecord) => void;
  onNavigateToYear?: (year: string) => void;
  onOpenExportToSheets?: () => void;
  customYears?: string[];
  removedYears?: string[];
  onAddYear?: (year: string) => void;
  lastVisitor?: VisitorLog | null;
  recentActivities?: ActivityLog[];
  onOpenVisitorHistory?: () => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  records,
  onSelectTab,
  onFilterByDepartment,
  onViewRecord,
  onNavigateToYear,
  onOpenExportToSheets,
  customYears = [],
  removedYears = [],
}) => {
  const [sortAscending, setSortAscending] = useState<boolean>(true);

  const handleOpenYear = (year: string) => {
    if (onNavigateToYear) {
      onNavigateToYear(year);
    } else {
      onSelectTab('date-of-training');
    }
  };

  const START_YEAR = 2024;
  const BASE_YEARS = ['2024', '2025', '2026'];

  const yearStatsList = useMemo(() => {
    const recordedYears = records
      .map((r) => (r.completionDate || r.startDate || '').substring(0, 4))
      .filter((y) => y && /^\d{4}$/.test(y) && parseInt(y, 10) >= 2024);

    const merged = Array.from(new Set([...BASE_YEARS, ...recordedYears, ...customYears]))
      .filter((yr) => !removedYears.includes(yr));
    const sorted = merged.map(Number).sort((a, b) => (sortAscending ? a - b : b - a));

    return sorted.map((yearNum) => {
      const yearStr = String(yearNum);
      const yearRecords = records.filter((r) => {
        const d = r.completionDate || r.startDate || '';
        return d.startsWith(yearStr);
      });

      const totalHours = yearRecords.reduce((sum, r) => sum + (r.durationHours || 0), 0);
      const completedCount = yearRecords.filter((r) => r.status === 'Completed').length;
      const uniqueEmployeeCount = new Set(yearRecords.map((r) => r.employeeName)).size;

      return {
        year: yearStr,
        totalHours,
        recordCount: yearRecords.length,
        completedCount,
        uniqueEmployeeCount,
      };
    });
  }, [records, sortAscending, customYears, removedYears]);

  const activeRecords = useMemo(() => {
    return records.filter((r) => {
      const d = r.completionDate || r.startDate || '';
      const yr = parseInt(d.substring(0, 4), 10);
      return isNaN(yr) || yr >= START_YEAR;
    });
  }, [records]);

  const kpis = useMemo(() => {
    const uniqueEmployees = new Set(activeRecords.map((r) => r.employeeName)).size;
    const totalHours = activeRecords.reduce((sum, r) => sum + (r.durationHours || 0), 0);
    const completedCount = activeRecords.filter((r) => r.status === 'Completed').length;
    return {
      totalRecords: activeRecords.length,
      uniqueEmployees,
      totalHours,
      completedCount,
    };
  }, [activeRecords]);

  const departmentSummaries = useMemo(() => getDepartmentSummaries(activeRecords), [activeRecords]);

  const recentCompleted = useMemo(() => {
    return activeRecords
      .filter((r) => r.status === 'Completed')
      .slice(0, 6);
  }, [activeRecords]);

  const completionRatePct =
    kpis.totalRecords > 0 ? Math.round((kpis.completedCount / kpis.totalRecords) * 100) : 0;
  const avgHoursPerStaff =
    kpis.uniqueEmployees > 0 ? (kpis.totalHours / kpis.uniqueEmployees).toFixed(1) : '0';

  return (
    <div className="space-y-6 pb-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#071710] tracking-tight font-classic">
            Training Summary
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Overview of training hours, annual participation, and completed records from 2024 onward.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => setSortAscending((prev) => !prev)}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-white hover:bg-stone-50 text-stone-700 text-xs font-medium border border-stone-200 cursor-pointer transition-colors"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#0d281e]" />
            <span>{sortAscending ? 'Oldest Year First' : 'Newest Year First'}</span>
          </button>

          {onOpenExportToSheets && (
            <button
              id="dashboard-export-sheets-btn"
              onClick={onOpenExportToSheets}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-[#0d281e] hover:bg-[#153e2e] text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#dfb76c]" />
              <span>Export Excel</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-Metric Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 agri-card rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-stone-200 overflow-hidden">
        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Total Records</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#0d281e] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[#071710] font-mono tabular-nums mt-2">
            {kpis.totalRecords.toLocaleString()}
          </div>
          <p className="text-[11px] text-stone-500 mt-1">Logged training entries</p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Employees Trained</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[#071710] font-mono tabular-nums mt-2">
            {kpis.uniqueEmployees.toLocaleString()}
          </div>
          <p className="text-[11px] text-stone-500 mt-1">Active personnel roster</p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Training Hours</span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-800 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[#071710] font-mono tabular-nums mt-2">
            {kpis.totalHours.toLocaleString()} <span className="text-xs font-normal text-stone-500">hrs</span>
          </div>
          <p className="text-[11px] text-stone-500 font-mono tabular-nums mt-1">
            {avgHoursPerStaff} hrs avg per staff
          </p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Completed</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100/80 text-emerald-800 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[#0d281e] font-mono tabular-nums mt-2">
            {kpis.completedCount.toLocaleString()}
          </div>
          <div className="mt-1.5 flex items-center space-x-2">
            <div className="flex-1 h-1.5 bg-stone-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full"
                style={{ width: `${completionRatePct}%` }}
              />
            </div>
            <span className="text-[11px] font-mono tabular-nums font-semibold text-emerald-800">
              {completionRatePct}%
            </span>
          </div>
        </div>
      </div>

      {/* Annual Summary Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#071710]">By Calendar Year</h3>
          <button
            onClick={() => handleOpenYear('all')}
            className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
          >
            View all years →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {yearStatsList.map((yStat) => {
            const yrPct =
              yStat.recordCount > 0
                ? Math.round((yStat.completedCount / yStat.recordCount) * 100)
                : 0;
            const isCurrentYear = yStat.year === '2026';

            return (
              <button
                key={yStat.year}
                id={`metric-year-${yStat.year}`}
                onClick={() => handleOpenYear(yStat.year)}
                className={`agri-card rounded-xl p-5 text-left cursor-pointer group hover:-translate-y-0.5 ${
                  isCurrentYear ? 'border-[#0d281e]/35 bg-gradient-to-b from-[#f6faf7] to-white' : ''
                }`}
              >
                <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                  <div>
                    <span className="text-xl font-bold text-[#071710] font-mono tabular-nums block">
                      {yStat.year}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-stone-500">
                      {yStat.totalHours.toLocaleString()} total hrs
                    </span>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-[#f2f6f3] text-[#0d281e] group-hover:bg-[#0d281e] group-hover:text-[#dfb76c] transition-colors flex items-center justify-center">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-stone-600">
                  <div className="flex justify-between">
                    <span>Employees</span>
                    <span className="font-mono tabular-nums font-semibold text-stone-900">
                      {yStat.uniqueEmployeeCount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Records</span>
                    <span className="font-mono tabular-nums font-semibold text-stone-900">
                      {yStat.recordCount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Completed</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">
                      {yStat.completedCount} ({yrPct}%)
                    </span>
                  </div>
                </div>

                <div className="mt-3.5 w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0d281e] rounded-full transition-all"
                    style={{ width: `${yrPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Office / Department Summary Table */}
      <div className="agri-card rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#f4f7f4] border-b border-stone-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#071710]">Office &amp; Operating Units</h3>
            <p className="text-xs text-stone-500">Click an office to inspect its staff records</p>
          </div>
          <button
            onClick={() => onSelectTab('office')}
            className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
          >
            View all offices →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-50/80 border-b border-stone-200 text-stone-600 font-semibold">
                <th className="py-3 px-5">Office / Unit</th>
                <th className="py-3 px-4 text-right">Personnel</th>
                <th className="py-3 px-4 text-right">Records</th>
                <th className="py-3 px-4 text-right">Total Hours</th>
                <th className="py-3 px-5 text-right">Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {departmentSummaries.slice(0, 6).map((dept) => (
                <tr
                  key={dept.department}
                  onClick={() => {
                    onFilterByDepartment(dept.department);
                    onSelectTab('office');
                  }}
                  className="hover:bg-[#f8faf7] transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-5 font-semibold text-stone-900">{dept.department}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-stone-700">
                    {dept.uniqueParticipants}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-stone-700">
                    {dept.totalRecords}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0d281e]">
                    {dept.completedHours} hrs
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums text-stone-700">
                    <div className="inline-flex items-center justify-end space-x-2">
                      <div className="hidden sm:block w-16 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full"
                          style={{ width: `${dept.completionRate}%` }}
                        />
                      </div>
                      <span className="w-9 text-right font-semibold text-stone-800">
                        {dept.completionRate}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Completed Records Table */}
      <div className="agri-card rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#f4f7f4] border-b border-stone-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#071710]">Recent Completed Trainings</h3>
            <p className="text-xs text-stone-500">Latest completed entries across all offices</p>
          </div>
          <button
            onClick={() => onSelectTab('name')}
            className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
          >
            All employees →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-50/80 border-b border-stone-200 text-stone-600 font-semibold">
                <th className="py-3 px-5">Employee</th>
                <th className="py-3 px-4">Office</th>
                <th className="py-3 px-4">Training Course</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Hours</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {recentCompleted.map((record) => (
                <tr
                  key={record.id}
                  onClick={() => onViewRecord(record)}
                  className="hover:bg-[#f8faf7] transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-5 font-semibold text-stone-900 whitespace-nowrap">
                    {record.employeeName}
                  </td>
                  <td className="py-3.5 px-4 text-stone-600 whitespace-nowrap">
                    {record.department}
                  </td>
                  <td className="py-3.5 px-4 text-stone-800 max-w-xs truncate" title={record.courseTitle}>
                    {record.courseTitle}
                  </td>
                  <td className="py-3.5 px-4 text-emerald-800 font-medium whitespace-nowrap">
                    {record.category}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0d281e] whitespace-nowrap">
                    {record.durationHours} hrs
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-stone-500 whitespace-nowrap">
                    {record.completionDate || record.startDate}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewRecord(record);
                      }}
                      className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
