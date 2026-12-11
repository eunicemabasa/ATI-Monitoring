import React, { useState, useMemo, useEffect } from 'react';
import { TrainingRecord, Person } from '../types';
import { getTypeOfLd } from '../utils/analytics';
import {
  Briefcase,
  Users,
  Clock,
  ChevronRight,
  Search,
  CheckCircle,
  X,
  User,
  Plus,
  Edit2,
  Check,
  AlertCircle,
} from 'lucide-react';

interface PositionViewProps {
  records: TrainingRecord[];
  persons?: Person[];
  isSuperAdmin?: boolean;
  onSavePerson?: (person: Person, initialRecord?: TrainingRecord, originalPerson?: Person) => void;
  onViewRecord: (record: TrainingRecord) => void;
  onOpenAddModal?: () => void;
  initialSearch?: string;
  selectedPositionName?: string | null;
}

export const PositionView: React.FC<PositionViewProps> = ({
  records,
  persons = [],
  isSuperAdmin = false,
  onSavePerson,
  onViewRecord,
  onOpenAddModal,
  initialSearch = '',
  selectedPositionName = null,
}) => {
  const [search, setSearch] = useState(initialSearch);
  const [selectedPosition, setSelectedPosition] = useState<string | null>(selectedPositionName);

  // Position Assignment Modal state
  const [assignModalEmployee, setAssignModalEmployee] = useState<string | null>(null);
  const [positionInputValue, setPositionInputValue] = useState('');

  const handleOpenAssignModal = (employeeName: string) => {
    setAssignModalEmployee(employeeName);
    const foundPerson = persons.find((p) => p.name === employeeName);
    const currentPos = foundPerson?.jobTitle || records.find((r) => r.employeeName === employeeName)?.jobTitle || '';
    setPositionInputValue(currentPos);
  };

  const handleSaveAssignModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (assignModalEmployee && onSavePerson) {
      const foundPerson = persons.find((p) => p.name === assignModalEmployee);
      const sampleRecord = records.find((r) => r.employeeName === assignModalEmployee);
      const updated: Person = {
        id: foundPerson?.id || sampleRecord?.employeeId || `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
        name: assignModalEmployee,
        email: foundPerson?.email || sampleRecord?.employeeEmail || `${assignModalEmployee.toLowerCase().replace(/\s+/g, '.')}@ati.da.gov.ph`,
        department: foundPerson?.department || sampleRecord?.department || 'Information Services Division',
        jobTitle: positionInputValue.trim(),
        phone: foundPerson?.phone,
        updatedAt: new Date().toISOString(),
      };
      onSavePerson(updated, undefined, foundPerson);
    }
    setAssignModalEmployee(null);
    setPositionInputValue('');
  };

  // Sync initialSearch if changed
  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  // Sync selectedPositionName if provided
  useEffect(() => {
    if (selectedPositionName) {
      setSelectedPosition(selectedPositionName);
    }
  }, [selectedPositionName]);

  // Group by position
  const positionGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        position: string;
        employees: Set<string>;
        records: TrainingRecord[];
        totalHours: number;
        completedCount: number;
      }
    >();

    records.forEach((r) => {
      const pos = r.jobTitle?.trim() || 'Unassigned / To Be Inputted';
      if (!map.has(pos)) {
        map.set(pos, {
          position: pos,
          employees: new Set<string>(),
          records: [],
          totalHours: 0,
          completedCount: 0,
        });
      }
      const item = map.get(pos)!;
      item.employees.add(r.employeeName);
      item.records.push(r);
      item.totalHours += r.durationHours || 0;
      if (r.status === 'Completed') {
        item.completedCount++;
      }
    });

    return Array.from(map.values()).sort((a, b) => b.records.length - a.records.length);
  }, [records]);

  // Comprehensive search: Position, Person Name, Employee ID, Office, Course Title
  const filteredPositions = useMemo(() => {
    if (!search.trim()) return positionGroups;
    const q = search.toLowerCase();

    return positionGroups.filter((p) => {
      // Position title matches
      if (p.position.toLowerCase().includes(q)) return true;

      // Any person holding this position matches (User requirement!)
      const employeeMatches = Array.from(p.employees).some((empName: string) =>
        empName.toLowerCase().includes(q)
      );
      if (employeeMatches) return true;

      // Any employee ID or email or department or course matches
      const recordMatches = p.records.some(
        (r) =>
          r.employeeId?.toLowerCase().includes(q) ||
          r.employeeEmail?.toLowerCase().includes(q) ||
          r.department?.toLowerCase().includes(q) ||
          r.courseTitle.toLowerCase().includes(q)
      );
      if (recordMatches) return true;

      return false;
    });
  }, [positionGroups, search]);

  const activePosition = useMemo(() => {
    if (selectedPosition) {
      const found = positionGroups.find((p) => p.position === selectedPosition);
      if (found) return found;
    }
    return filteredPositions[0] || positionGroups[0] || null;
  }, [selectedPosition, positionGroups, filteredPositions]);

  // Highlight or filter records in the active position based on search
  const displayedPositionRecords = useMemo(() => {
    if (!activePosition) return [];
    if (!search.trim()) return activePosition.records;
    const q = search.toLowerCase();

    // Prioritize records matching the person or course, but show all if position itself matched
    const matched = activePosition.records.filter(
      (r) =>
        r.employeeName.toLowerCase().includes(q) ||
        r.employeeId?.toLowerCase().includes(q) ||
        r.courseTitle.toLowerCase().includes(q) ||
        r.department?.toLowerCase().includes(q)
    );
    return matched.length > 0 ? matched : activePosition.records;
  }, [activePosition, search]);

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#071710] tracking-tight font-classic">
            Positions &amp; Designations
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Training hours and participation grouped by job title.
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
            id="positionview-search-input"
            type="text"
            placeholder="Search by position, employee, ID, or course..."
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
          Showing {filteredPositions.length} of {positionGroups.length} positions
        </div>
      </div>

      {/* Grid: Left Positions + Right Records */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 agri-card rounded-xl overflow-hidden flex flex-col max-h-[680px]">
          <div className="px-4 py-3 border-b border-stone-200 bg-[#f4f7f4] text-xs font-semibold text-[#071710] flex items-center justify-between">
            <span>Positions ({filteredPositions.length})</span>
            <span className="text-stone-500 font-normal">Select position</span>
          </div>
          <div className="overflow-y-auto divide-y divide-stone-100">
            {filteredPositions.length === 0 ? (
              <div className="p-8 text-center text-stone-500 text-xs">
                No positions match &quot;{search}&quot;.
              </div>
            ) : (
              filteredPositions.map((pos) => {
                const isSelected = activePosition?.position === pos.position;
                return (
                  <button
                    key={pos.position}
                    type="button"
                    onClick={() => setSelectedPosition(pos.position)}
                    className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#0d281e] to-[#163f2f] text-white'
                        : 'hover:bg-[#f8faf7] text-slate-900'
                    }`}
                  >
                    <div className="min-w-0">
                      <h3 className="font-semibold text-xs truncate">{pos.position}</h3>
                      <p className={`text-[11px] mt-0.5 font-mono tabular-nums ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                        {pos.employees.size} staff · {pos.records.length} records
                      </p>
                    </div>
                    <span className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${isSelected ? 'text-[#dfb76c]' : 'text-[#0d281e]'}`}>
                      {pos.totalHours} hrs
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Records for selected position */}
        <div className="lg:col-span-7">
          {activePosition ? (
            <div className="agri-card rounded-xl overflow-hidden">
              <div className="bg-gradient-to-r from-[#eef4ee] via-[#f5f7f4] to-white px-5 sm:px-6 py-5 border-b border-stone-200 flex items-center justify-between gap-4">
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#0d281e] text-[#dfb76c] flex items-center justify-center shrink-0">
                    <Briefcase className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-[#071710] font-classic truncate">
                      {activePosition.position}
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {activePosition.employees.size} {activePosition.employees.size === 1 ? 'employee' : 'employees'}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xl font-bold text-[#0d281e] font-mono tabular-nums block">
                    {activePosition.totalHours} hrs
                  </span>
                  <span className="text-xs text-stone-500 font-mono tabular-nums">
                    {activePosition.records.length} records
                  </span>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <div>
                  <h3 className="text-xs font-bold text-stone-600 uppercase tracking-wider mb-2">
                    Staff ({activePosition.employees.size})
                  </h3>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(activePosition.employees).map((emp: string) => (
                    <div
                      key={emp}
                      className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-stone-50 text-stone-800 border border-stone-200"
                    >
                      <span>{emp}</span>
                      {isSuperAdmin && onSavePerson && (
                        <button
                          type="button"
                          onClick={() => handleOpenAssignModal(emp)}
                          className="text-[11px] font-semibold text-[#0d281e] hover:underline cursor-pointer ml-1"
                        >
                          {activePosition.position === 'Unassigned / To Be Inputted' ? '+ Assign' : 'Edit'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-stone-600 uppercase tracking-wider">
                  Training Records ({displayedPositionRecords.length})
                </h3>

                <div className="divide-y divide-stone-100 border border-stone-200 rounded-lg max-h-[460px] overflow-y-auto">
                  {displayedPositionRecords.map((rec) => {
                    const typeOfLd = rec.typeOfLd || getTypeOfLd(rec);

                    return (
                      <div
                        key={rec.id}
                        onClick={() => onViewRecord(rec)}
                        className="p-3 hover:bg-stone-50 transition-colors cursor-pointer flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {rec.employeeName} · {rec.department}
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
            </div>
          ) : (
            <div className="p-12 bg-white rounded-xl border border-stone-200 text-center text-stone-500 text-xs">
              Select a position to view records.
            </div>
          )}
        </div>
      </div>

      {/* Position Assignment Modal */}
      {assignModalEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#c5a059]/40 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="bg-gradient-to-r from-[#071710] to-[#0f2d21] p-5 text-white flex items-center justify-between border-b border-[#c5a059]/30">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-[#c5a059] text-[#071710] flex items-center justify-center font-bold shadow-xs">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold font-classic tracking-tight text-white">
                    Enter Position / Designation
                  </h2>
                  <p className="text-xs text-stone-300">
                    Assign official designation for {assignModalEmployee}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalEmployee(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAssignModal} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 font-classic mb-1.5">
                  Position / Job Designation *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Agricultural Extension Worker, Training Specialist, Admin Officer..."
                  value={positionInputValue}
                  onChange={(e) => setPositionInputValue(e.target.value)}
                  autoFocus
                  required
                  className="w-full px-3.5 py-2.5 text-xs bg-stone-50 border border-stone-300 rounded-xl focus:outline-hidden focus:bg-white focus:border-[#0d281e] focus:ring-2 focus:ring-[#0d281e]/15 font-semibold text-slate-900 transition-all placeholder:font-normal placeholder:text-stone-400"
                />
                <p className="text-[11px] text-stone-500 mt-1.5">
                  This position will be assigned to <strong>{assignModalEmployee}</strong> and updated across all their training records.
                </p>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setAssignModalEmployee(null)}
                  className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-slate-900 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center space-x-1.5 px-4 py-2 bg-[#0d281e] hover:bg-[#153e2e] text-[#fcf9ee] border border-[#c5a059]/60 text-xs font-semibold rounded-lg shadow-xs transition-all cursor-pointer font-classic"
                >
                  <Check className="w-3.5 h-3.5 text-[#dfb76c]" />
                  <span>Save Position</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
