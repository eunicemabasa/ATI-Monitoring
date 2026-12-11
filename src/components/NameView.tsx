import React, { useState, useMemo, useEffect } from 'react';
import { TrainingRecord, Person } from '../types';
import { getTypeOfLd } from '../utils/analytics';
import { exportNamesSpreadsheet } from '../utils/excelExport';
import { PersonFormModal } from './PersonFormModal';
import { DeletePersonConfirmModal } from './DeletePersonConfirmModal';
import { RecordFormModal } from './RecordFormModal';
import {
  User,
  Users,
  Search,
  Briefcase,
  Building2,
  Clock,
  Award,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Plus,
  Edit2,
  Trash2,
  X,
  Mail,
  Phone,
  BookOpen,
  UserPlus,
  CheckCircle2,
  Eye,
  LayoutGrid,
  Columns,
  FileSpreadsheet,
  Download,
} from 'lucide-react';

interface NameViewProps {
  records: TrainingRecord[];
  persons?: Person[];
  isSuperAdmin?: boolean;
  onViewRecord: (record: TrainingRecord) => void;
  onOpenAddModal: () => void;
  onOpenExportToSheets?: () => void;
  onSaveRecord?: (record: TrainingRecord) => void;
  onDeleteRecord?: (recordId: string) => void;
  onSavePerson?: (person: Person, initialRecord?: TrainingRecord, originalPerson?: Person) => void;
  onDeletePerson?: (personId: string, personName: string) => void;
  initialSearch?: string;
  selectedPersonName?: string | null;
  selectedOfficeName?: string | null;
}

interface EmployeeItem {
  id: string;
  name: string;
  email: string;
  position: string;
  office: string;
  phone?: string;
  records: TrainingRecord[];
  totalHours: number;
  completedCount: number;
}

export const NameView: React.FC<NameViewProps> = ({
  records,
  persons = [],
  isSuperAdmin = false,
  onViewRecord,
  onOpenAddModal,
  onOpenExportToSheets,
  onSaveRecord,
  onDeleteRecord,
  onSavePerson,
  onDeletePerson,
  initialSearch = '',
  selectedPersonName = null,
  selectedOfficeName = null,
}) => {
  const [search, setSearch] = useState(initialSearch);
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(selectedPersonName);
  const [viewMode, setViewMode] = useState<'accordion' | 'split'>('accordion');
  const [expandedEmployees, setExpandedEmployees] = useState<Record<string, boolean>>({});
  const [positionFilter, setPositionFilter] = useState<'all' | 'needs-position' | 'has-position'>('all');
  const [officeFilter, setOfficeFilter] = useState<string>(selectedOfficeName || 'all');

  useEffect(() => {
    if (selectedOfficeName) {
      setOfficeFilter(selectedOfficeName);
    }
  }, [selectedOfficeName]);

  // Inline position editing state
  const [editingPosEmpName, setEditingPosEmpName] = useState<string | null>(null);
  const [editingPosValue, setEditingPosValue] = useState<string>('');

  const handleStartInlineEdit = (emp: EmployeeItem) => {
    if (!isSuperAdmin) return;
    setEditingPosEmpName(emp.name);
    setEditingPosValue(emp.position || '');
  };

  const handleSaveInlinePosition = (emp: EmployeeItem) => {
    if (onSavePerson) {
      const existingPerson = persons.find((p) => p.name === emp.name || p.id === emp.id);
      const updatedPerson: Person = {
        id: emp.id,
        name: emp.name,
        email: emp.email,
        department: emp.office,
        jobTitle: editingPosValue.trim(),
        phone: emp.phone,
        updatedAt: new Date().toISOString(),
      };
      onSavePerson(updatedPerson, undefined, existingPerson);
    }
    setEditingPosEmpName(null);
    setEditingPosValue('');
  };

  const handleCancelInlineEdit = () => {
    setEditingPosEmpName(null);
    setEditingPosValue('');
  };

  // Modal states for Person CRUD and Record CRUD
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);
  const [personToEdit, setPersonToEdit] = useState<Person | null>(null);
  const [personToDelete, setPersonToDelete] = useState<Person | null>(null);

  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [recordToEdit, setRecordToEdit] = useState<TrainingRecord | null>(null);
  const [recordPrefillPerson, setRecordPrefillPerson] = useState<Person | null>(null);

  // Sync initialSearch if changed from top Navbar
  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  // Sync selectedPersonName if passed from Navbar jump
  useEffect(() => {
    if (selectedPersonName) {
      setSelectedEmployee(selectedPersonName);
      setExpandedEmployees((prev) => ({ ...prev, [selectedPersonName]: true }));
    }
  }, [selectedPersonName]);

  // Merge known persons and training records into unified employee groups
  const employeeGroups = useMemo(() => {
    const map = new Map<string, EmployeeItem>();

    // 1. Seed with registered persons (even if 0 records yet)
    persons.forEach((p) => {
      const key = p.name;
      map.set(key, {
        id: p.id,
        name: p.name,
        email: p.email || `${p.name.toLowerCase().replace(/\s+/g, '.')}@ati.da.gov.ph`,
        position: p.jobTitle || '',
        office: p.department || 'Central Office',
        phone: p.phone,
        records: [],
        totalHours: 0,
        completedCount: 0,
      });
    });

    // 2. Add or enrich with training records
    records.forEach((r) => {
      const key = r.employeeName;
      if (!map.has(key)) {
        map.set(key, {
          id: r.employeeId || `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
          name: r.employeeName,
          email: r.employeeEmail || `${r.employeeName.toLowerCase().replace(/\s+/g, '.')}@ati.da.gov.ph`,
          position: r.jobTitle || '',
          office: r.department || 'Central Office',
          records: [],
          totalHours: 0,
          completedCount: 0,
        });
      }
      const item = map.get(key)!;
      item.records.push(r);
      item.totalHours += r.durationHours || 0;
      if (r.status === 'Completed') {
        item.completedCount++;
      }
    });

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [records, persons]);

  // Unassigned position metrics
  const unassignedPositionsCount = useMemo(() => {
    return employeeGroups.filter((e) => !e.position.trim()).length;
  }, [employeeGroups]);

  const withPositionsCount = employeeGroups.length - unassignedPositionsCount;

  // Available offices list for direct filter
  const availableOffices = useMemo(() => {
    const set = new Set<string>();
    employeeGroups.forEach((e) => {
      if (e.office && e.office.trim()) set.add(e.office.trim());
    });
    return Array.from(set).sort();
  }, [employeeGroups]);

  // Comprehensive multi-field search: Person Name, ID, position, office, email, courses, categories, types, providers, certs
  const filteredEmployees = useMemo(() => {
    let list = employeeGroups;
    if (positionFilter === 'needs-position') {
      list = list.filter((e) => !e.position.trim());
    } else if (positionFilter === 'has-position') {
      list = list.filter((e) => Boolean(e.position.trim()));
    }

    if (officeFilter !== 'all') {
      list = list.filter(
        (e) => (e.office || '').trim().toLowerCase() === officeFilter.trim().toLowerCase()
      );
    }

    if (!search.trim()) return list;
    const q = search.toLowerCase();

    return list.filter((e) => {
      // 1. Direct person fields
      if (e.name.toLowerCase().includes(q)) return true;
      if (e.id.toLowerCase().includes(q)) return true;
      if (e.position.toLowerCase().includes(q)) return true;
      if (e.office.toLowerCase().includes(q)) return true;
      if (e.email.toLowerCase().includes(q)) return true;
      if (e.phone && e.phone.toLowerCase().includes(q)) return true;

      // 2. Training record fields for this person
      const matchesRecord = e.records.some((r) => {
        if (r.courseTitle.toLowerCase().includes(q)) return true;
        if (r.category.toLowerCase().includes(q)) return true;
        if ((r.typeOfLd || getTypeOfLd(r)).toLowerCase().includes(q)) return true;
        if (r.provider && r.provider.toLowerCase().includes(q)) return true;
        if (r.certificateId && r.certificateId.toLowerCase().includes(q)) return true;
        return false;
      });

      return matchesRecord;
    });
  }, [employeeGroups, search, positionFilter, officeFilter]);

  const activeEmployee = useMemo(() => {
    if (selectedEmployee) {
      const found = employeeGroups.find((e) => e.name === selectedEmployee);
      if (found) return found;
    }
    return filteredEmployees[0] || employeeGroups[0] || null;
  }, [selectedEmployee, employeeGroups, filteredEmployees]);

  const toggleEmployeeExpand = (empName: string) => {
    setExpandedEmployees((prev) => ({
      ...prev,
      [empName]: !prev[empName],
    }));
  };

  const handleExpandAll = () => {
    const next: Record<string, boolean> = {};
    filteredEmployees.forEach((emp) => {
      next[emp.name] = true;
    });
    setExpandedEmployees(next);
  };

  const handleCollapseAll = () => {
    setExpandedEmployees({});
  };

  // Handlers for Person Modals
  const handleOpenAddPerson = () => {
    setPersonToEdit(null);
    setIsPersonModalOpen(true);
  };

  const handleOpenEditPerson = (emp: EmployeeItem) => {
    setPersonToEdit({
      id: emp.id,
      name: emp.name,
      email: emp.email,
      department: emp.office,
      jobTitle: emp.position,
      phone: emp.phone,
    });
    setIsPersonModalOpen(true);
  };

  const handleOpenDeletePerson = (emp: EmployeeItem) => {
    setPersonToDelete({
      id: emp.id,
      name: emp.name,
      email: emp.email,
      department: emp.office,
      jobTitle: emp.position,
      phone: emp.phone,
    });
  };

  const handleConfirmDeletePerson = (personId: string, personName: string) => {
    if (onDeletePerson) {
      onDeletePerson(personId, personName);
    }
    setPersonToDelete(null);
    if (selectedEmployee === personName) {
      setSelectedEmployee(null);
    }
  };

  // Handlers for Record Modals
  const handleOpenAddRecordForPerson = (emp: EmployeeItem) => {
    setRecordToEdit(null);
    setRecordPrefillPerson({
      id: emp.id,
      name: emp.name,
      email: emp.email,
      department: emp.office,
      jobTitle: emp.position,
      phone: emp.phone,
    });
    setIsRecordModalOpen(true);
  };

  const handleOpenEditRecord = (rec: TrainingRecord) => {
    setRecordToEdit(rec);
    setRecordPrefillPerson(null);
    setIsRecordModalOpen(true);
  };

  const handleDeleteRecordClick = (recId: string) => {
    if (window.confirm('Are you sure you want to delete this training record?')) {
      if (onDeleteRecord) {
        onDeleteRecord(recId);
      }
    }
  };

  const totalEmployeesCount = employeeGroups.length;
  const employeesWithTrainingsCount = employeeGroups.filter((e) => e.records.length > 0).length;
  const compliantStaffCount = employeeGroups.filter((e) => e.completedCount > 0).length;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#071710] tracking-tight font-classic">
            Employees &amp; Training Records
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Select an employee to view their completed trainings, hours, and certifications.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          {isSuperAdmin && (
            <button
              onClick={handleOpenAddPerson}
              className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-stone-600" />
              <span>Add Employee</span>
            </button>
          )}

          <button
            id="nameview-export-names-btn"
            onClick={() => {
              if (onOpenExportToSheets) {
                onOpenExportToSheets();
              } else {
                exportNamesSpreadsheet(records, { arrangement: 'crosstab' });
              }
            }}
            className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white hover:bg-stone-50 text-[#0d281e] border border-stone-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            title="Export personnel roster spreadsheet"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#0d281e]" />
            <span>Export Names</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 agri-card rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-stone-200 overflow-hidden">
        <div className="px-5 py-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-stone-500 block">Total Employees</span>
            <span className="text-2xl font-bold text-[#071710] font-mono tabular-nums mt-0.5 block">
              {totalEmployeesCount}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#0d281e] flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
        </div>

        <div className="px-5 py-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-stone-500 block">With Training Records</span>
            <span className="text-2xl font-bold text-[#071710] font-mono tabular-nums mt-0.5 block">
              {employeesWithTrainingsCount}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center">
            <Award className="w-4 h-4" />
          </div>
        </div>

        <div className="px-5 py-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-stone-500 block">With Completed Courses</span>
            <span className="text-2xl font-bold text-[#0d281e] font-mono tabular-nums mt-0.5 block">
              {compliantStaffCount}
            </span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-100/80 text-emerald-800 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="agri-card rounded-xl p-3.5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="nameview-search-input"
              type="text"
              placeholder="Search name, ID, position, office, or course..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:bg-white focus:border-[#0d281e] text-slate-800 transition-colors placeholder:text-stone-400"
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

          <div className="flex flex-wrap items-center gap-2">
            {/* Office Select */}
            <select
              id="nameview-office-select"
              value={officeFilter}
              onChange={(e) => setOfficeFilter(e.target.value)}
              aria-label="Filter by Office"
              className="text-xs bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg px-2.5 py-2 text-stone-700 font-medium focus:outline-hidden focus:border-[#0d281e] cursor-pointer"
            >
              <option value="all">All Offices ({employeeGroups.length})</option>
              {availableOffices.map((off) => {
                const countInOffice = employeeGroups.filter((e) => e.office === off).length;
                return (
                  <option key={off} value={off}>
                    {off} ({countInOffice})
                  </option>
                );
              })}
            </select>

            {/* Position Filter */}
            <div className="flex items-center p-0.5 bg-stone-100 rounded-lg border border-stone-200 text-xs">
              <button
                onClick={() => setPositionFilter('all')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  positionFilter === 'all'
                    ? 'bg-white text-[#0d281e] font-semibold shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setPositionFilter('needs-position')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  positionFilter === 'needs-position'
                    ? 'bg-white text-amber-800 font-semibold shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                No Position ({unassignedPositionsCount})
              </button>
              <button
                onClick={() => setPositionFilter('has-position')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  positionFilter === 'has-position'
                    ? 'bg-white text-[#0d281e] font-semibold shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Assigned ({withPositionsCount})
              </button>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center p-0.5 bg-stone-100 rounded-lg border border-stone-200 text-xs">
              <button
                onClick={() => setViewMode('accordion')}
                className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  viewMode === 'accordion'
                    ? 'bg-white text-[#0d281e] font-semibold shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
              <button
                onClick={() => setViewMode('split')}
                className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  viewMode === 'split'
                    ? 'bg-white text-[#0d281e] font-semibold shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Split</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs text-stone-500">
          <span className="font-mono tabular-nums">
            Showing {filteredEmployees.length} of {employeeGroups.length} employees
          </span>
          {viewMode === 'accordion' && filteredEmployees.length > 0 && (
            <div className="flex items-center space-x-3">
              <button
                onClick={handleExpandAll}
                className="text-xs text-stone-600 hover:text-[#0d281e] font-medium cursor-pointer"
              >
                Expand all
              </button>
              <button
                onClick={handleCollapseAll}
                className="text-xs text-stone-600 hover:text-[#0d281e] font-medium cursor-pointer"
              >
                Collapse all
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === 'accordion' ? (
        <div className="space-y-2.5">
          {filteredEmployees.length === 0 ? (
            <div className="p-10 bg-white rounded-xl border border-stone-200 text-center text-stone-500 text-xs space-y-2">
              <Users className="w-7 h-7 text-stone-300 mx-auto" />
              <p className="font-semibold text-slate-800 text-sm">
                {search ? `No employees match "${search}"` : 'No employees match the active filters'}
              </p>
              <button
                onClick={() => {
                  setSearch('');
                  setOfficeFilter('all');
                  setPositionFilter('all');
                }}
                className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer pt-1"
              >
                Reset filters
              </button>
            </div>
          ) : (
            filteredEmployees.map((emp) => {
              const isExpanded = !!expandedEmployees[emp.name];

              return (
                <div
                  key={emp.name}
                  id={`employee-card-${emp.name.toLowerCase().replace(/\s+/g, '-')}`}
                  className="bg-white rounded-xl border border-stone-200 hover:border-stone-300 transition-colors overflow-hidden"
                >
                  {/* Person Row Header */}
                  <div
                    onClick={() => toggleEmployeeExpand(emp.name)}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-stone-50/60 transition-colors select-none"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#0d281e] text-[#dfb76c] flex items-center justify-center font-bold text-xs shrink-0">
                        {emp.name.charAt(0)}
                      </div>

                      <div className="min-w-0">
                        <h2 className="font-semibold text-sm text-slate-900 truncate">
                          {emp.name}
                        </h2>

                        <div className="flex flex-wrap items-center gap-y-1 gap-x-2 text-xs text-stone-500 mt-0.5">
                          {editingPosEmpName === emp.name ? (
                            <div
                              className="inline-flex items-center gap-1.5 bg-stone-50 p-1 rounded-lg border border-stone-300"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="text"
                                placeholder="Enter position..."
                                value={editingPosValue}
                                onChange={(e) => setEditingPosValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveInlinePosition(emp);
                                  if (e.key === 'Escape') handleCancelInlineEdit();
                                }}
                                autoFocus
                                className="px-2 py-0.5 text-xs bg-white border border-stone-300 rounded font-medium text-slate-900 focus:outline-hidden focus:border-[#0d281e] min-w-[170px]"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveInlinePosition(emp)}
                                className="px-2 py-0.5 bg-[#0d281e] text-white text-[11px] font-semibold rounded cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={handleCancelInlineEdit}
                                className="px-1.5 py-0.5 text-stone-500 hover:text-stone-800 text-[11px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : emp.position ? (
                            <span className="inline-flex items-center gap-1 text-stone-700 font-medium">
                              <span>{emp.position}</span>
                              {isSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStartInlineEdit(emp);
                                  }}
                                  className="p-0.5 text-stone-400 hover:text-[#0d281e] transition-colors cursor-pointer"
                                  title="Edit position"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                              )}
                            </span>
                          ) : isSuperAdmin ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartInlineEdit(emp);
                              }}
                              className="text-xs font-medium text-[#0d281e] hover:underline cursor-pointer"
                            >
                              + Add position
                            </button>
                          ) : (
                            <span className="text-stone-400 italic">No position</span>
                          )}
                          <span className="text-stone-300">·</span>
                          <span>{emp.office}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end space-x-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                      <span className="inline-flex items-center space-x-1.5 text-xs font-medium text-stone-700 font-mono tabular-nums">
                        <span>
                          {emp.records.length} {emp.records.length === 1 ? 'training' : 'trainings'}
                        </span>
                        <span className="text-stone-300">·</span>
                        <span>{emp.totalHours} hrs</span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-stone-400 ml-1" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-stone-400 ml-1" />
                        )}
                      </span>

                      {isSuperAdmin && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditPerson(emp);
                          }}
                          title={`Edit profile for ${emp.name}`}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-[#0d281e] hover:bg-stone-100 transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expanded Section */}
                  {isExpanded && (
                    <div className="bg-stone-50/70 px-4 sm:px-5 py-4 border-t border-stone-200 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-stone-700">
                          Training History ({emp.records.length})
                        </span>

                        {isSuperAdmin && (
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handleOpenAddRecordForPerson(emp)}
                              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-[#0d281e] text-white hover:bg-[#153e2e] text-xs font-medium transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add Training</span>
                            </button>

                            <button
                              onClick={() => handleOpenEditPerson(emp)}
                              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-white hover:bg-stone-100 text-stone-700 text-xs font-medium transition-colors cursor-pointer border border-stone-200"
                            >
                              <Edit2 className="w-3 h-3 text-stone-600" />
                              <span>Edit Profile</span>
                            </button>

                            <button
                              onClick={() => handleOpenDeletePerson(emp)}
                              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-white hover:bg-rose-50 text-rose-700 text-xs font-medium transition-colors cursor-pointer border border-stone-200 hover:border-rose-200"
                            >
                              <Trash2 className="w-3 h-3 text-rose-600" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {emp.records.length === 0 ? (
                        <div className="py-5 text-center text-stone-500 text-xs space-y-2 bg-white rounded-lg border border-stone-200">
                          <p>No training records logged yet for {emp.name}.</p>
                          {isSuperAdmin && (
                            <button
                              onClick={() => handleOpenAddRecordForPerson(emp)}
                              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#0d281e] text-white text-xs font-medium cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add First Training</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="bg-white rounded-lg border border-stone-200 divide-y divide-stone-100">
                          {emp.records.map((rec, idx) => {
                            const typeOfLd = rec.typeOfLd || getTypeOfLd(rec);
                            return (
                              <div
                                key={rec.id || idx}
                                className="p-3 hover:bg-stone-50/70 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-2.5"
                              >
                                <div
                                  onClick={() => onViewRecord(rec)}
                                  className="min-w-0 flex-1 cursor-pointer space-y-0.5"
                                >
                                  <div className="text-xs font-semibold text-slate-900 hover:text-[#0d281e]">
                                    {rec.courseTitle}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-stone-500">
                                    <span>{rec.category}</span>
                                    <span className="text-stone-300">·</span>
                                    <span>{typeOfLd}</span>
                                    <span className="text-stone-300">·</span>
                                    <span className="font-mono tabular-nums">
                                      {rec.completionDate || rec.startDate}
                                    </span>
                                    <span className="text-stone-300">·</span>
                                    <span className="font-mono tabular-nums text-stone-700 font-medium">
                                      {rec.durationHours} hrs
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center space-x-3 shrink-0 self-end md:self-center">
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

                                  <button
                                    onClick={() => onViewRecord(rec)}
                                    className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
                                  >
                                    View
                                  </button>

                                  {isSuperAdmin && (
                                    <>
                                      <button
                                        onClick={() => handleOpenEditRecord(rec)}
                                        title="Edit training record"
                                        className="p-1 rounded text-stone-400 hover:text-[#0d281e] hover:bg-stone-100 transition-colors cursor-pointer"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>

                                      <button
                                        onClick={() => handleDeleteRecordClick(rec.id)}
                                        title="Delete training record"
                                        className="p-1 rounded text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* SPLIT DIRECTORY VIEW */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Personnel List */}
          <div className="lg:col-span-5 agri-card rounded-xl overflow-hidden flex flex-col max-h-[680px]">
            <div className="px-4 py-3 border-b border-stone-200 bg-[#f4f7f4] text-xs font-semibold text-[#071710] flex items-center justify-between">
              <span>Directory ({filteredEmployees.length})</span>
              <span className="text-stone-500 font-normal">Select employee</span>
            </div>
            <div className="overflow-y-auto divide-y divide-stone-100">
              {filteredEmployees.length === 0 ? (
                <div className="p-8 text-center text-stone-500 text-xs space-y-2">
                  <p>No personnel matches found.</p>
                  <button
                    onClick={() => setSearch('')}
                    className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                filteredEmployees.map((emp) => {
                  const isSelected = activeEmployee?.name === emp.name;
                  return (
                    <button
                      key={emp.name}
                      type="button"
                      onClick={() => setSelectedEmployee(emp.name)}
                      className={`w-full text-left px-4 py-3 flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#0d281e] to-[#163f2f] text-white'
                          : 'hover:bg-[#f8faf7] text-slate-900'
                      }`}
                    >
                      <div className="min-w-0 pr-3">
                        <div className="font-semibold text-xs truncate">{emp.name}</div>
                        <div className={`text-[11px] truncate mt-0.5 ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                          {emp.office}
                          {emp.position ? ` · ${emp.position}` : ''}
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <div className={`text-xs font-semibold ${isSelected ? 'text-[#dfb76c]' : 'text-[#0d281e]'}`}>
                          {emp.records.length} {emp.records.length === 1 ? 'record' : 'records'}
                        </div>
                        <div className={`text-[11px] ${isSelected ? 'text-stone-300' : 'text-stone-400'}`}>
                          {emp.totalHours} hrs
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Active Employee Profile & History */}
          <div className="lg:col-span-7">
            {activeEmployee ? (
              <div className="agri-card rounded-xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-stone-200">
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <h2 className="text-lg font-bold text-slate-900 font-classic truncate">
                        {activeEmployee.name}
                      </h2>
                      <span className="font-mono text-xs text-stone-400">{activeEmployee.id}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 text-xs text-stone-500 mt-1">
                      <span>{activeEmployee.office}</span>
                      <span className="text-stone-300">·</span>
                      {editingPosEmpName === activeEmployee.name ? (
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="text"
                            placeholder="Enter position..."
                            value={editingPosValue}
                            onChange={(e) => setEditingPosValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveInlinePosition(activeEmployee);
                              if (e.key === 'Escape') handleCancelInlineEdit();
                            }}
                            autoFocus
                            className="px-2 py-0.5 text-xs bg-white border border-stone-300 rounded font-medium text-slate-900 focus:outline-hidden focus:border-[#0d281e]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveInlinePosition(activeEmployee)}
                            className="px-2 py-0.5 bg-[#0d281e] text-white text-[11px] font-semibold rounded cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelInlineEdit}
                            className="text-[11px] text-stone-500 hover:text-stone-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : activeEmployee.position ? (
                        <span className="inline-flex items-center gap-1 text-stone-700 font-medium">
                          <span>{activeEmployee.position}</span>
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleStartInlineEdit(activeEmployee)}
                              className="p-0.5 text-stone-400 hover:text-[#0d281e] cursor-pointer"
                              title="Edit position"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          )}
                        </span>
                      ) : isSuperAdmin ? (
                        <button
                          type="button"
                          onClick={() => handleStartInlineEdit(activeEmployee)}
                          className="text-xs font-medium text-[#0d281e] hover:underline cursor-pointer"
                        >
                          + Add position
                        </button>
                      ) : (
                        <span className="text-stone-400 italic">No position</span>
                      )}
                    </div>

                    {activeEmployee.email && (
                      <div className="text-[11px] text-stone-400 font-mono mt-1">
                        {activeEmployee.email}
                        {activeEmployee.phone ? ` · ${activeEmployee.phone}` : ''}
                      </div>
                    )}
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
                    <div className="text-left sm:text-right">
                      <span className="text-xl font-bold text-[#071710] font-mono tabular-nums block">
                        {activeEmployee.totalHours} hrs
                      </span>
                      <span className="text-xs text-stone-500 font-mono tabular-nums">
                        {activeEmployee.completedCount} of {activeEmployee.records.length} completed
                      </span>
                    </div>

                    {isSuperAdmin && (
                      <div className="flex items-center space-x-1.5">
                        <button
                          onClick={() => handleOpenEditPerson(activeEmployee)}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-md text-xs font-medium cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleOpenDeletePerson(activeEmployee)}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-md text-xs font-medium cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
                      Training History ({activeEmployee.records.length})
                    </h3>
                    {isSuperAdmin && (
                      <button
                        onClick={() => handleOpenAddRecordForPerson(activeEmployee)}
                        className="inline-flex items-center space-x-1 text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Training</span>
                      </button>
                    )}
                  </div>

                  {activeEmployee.records.length === 0 ? (
                    <div className="p-6 bg-stone-50 rounded-xl border border-stone-200 text-center text-stone-600 text-xs space-y-2">
                      <p>No training records logged yet for {activeEmployee.name}.</p>
                      {isSuperAdmin && (
                        <button
                          onClick={() => handleOpenAddRecordForPerson(activeEmployee)}
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#0d281e] text-white text-xs font-medium cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add First Training</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y divide-stone-100 border border-stone-200 rounded-lg max-h-[460px] overflow-y-auto">
                      {activeEmployee.records.map((rec) => {
                        const typeOfLd = rec.typeOfLd || getTypeOfLd(rec);
                        return (
                          <div
                            key={rec.id}
                            className="p-3 hover:bg-stone-50 transition-colors flex items-center justify-between gap-3"
                          >
                            <div
                              onClick={() => onViewRecord(rec)}
                              className="space-y-0.5 min-w-0 flex-1 cursor-pointer"
                            >
                              <h4 className="text-xs font-semibold text-slate-900 truncate">
                                {rec.courseTitle}
                              </h4>
                              <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-stone-500">
                                <span className="font-mono tabular-nums">
                                  {rec.completionDate || rec.startDate}
                                </span>
                                <span>·</span>
                                <span className="font-mono tabular-nums">{rec.durationHours} hrs</span>
                                <span>·</span>
                                <span>{typeOfLd}</span>
                                <span>·</span>
                                <span className="truncate max-w-[140px]">{rec.category}</span>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2 shrink-0">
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

                              {isSuperAdmin && (
                                <>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenEditRecord(rec);
                                    }}
                                    title="Edit record"
                                    className="p-1 rounded-md text-stone-400 hover:text-[#0d281e] hover:bg-stone-100 cursor-pointer"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteRecordClick(rec.id);
                                    }}
                                    title="Delete record"
                                    className="p-1 rounded-md text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}

                              <button
                                onClick={() => onViewRecord(rec)}
                                className="text-xs text-[#0d281e] font-semibold hover:underline cursor-pointer"
                              >
                                View
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-12 bg-white rounded-xl border border-stone-200 text-center text-stone-500 text-xs">
                Select an employee from the directory to view their records.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Person Master Edit/Create Modal */}
      <PersonFormModal
        isOpen={isPersonModalOpen}
        onClose={() => setIsPersonModalOpen(false)}
        initialPerson={personToEdit}
        onSave={(savedPerson, initialRec, origPerson) => {
          if (onSavePerson) {
            onSavePerson(savedPerson, initialRec, origPerson);
          }
          setIsPersonModalOpen(false);
          setSelectedEmployee(savedPerson.name);
          setExpandedEmployees((prev) => ({ ...prev, [savedPerson.name]: true }));
        }}
      />

      {/* Delete Person Confirmation Modal */}
      <DeletePersonConfirmModal
        isOpen={Boolean(personToDelete)}
        person={personToDelete}
        recordsCount={personToDelete ? (employeeGroups.find((e) => e.name === personToDelete.name)?.records.length || 0) : 0}
        totalHours={personToDelete ? (employeeGroups.find((e) => e.name === personToDelete.name)?.totalHours || 0) : 0}
        onClose={() => setPersonToDelete(null)}
        onConfirmDelete={handleConfirmDeletePerson}
      />

      {/* Record Edit/Add Modal */}
      <RecordFormModal
        isOpen={isRecordModalOpen}
        onClose={() => {
          setIsRecordModalOpen(false);
          setRecordToEdit(null);
          setRecordPrefillPerson(null);
        }}
        initialRecord={recordToEdit}
        prefilledPerson={recordPrefillPerson}
        persons={persons}
        onSave={(rec) => {
          if (onSaveRecord) {
            onSaveRecord(rec);
          }
          setIsRecordModalOpen(false);
          setRecordToEdit(null);
          setRecordPrefillPerson(null);
        }}
      />
    </div>
  );
};
