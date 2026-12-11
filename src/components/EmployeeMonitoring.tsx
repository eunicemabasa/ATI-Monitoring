import React, { useState, useMemo } from 'react';
import { TrainingRecord, EmployeeSummary } from '../types';
import { getEmployeeSummaries } from '../utils/analytics';
import { exportRecordsToCsv } from '../utils/csv';
import {
  Users,
  Search,
  Clock,
  Download,
  ChevronDown,
  ChevronUp,
  Award,
  ShieldCheck,
  ShieldAlert,
  X,
} from 'lucide-react';

interface EmployeeMonitoringProps {
  records: TrainingRecord[];
  onViewRecord: (record: TrainingRecord) => void;
}

export const EmployeeMonitoring: React.FC<EmployeeMonitoringProps> = ({
  records,
  onViewRecord,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [complianceFilter, setComplianceFilter] = useState<'all' | 'compliant' | 'attention'>('all');
  const [expandedEmployeeId, setExpandedEmployeeId] = useState<string | null>(null);

  const employeeSummaries = useMemo(() => {
    return getEmployeeSummaries(records);
  }, [records]);

  // Extract unique departments
  const departments = useMemo(() => {
    return Array.from(new Set(employeeSummaries.map((e) => e.department))).sort();
  }, [employeeSummaries]);

  // Filter employees
  const filteredEmployees = useMemo(() => {
    return employeeSummaries.filter((emp) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matches =
          emp.name.toLowerCase().includes(q) ||
          emp.employeeId.toLowerCase().includes(q) ||
          emp.email.toLowerCase().includes(q) ||
          emp.jobTitle.toLowerCase().includes(q) ||
          emp.department.toLowerCase().includes(q) ||
          emp.records.some(
            (r) =>
              r.courseTitle.toLowerCase().includes(q) ||
              r.category.toLowerCase().includes(q) ||
              (r.certificateId && r.certificateId.toLowerCase().includes(q))
          );
        if (!matches) return false;
      }

      if (departmentFilter !== 'all' && emp.department !== departmentFilter) {
        return false;
      }

      if (complianceFilter === 'compliant' && !emp.mandatoryCompliant) {
        return false;
      }
      if (complianceFilter === 'attention' && emp.mandatoryCompliant && emp.overdueCount === 0) {
        return false;
      }

      return true;
    });
  }, [employeeSummaries, searchQuery, departmentFilter, complianceFilter]);

  // Aggregate stats
  const totalEmployees = employeeSummaries.length;
  const compliantCount = employeeSummaries.filter((e) => e.mandatoryCompliant).length;
  const avgHours = totalEmployees > 0
    ? Math.round((employeeSummaries.reduce((sum, e) => sum + e.totalHours, 0) / totalEmployees) * 10) / 10
    : 0;
  const meetingTargetCount = employeeSummaries.filter((e) => e.totalHours >= e.annualTargetHours).length;

  const handleExportEmployeeTranscript = (emp: EmployeeSummary) => {
    exportRecordsToCsv(emp.records, `Training_Transcript_${emp.employeeId}_${emp.name.replace(/\s+/g, '_')}.csv`);
  };

  return (
    <div className="space-y-6">
      {/* Top Employee Monitoring Metric Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-5 border border-[#133a2b]/15 shadow-2xs hover:border-[#c5a059]/40 transition-all">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Average Training Hours</span>
            <Clock className="w-4 h-4 text-[#1b4332]" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-classic mt-2">{avgHours} hrs</p>
          <p className="text-[11px] text-stone-500 mt-1">
            Against standard 40.0 hr corporate target
          </p>
        </div>

        <div className="bg-white rounded-xl p-5 border border-[#133a2b]/15 shadow-2xs hover:border-[#c5a059]/40 transition-all">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Mandatory Compliance</span>
            <ShieldCheck className="w-4 h-4 text-[#c5a059]" />
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-slate-900 font-classic">
              {totalEmployees > 0 ? Math.round((compliantCount / totalEmployees) * 100) : 100}%
            </span>
            <span className="text-xs text-[#0d281e] font-semibold bg-[#0d281e]/10 px-1.5 py-0.5 rounded">
              Verified
            </span>
          </div>
          <p className="text-[11px] text-stone-500 mt-1">
            Zero pending or overdue compliance courses
          </p>
        </div>

        <div className="bg-white rounded-xl p-5 border border-[#133a2b]/15 shadow-2xs hover:border-[#c5a059]/40 transition-all">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Meeting Target Benchmark</span>
            <Award className="w-4 h-4 text-[#9e761c]" />
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-slate-900 font-classic">{meetingTargetCount}</span>
            <span className="text-xs text-stone-500">
              achieved target (≥ 40 hrs)
            </span>
          </div>
          <p className="text-[11px] text-stone-500 mt-1">
            Based on completed training records
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl p-4 border border-[#133a2b]/15 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Search employee by name, ID, job, or course..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:bg-white focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-2.5 text-stone-400 hover:text-stone-600 p-0.5 rounded-full cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-stone-200 rounded-lg bg-white text-stone-700 focus:border-[#c5a059]"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={complianceFilter}
            onChange={(e) => setComplianceFilter(e.target.value as any)}
            className="px-3 py-2 text-xs border border-stone-200 rounded-lg bg-white text-stone-700 focus:border-[#c5a059]"
          >
            <option value="all">All Compliance Statuses</option>
            <option value="compliant">Mandatory Compliant Only</option>
            <option value="attention">Needs Attention / Overdue</option>
          </select>
        </div>
      </div>

      {/* Employee List */}
      <div className="space-y-3">
        {filteredEmployees.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border border-stone-200 text-stone-400">
            <Users className="w-8 h-8 mx-auto mb-2 text-stone-300" />
            <p className="font-semibold text-slate-700 text-sm font-classic">No employees match the filter criteria</p>
            <p className="text-xs text-stone-400 mt-1">Try resetting the search or department filters.</p>
          </div>
        ) : (
          filteredEmployees.map((emp) => {
            const isExpanded = expandedEmployeeId === emp.employeeId;
            const progressPercent = Math.min(100, Math.round((emp.totalHours / emp.annualTargetHours) * 100));

            return (
              <div
                key={emp.employeeId}
                className="bg-white rounded-xl border border-[#133a2b]/15 shadow-2xs overflow-hidden transition-all hover:border-[#c5a059]/40"
              >
                {/* Main Row summary */}
                <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Identity */}
                  <div className="flex items-center space-x-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#0d281e]/10 border border-[#c5a059]/30 flex items-center justify-center font-bold text-[#0d281e] font-classic text-sm shrink-0">
                      {emp.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-bold text-slate-900 text-sm truncate font-classic">{emp.name}</h4>
                        <span className="text-stone-400 text-xs font-mono">({emp.employeeId})</span>
                        {emp.mandatoryCompliant ? (
                          <span className="inline-flex items-center text-[10px] font-semibold text-[#0d281e] bg-[#0d281e]/10 px-2 py-0.5 rounded-full border border-[#133a2b]/25">
                            <ShieldCheck className="w-3 h-3 mr-1 text-[#0d281e]" />
                            Compliant
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-[10px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                            <ShieldAlert className="w-3 h-3 mr-1 text-rose-600" />
                            Action Required
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-stone-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                        {emp.jobTitle ? (
                          <>
                            <span>{emp.jobTitle}</span>
                            <span>•</span>
                          </>
                        ) : null}
                        <span className="font-medium text-slate-700">{emp.department}</span>
                        <span>•</span>
                        <span className="text-stone-400 font-mono text-[11px]">{emp.email}</span>
                      </div>
                    </div>
                  </div>

                  {/* Center: Hours Progress Bar */}
                  <div className="w-full lg:w-72 shrink-0">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-700 font-classic">
                        {emp.totalHours} / {emp.annualTargetHours} hrs
                      </span>
                      <span className="text-[11px] font-semibold text-[#9e761c] font-mono">
                        {progressPercent}% target
                      </span>
                    </div>
                    <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0d281e] via-[#1b4332] to-[#c5a059] transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-stone-400">
                      <span>{emp.completedCount} completed</span>
                      <span>{emp.inProgressCount} in-progress</span>
                      {emp.overdueCount > 0 && (
                        <span className="text-rose-600 font-semibold">{emp.overdueCount} overdue</span>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center space-x-2 shrink-0 justify-end pt-2 lg:pt-0 border-t lg:border-t-0 border-stone-100">
                    <button
                      onClick={() => handleExportEmployeeTranscript(emp)}
                      title="Download Employee Transcript CSV"
                      className="px-3 py-1.5 text-xs font-medium text-stone-700 bg-stone-50 hover:bg-stone-100 border border-stone-200 hover:border-[#c5a059]/40 rounded-lg transition-colors flex items-center space-x-1.5"
                    >
                      <Download className="w-3.5 h-3.5 text-stone-500" />
                      <span className="hidden sm:inline">Transcript</span>
                    </button>

                    <button
                      onClick={() =>
                        setExpandedEmployeeId(isExpanded ? null : emp.employeeId)
                      }
                      className="px-3 py-1.5 text-xs font-semibold text-[#0d281e] bg-[#0d281e]/5 hover:bg-[#0d281e]/10 border border-[#c5a059]/40 rounded-lg transition-colors flex items-center space-x-1"
                    >
                      <span>{isExpanded ? 'Hide Records' : `View ${emp.records.length} Records`}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 ml-0.5 text-[#0d281e]" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 ml-0.5 text-[#0d281e]" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded records drawer */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-2 border-t border-stone-100 bg-[#faf8f4]/60">
                    <p className="text-xs font-semibold text-slate-700 mb-2 font-classic">
                      Training History & Enrollments ({emp.records.length})
                    </p>
                    <div className="space-y-2">
                      {emp.records.map((rec) => (
                        <div
                          key={rec.id}
                          className="bg-white p-3 rounded-lg border border-stone-200/80 hover:border-[#c5a059]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center space-x-2">
                              <span className="font-semibold text-slate-800 truncate">
                                {rec.courseTitle}
                              </span>
                              {rec.isMandatory && (
                                <span className="text-[9px] font-bold text-[#8d6910] bg-[#fbf5e6] border border-[#c5a059]/40 px-1 py-0.2 rounded">
                                  Mandatory
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-stone-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                              <span>{rec.category}</span>
                              <span>•</span>
                              <span>{rec.provider}</span>
                              <span>•</span>
                              <span>{rec.deliveryMode}</span>
                            </div>
                          </div>

                          <div className="flex items-center space-x-3 shrink-0">
                            <span className="font-bold text-slate-900 font-classic">
                              {rec.durationHours} hrs
                            </span>

                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                rec.status === 'Completed'
                                  ? 'bg-[#0d281e]/10 text-[#0d281e] border border-[#133a2b]/30'
                                  : rec.status === 'In Progress'
                                  ? 'bg-[#fdf9ee] text-[#916b0f] border border-[#c5a059]/40'
                                  : rec.status === 'Overdue'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-[#f0f6f3] text-[#1b4332] border border-[#1b4332]/30'
                              }`}
                            >
                              {rec.status}
                            </span>

                            {rec.certificateId && (
                              <span className="font-mono text-[10px] text-stone-500 hidden sm:inline">
                                {rec.certificateId}
                              </span>
                            )}

                            <button
                              onClick={() => onViewRecord(rec)}
                              className="text-[#0d281e] hover:text-[#b8860b] font-semibold p-1 hover:bg-[#0d281e]/10 rounded transition-colors cursor-pointer"
                            >
                              Inspect
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
