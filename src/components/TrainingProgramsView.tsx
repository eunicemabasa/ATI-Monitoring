import React, { useState, useMemo, useEffect } from 'react';
import { TrainingRecord } from '../types';
import { getTypeOfLd } from '../utils/analytics';
import {
  BookOpen,
  Clock,
  ChevronRight,
  Search,
  Plus,
  X,
} from 'lucide-react';

interface TrainingProgramsViewProps {
  records: TrainingRecord[];
  isSuperAdmin?: boolean;
  onViewRecord: (record: TrainingRecord) => void;
  onOpenAddModal: () => void;
  initialSearch?: string;
  selectedProgramTitle?: string | null;
}

export const TrainingProgramsView: React.FC<TrainingProgramsViewProps> = ({
  records,
  isSuperAdmin = false,
  onViewRecord,
  onOpenAddModal,
  initialSearch = '',
  selectedProgramTitle = null,
}) => {
  const [search, setSearch] = useState(initialSearch);
  const [selectedProgram, setSelectedProgram] = useState<string | null>(selectedProgramTitle);

  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  useEffect(() => {
    if (selectedProgramTitle) {
      setSelectedProgram(selectedProgramTitle);
    }
  }, [selectedProgramTitle]);

  // Group by Course Title
  const programGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        courseTitle: string;
        category: string;
        typeOfLd: string;
        provider: string;
        deliveryMode: string;
        durationHours: number;
        records: TrainingRecord[];
        participants: Set<string>;
      }
    >();

    records.forEach((r) => {
      const title = r.courseTitle;
      if (!map.has(title)) {
        map.set(title, {
          courseTitle: title,
          category: r.category,
          typeOfLd: r.typeOfLd || getTypeOfLd(r),
          provider: r.provider || 'ATI Training Division',
          deliveryMode: r.deliveryMode || 'Face-to-Face',
          durationHours: r.durationHours || 0,
          records: [],
          participants: new Set<string>(),
        });
      }
      const item = map.get(title)!;
      item.records.push(r);
      item.participants.add(r.employeeName);
    });

    return Array.from(map.values()).sort((a, b) => b.records.length - a.records.length);
  }, [records]);

  // Comprehensive multi-field search: Course title, category, type of L&D, provider, AND participants/persons!
  const filteredPrograms = useMemo(() => {
    if (!search.trim()) return programGroups;
    const q = search.toLowerCase();

    return programGroups.filter((p) => {
      // 1. Program fields
      if (p.courseTitle.toLowerCase().includes(q)) return true;
      if (p.category.toLowerCase().includes(q)) return true;
      if (p.typeOfLd.toLowerCase().includes(q)) return true;
      if (p.provider.toLowerCase().includes(q)) return true;

      // 2. Any person / participant enrolled in this program (User requirement!)
      const participantMatches = Array.from(p.participants).some((name: string) =>
        name.toLowerCase().includes(q)
      );
      if (participantMatches) return true;

      // 3. Employee ID or department among enrolled records
      const recordMatches = p.records.some(
        (r) =>
          r.employeeId?.toLowerCase().includes(q) ||
          r.department?.toLowerCase().includes(q) ||
          r.jobTitle?.toLowerCase().includes(q)
      );
      if (recordMatches) return true;

      return false;
    });
  }, [programGroups, search]);

  const activeProgram = useMemo(() => {
    if (selectedProgram) {
      const found = programGroups.find((p) => p.courseTitle === selectedProgram);
      if (found) return found;
    }
    return filteredPrograms[0] || programGroups[0] || null;
  }, [selectedProgram, programGroups, filteredPrograms]);

  // Filter or highlight records within active program
  const displayedProgramRecords = useMemo(() => {
    if (!activeProgram) return [];
    if (!search.trim()) return activeProgram.records;
    const q = search.toLowerCase();

    const matched = activeProgram.records.filter(
      (r) =>
        r.employeeName.toLowerCase().includes(q) ||
        r.employeeId?.toLowerCase().includes(q) ||
        r.department?.toLowerCase().includes(q) ||
        r.jobTitle?.toLowerCase().includes(q)
    );
    return matched.length > 0 ? matched : activeProgram.records;
  }, [activeProgram, search]);

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#071710] tracking-tight font-classic">
            Training Programs &amp; Courses
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Course curricula, providers, durations, and attendee records.
          </p>
        </div>
        {isSuperAdmin && (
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
            id="trainingprograms-search-input"
            type="text"
            placeholder="Search by course, employee, category, or provider..."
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
          Showing {filteredPrograms.length} of {programGroups.length} programs
        </div>
      </div>

      {/* Grid: Left Programs + Right Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 agri-card rounded-xl overflow-hidden flex flex-col max-h-[680px]">
          <div className="px-4 py-3 border-b border-stone-200 bg-[#f4f7f4] text-xs font-semibold text-[#071710] flex items-center justify-between">
            <span>Programs ({filteredPrograms.length})</span>
            <span className="text-stone-500 font-normal">Select program</span>
          </div>
          <div className="overflow-y-auto divide-y divide-stone-100">
            {filteredPrograms.length === 0 ? (
              <div className="p-8 text-center text-stone-500 text-xs">
                No training programs match &quot;{search}&quot;.
              </div>
            ) : (
              filteredPrograms.map((prog) => {
                const isSelected = activeProgram?.courseTitle === prog.courseTitle;
                return (
                  <button
                    key={prog.courseTitle}
                    type="button"
                    onClick={() => setSelectedProgram(prog.courseTitle)}
                    className={`w-full text-left px-4 py-3.5 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#0d281e] to-[#163f2f] text-white'
                        : 'hover:bg-[#f8faf7] text-slate-900'
                    }`}
                  >
                    <div className="min-w-0">
                      <h3 className="font-semibold text-xs line-clamp-2">{prog.courseTitle}</h3>
                      <div className={`text-[11px] mt-1 ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                        {prog.category} · {prog.typeOfLd}
                      </div>
                    </div>
                    <div className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${isSelected ? 'text-[#dfb76c]' : 'text-[#0d281e]'}`}>
                      {prog.durationHours} hrs
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Program Details & Enrolled Personnel */}
        <div className="lg:col-span-7">
          {activeProgram ? (
            <div className="agri-card rounded-xl overflow-hidden">
              <div className="bg-gradient-to-r from-[#eef4ee] via-[#f5f7f4] to-white px-5 sm:px-6 py-5 border-b border-stone-200 flex items-start justify-between gap-4">
                <div className="flex items-start space-x-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#0d281e] text-[#dfb76c] flex items-center justify-center shrink-0 mt-0.5">
                    <BookOpen className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-[#0d281e]">
                      {activeProgram.typeOfLd} · {activeProgram.category}
                    </span>
                    <h2 className="text-lg font-bold text-[#071710] font-classic mt-0.5">
                      {activeProgram.courseTitle}
                    </h2>
                    <p className="text-xs text-stone-500 mt-1">
                      {activeProgram.provider} · {activeProgram.deliveryMode}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xl font-bold text-[#0d281e] font-mono tabular-nums block">
                    {activeProgram.durationHours} hrs
                  </span>
                  <span className="text-xs text-stone-500">Duration</span>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-3">
                <h3 className="text-xs font-bold text-stone-600 uppercase tracking-wider">
                  Attendees ({displayedProgramRecords.length})
                </h3>

                <div className="divide-y divide-stone-100 border border-stone-200 rounded-lg max-h-[460px] overflow-y-auto">
                  {displayedProgramRecords.map((rec) => (
                    <div
                      key={rec.id}
                      onClick={() => onViewRecord(rec)}
                      className="p-3 hover:bg-stone-50 transition-colors cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {rec.employeeName}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-stone-500 mt-0.5">
                          {rec.jobTitle && (
                            <>
                              <span>{rec.jobTitle}</span>
                              <span>·</span>
                            </>
                          )}
                          <span>{rec.department}</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">
                            {rec.completionDate || rec.startDate}
                          </span>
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
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 bg-white rounded-xl border border-stone-200 text-center text-stone-500 text-xs">
              Select a training program to view details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
