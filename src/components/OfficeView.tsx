import React, { useState, useMemo, useEffect } from 'react';
import { TrainingRecord } from '../types';
import { getTypeOfLd } from '../utils/analytics';
import {
  Building2,
  ChevronRight,
  Search,
  X,
  Plus,
} from 'lucide-react';

interface OfficeViewProps {
  records: TrainingRecord[];
  isSuperAdmin?: boolean;
  onViewRecord: (record: TrainingRecord) => void;
  onOpenAddModal?: () => void;
  initialSearch?: string;
  selectedOfficeName?: string | null;
}

export const OfficeView: React.FC<OfficeViewProps> = ({
  records,
  isSuperAdmin = false,
  onViewRecord,
  onOpenAddModal,
  initialSearch = '',
  selectedOfficeName = null,
}) => {
  const [search, setSearch] = useState(initialSearch);
  const [selectedOffice, setSelectedOffice] = useState<string | null>(selectedOfficeName);

  // Sync initialSearch if changed
  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  // Sync selectedOfficeName if provided
  useEffect(() => {
    if (selectedOfficeName) {
      setSelectedOffice(selectedOfficeName);
    }
  }, [selectedOfficeName]);

  // Group by office / department
  const officeGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        office: string;
        employees: Set<string>;
        records: TrainingRecord[];
        totalHours: number;
        completedCount: number;
      }
    >();

    records.forEach((r) => {
      const off = r.department || 'Central Office';
      if (!map.has(off)) {
        map.set(off, {
          office: off,
          employees: new Set<string>(),
          records: [],
          totalHours: 0,
          completedCount: 0,
        });
      }
      const item = map.get(off)!;
      item.employees.add(r.employeeName);
      item.records.push(r);
      item.totalHours += r.durationHours || 0;
      if (r.status === 'Completed') {
        item.completedCount++;
      }
    });

    return Array.from(map.values()).sort((a, b) => b.records.length - a.records.length);
  }, [records]);

  // Comprehensive search: Office, Person Name, Employee ID, Position, Course Title
  const filteredOffices = useMemo(() => {
    if (!search.trim()) return officeGroups;
    const q = search.toLowerCase();

    return officeGroups.filter((o) => {
      // Office name matches
      if (o.office.toLowerCase().includes(q)) return true;

      // Any person working in this office matches (User requirement!)
      const employeeMatches = Array.from(o.employees).some((empName: string) =>
        empName.toLowerCase().includes(q)
      );
      if (employeeMatches) return true;

      // Any employee ID, position, or course matches
      const recordMatches = o.records.some(
        (r) =>
          r.employeeId?.toLowerCase().includes(q) ||
          r.employeeEmail?.toLowerCase().includes(q) ||
          r.jobTitle?.toLowerCase().includes(q) ||
          r.courseTitle.toLowerCase().includes(q)
      );
      if (recordMatches) return true;

      return false;
    });
  }, [officeGroups, search]);

  const activeOffice = useMemo(() => {
    if (selectedOffice) {
      const found = officeGroups.find((o) => o.office === selectedOffice);
      if (found) return found;
    }
    return filteredOffices[0] || officeGroups[0] || null;
  }, [selectedOffice, officeGroups, filteredOffices]);

  // Highlight or filter records in the active office based on search
  const displayedOfficeRecords = useMemo(() => {
    if (!activeOffice) return [];
    if (!search.trim()) return activeOffice.records;
    const q = search.toLowerCase();

    const matched = activeOffice.records.filter(
      (r) =>
        r.employeeName.toLowerCase().includes(q) ||
        r.employeeId?.toLowerCase().includes(q) ||
        r.jobTitle?.toLowerCase().includes(q) ||
        r.courseTitle.toLowerCase().includes(q)
    );
    return matched.length > 0 ? matched : activeOffice.records;
  }, [activeOffice, search]);

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#071710] tracking-tight font-classic">
            Offices &amp; Operating Units
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Training hours and participation across organizational offices and centers.
          </p>
        </div>
        {isSuperAdmin && onOpenAddModal && (
          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-[#0d281e] hover:bg-[#153e2e] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#dfb76c]" />
            <span>Add Record</span>
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-md w-full">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="officeview-search-input"
            type="text"
            placeholder="Search by office, employee, ID, or course..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#0d281e] text-slate-800 transition-colors placeholder:text-stone-400"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5 cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="text-xs text-stone-500 font-mono tabular-nums">
          Showing {filteredOffices.length} of {officeGroups.length} offices
        </div>
      </div>

      {/* Grid: Left Offices + Right Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 agri-card rounded-xl overflow-hidden flex flex-col max-h-[680px]">
          <div className="px-4 py-3 border-b border-stone-200 bg-[#f4f7f4] text-xs font-semibold text-[#071710] flex items-center justify-between">
            <span>Offices ({filteredOffices.length})</span>
            <span className="text-stone-500 font-normal">Select office</span>
          </div>
          <div className="overflow-y-auto divide-y divide-stone-100">
            {filteredOffices.length === 0 ? (
              <div className="p-8 text-center text-stone-500 text-xs">
                No offices match &quot;{search}&quot;.
              </div>
            ) : (
              filteredOffices.map((off) => {
                const isSelected = activeOffice?.office === off.office;
                const completionRate =
                  off.records.length > 0
                    ? Math.round((off.completedCount / off.records.length) * 100)
                    : 0;

                return (
                  <button
                    key={off.office}
                    type="button"
                    onClick={() => setSelectedOffice(off.office)}
                    className={`w-full text-left px-4 py-3.5 flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#0d281e] to-[#163f2f] text-white'
                        : 'hover:bg-[#f8faf7] text-slate-900'
                    }`}
                  >
                    <div className="min-w-0 pr-3">
                      <div className="font-semibold text-xs truncate">{off.office}</div>
                      <div className={`text-[11px] mt-0.5 font-mono tabular-nums ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                        {completionRate}% completed · {off.records.length} records
                      </div>
                    </div>
                    <div className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${isSelected ? 'text-[#dfb76c]' : 'text-[#0d281e]'}`}>
                      {off.totalHours} hrs
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Office Detailed View */}
        <div className="lg:col-span-7">
          {activeOffice ? (
            <div className="agri-card rounded-xl overflow-hidden">
              <div className="bg-gradient-to-r from-[#eef4ee] via-[#f5f7f4] to-white px-5 sm:px-6 py-5 border-b border-stone-200 flex items-center justify-between gap-4">
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#0d281e] text-[#dfb76c] flex items-center justify-center shrink-0">
                    <Building2 className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-[#071710] font-classic truncate">
                      {activeOffice.office}
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Operating Unit / Regional Training Center
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xl font-bold text-[#0d281e] font-mono tabular-nums block">
                    {activeOffice.totalHours} hrs
                  </span>
                  <span className="text-xs text-stone-600 font-mono tabular-nums">
                    {activeOffice.completedCount} of {activeOffice.records.length} completed
                  </span>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-stone-600 uppercase tracking-wider">
                    Training History ({displayedOfficeRecords.length})
                  </h3>
                </div>

                <div className="divide-y divide-stone-100 border border-stone-200 rounded-lg max-h-[500px] overflow-y-auto">
                  {displayedOfficeRecords.map((rec) => {
                    const typeOfLd = rec.typeOfLd || getTypeOfLd(rec);

                    return (
                      <div
                        key={rec.id}
                        onClick={() => onViewRecord(rec)}
                        className="p-3 hover:bg-stone-50 transition-colors cursor-pointer flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {rec.employeeName}
                            {rec.jobTitle ? ` · ${rec.jobTitle}` : ''}
                          </div>
                          <div className="text-xs text-slate-700 truncate">
                            {rec.courseTitle}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-stone-500">
                            <span className="font-mono tabular-nums">
                              {rec.completionDate || rec.startDate}
                            </span>
                            <span>·</span>
                            <span className="font-mono tabular-nums">{rec.durationHours} hrs</span>
                            <span>·</span>
                            <span>{typeOfLd}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3 shrink-0">
                          <span
                            className={`text-xs font-medium ${
                              rec.status === 'Completed'
                                ? 'text-emerald-700'
                                : rec.status === 'Overdue'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {rec.status}
                          </span>
                          <span className="text-xs text-[#0d281e] font-semibold">View</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 bg-white rounded-xl border border-stone-200 text-center text-stone-500 text-xs">
              Select an office to view records.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
