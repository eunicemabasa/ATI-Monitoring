import React, { useState, useMemo, useEffect } from 'react';
import { TrainingRecord } from '../types';
import { exportOrganizedSpreadsheet, exportFilteredSpreadsheet, exportCategoriesSpreadsheet } from '../utils/excelExport';
import {
  Building2,
  GraduationCap,
  Search,
  Download,
  User,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Award,
  ChevronDown,
  ChevronUp,
  Plus,
  Mail,
  Sprout,
  Filter,
  X,
  LayoutGrid,
  Table as TableIcon,
  Users,
  Wheat,
  Eye,
  Info,
  FileSpreadsheet,
  Check,
} from 'lucide-react';
import { NavTab } from './Sidebar';

export const SPECIFIC_CATEGORIES = [
  {
    name: 'Rice',
    code: 'RICE',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
    accentColor: 'text-amber-700',
    description: 'PalayCheck system, inbred & hybrid seed production, RCEF mechanization, digital rice crop manager (RCM), and nutrient diagnosis.',
    tagline: 'Staple Grain Productivity & Seed Systems',
    icon: '🌾',
  },
  {
    name: 'Corn and Cassava',
    code: 'CORN',
    badgeColor: 'bg-yellow-100 text-yellow-900 border-yellow-300',
    accentColor: 'text-yellow-700',
    description: 'Quality Protein Maize (QPM), hybrid seed certification, cassava pest management, feed systems, and post-harvest aflatoxin prevention.',
    tagline: 'Feed Grains & Industrial Root Crops',
    icon: '🌽',
  },
  {
    name: 'Livestock and Poultry',
    code: 'LIVE',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-300',
    accentColor: 'text-rose-700',
    description: 'Artificial insemination, ruminant breeding, free-range poultry development, and African Swine Fever (ASF) biosecurity protocols.',
    tagline: 'Animal Husbandry, Breeding & Disease Control',
    icon: '🐄',
  },
  {
    name: 'High-Value Crops (HVCDP)',
    code: 'HVCDP',
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    accentColor: 'text-emerald-700',
    description: 'Good Agricultural Practices (PhilGAP) for high-value fruits & vegetables, specialty coffee grading, cacao tablea, and off-season horticulture.',
    tagline: 'Commercial Horticulture & Agribusiness',
    icon: '☕',
  },
  {
    name: 'Organic Agriculture',
    code: 'ORGA',
    badgeColor: 'bg-green-100 text-green-900 border-green-300',
    accentColor: 'text-green-700',
    description: 'Participatory Guarantee Systems (PGS, RA 11511), biological concoctions, microbial fertilizers, and commercial vermicomposting.',
    tagline: 'Ecological Farming, Standards & PGS Certification',
    icon: '🌿',
  },
  {
    name: 'Urban and Peri-Urban Agriculture',
    code: 'URBAN',
    badgeColor: 'bg-teal-100 text-teal-900 border-teal-300',
    accentColor: 'text-teal-700',
    description: 'SNAP hydroponics, aquaponics, vertical farming systems, containerized community gardens, and urban agribusiness incubation.',
    tagline: 'City Food Resiliency & Soilless Cultivation',
    icon: '🌱',
  },
] as const;

export interface CategoryBrowserProps {
  records: TrainingRecord[];
  isSuperAdmin?: boolean;
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
  onSelectTab?: (tab: NavTab) => void;
  onFilterByCategory?: (cat: string) => void;
  onFilterByDepartment?: (dept: string) => void;
  onFilterByDeliveryMode?: (mode: string) => void;
  onViewRecord?: (record: TrainingRecord) => void;
  onOpenAddModal?: () => void;
  onOpenExportToSheets?: () => void;
}

export interface PersonnelCategorySummary {
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  department: string;
  jobTitle: string;
  totalCategoryHours: number;
  completedCategoryHours: number;
  trainingsCount: number;
  completedCount: number;
  records: TrainingRecord[];
  latestTrainingDate: string;
}

export function matchesCategory(
  recordCat: string | undefined,
  recordTitle: string | undefined,
  targetCat: string
): boolean {
  const rc = (recordCat || '').trim().toLowerCase();
  const tc = targetCat.trim().toLowerCase();
  const rt = (recordTitle || '').trim().toLowerCase();

  if (rc === tc) return true;

  if (tc === 'rice') {
    if (rc.includes('rice')) return true;
    if (
      rt.includes('rice') ||
      rt.includes('palay') ||
      rt.includes('inbred') ||
      rt.includes('rcef') ||
      rt.includes('palaycheck')
    )
      return true;
  }
  if (tc === 'corn and cassava' || tc === 'corn & cassava') {
    if (rc.includes('corn') || rc.includes('cassava')) return true;
    if (
      rt.includes('corn') ||
      rt.includes('cassava') ||
      rt.includes('maize') ||
      rt.includes('sorghum')
    )
      return true;
  }
  if (tc === 'livestock and poultry' || tc === 'livestock & poultry') {
    if (rc.includes('livestock') || rc.includes('poultry')) return true;
    if (
      rt.includes('livestock') ||
      rt.includes('poultry') ||
      rt.includes('swine') ||
      rt.includes('pig') ||
      rt.includes('animal') ||
      rt.includes('asf') ||
      rt.includes('insemination')
    )
      return true;
  }
  if (tc.includes('high-value') || tc.includes('hvcdp')) {
    if (rc.includes('high-value') || rc.includes('hvcdp') || rc.includes('high value')) return true;
    if (
      rt.includes('cacao') ||
      rt.includes('coffee') ||
      rt.includes('horticulture') ||
      rt.includes('mango') ||
      rt.includes('fruit') ||
      rt.includes('vegetable') ||
      rt.includes('philgap')
    )
      return true;
  }
  if (tc.includes('organic')) {
    if (rc.includes('organic')) return true;
    if (
      rt.includes('organic') ||
      rt.includes('pgs') ||
      rt.includes('vermicompost') ||
      rt.includes('natural farming')
    )
      return true;
  }
  if (tc.includes('urban')) {
    if (rc.includes('urban') || rc.includes('peri-urban')) return true;
    if (
      rt.includes('hydroponic') ||
      rt.includes('aquaponic') ||
      rt.includes('vertical farming') ||
      rt.includes('urban agriculture') ||
      rt.includes('peri-urban')
    )
      return true;
  }

  return false;
}

export const CategoryBrowser: React.FC<CategoryBrowserProps> = ({
  records,
  isSuperAdmin = false,
  selectedCategory: propSelectedCategory,
  onSelectCategory,
  onViewRecord,
  onOpenAddModal,
  onOpenExportToSheets,
}) => {
  const [internalCategory, setInternalCategory] = useState<string>(
    propSelectedCategory || 'Rice'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPersonFilter, setSelectedPersonFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Completed' | 'In Progress'>('All');
  const [expandedPersonnel, setExpandedPersonnel] = useState<Record<string, boolean>>({});
  const [sortBy, setSortBy] = useState<'name' | 'trainings' | 'recent'>('name');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Close export dropdown when clicking outside
  useEffect(() => {
    if (!isExportMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('#export-dropdown-container')) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isExportMenuOpen]);

  // Synchronize prop updates
  useEffect(() => {
    if (propSelectedCategory) {
      setInternalCategory(propSelectedCategory);
      setSelectedPersonFilter(null);
    }
  }, [propSelectedCategory]);

  const selectedCategory = propSelectedCategory || internalCategory;

  const handleSelectProgram = (catName: string) => {
    setInternalCategory(catName);
    setSelectedPersonFilter(null);
    setSearchTerm('');
    if (onSelectCategory) {
      onSelectCategory(catName);
    }
  };

  // Compute personnel grouped for the 6 specific banner categories
  const categoryPersonnelMap = useMemo(() => {
    const map = new Map<string, PersonnelCategorySummary[]>();

    SPECIFIC_CATEGORIES.forEach((catObj) => {
      const catName = catObj.name;
      // Filter records matching this category and its curriculum
      const matchedRecords = records.filter((r) =>
        matchesCategory(r.category, r.courseTitle, catName)
      );

      // Group matched records by personnel
      const personnelMap = new Map<string, PersonnelCategorySummary>();

      matchedRecords.forEach((r) => {
        const key = r.employeeId || r.employeeName;
        if (!personnelMap.has(key)) {
          personnelMap.set(key, {
            employeeId: r.employeeId,
            employeeName: r.employeeName,
            employeeEmail: r.employeeEmail,
            department: r.department,
            jobTitle: r.jobTitle,
            totalCategoryHours: 0,
            completedCategoryHours: 0,
            trainingsCount: 0,
            completedCount: 0,
            records: [],
            latestTrainingDate: '',
          });
        }

        const person = personnelMap.get(key)!;
        person.records.push(r);
        person.trainingsCount++;
        person.totalCategoryHours += r.durationHours || 0;

        if (r.status === 'Completed') {
          person.completedCount++;
          person.completedCategoryHours += r.durationHours || 0;
        }

        const rDate = r.completionDate || r.startDate || '';
        if (rDate > person.latestTrainingDate) {
          person.latestTrainingDate = rDate;
        }
      });

      // Calculate formatted totals
      const personnelList = Array.from(personnelMap.values()).map((p) => {
        return {
          ...p,
          totalCategoryHours: Math.round(p.totalCategoryHours * 10) / 10,
          completedCategoryHours: Math.round(p.completedCategoryHours * 10) / 10,
        };
      });

      map.set(catName, personnelList);
    });

    return map;
  }, [records]);

  // Active Category Meta
  const activeCategoryMeta = useMemo(() => {
    return (
      SPECIFIC_CATEGORIES.find((c) => c.name === selectedCategory) || SPECIFIC_CATEGORIES[0]
    );
  }, [selectedCategory]);

  // Personnel for the active category
  const activeCategoryPersonnel = useMemo(() => {
    return categoryPersonnelMap.get(selectedCategory) || [];
  }, [categoryPersonnelMap, selectedCategory]);

  // Filter and sort active personnel
  const filteredPersonnel = useMemo(() => {
    let list = [...activeCategoryPersonnel];

    // Single person chip filter
    if (selectedPersonFilter) {
      list = list.filter((p) => p.employeeName === selectedPersonFilter);
    }

    // Search filter
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (p) =>
          p.employeeName.toLowerCase().includes(q) ||
          p.jobTitle.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q) ||
          p.employeeId.toLowerCase().includes(q) ||
          p.employeeEmail.toLowerCase().includes(q) ||
          p.records.some((r) => r.courseTitle.toLowerCase().includes(q))
      );
    }

    // Status filter
    if (statusFilter !== 'All') {
      list = list.filter((p) =>
        p.records.some((r) => r.status === statusFilter)
      );
    }

    // Sorting
    list.sort((a, b) => {
      if (sortBy === 'name') {
        return a.employeeName.localeCompare(b.employeeName);
      }
      if (sortBy === 'trainings') {
        return b.trainingsCount - a.trainingsCount;
      }
      if (sortBy === 'recent') {
        return (b.latestTrainingDate || '').localeCompare(a.latestTrainingDate || '');
      }
      return 0;
    });

    return list;
  }, [activeCategoryPersonnel, selectedPersonFilter, searchTerm, statusFilter, sortBy]);

  // Metrics for active category
  const categoryMetrics = useMemo(() => {
    const totalPersonnel = activeCategoryPersonnel.length;
    const totalHours =
      Math.round(
        activeCategoryPersonnel.reduce((sum, p) => sum + p.completedCategoryHours, 0) * 10
      ) / 10;
    const totalTrainings = activeCategoryPersonnel.reduce(
      (sum, p) => sum + p.trainingsCount,
      0
    );
    const completedTrainings = activeCategoryPersonnel.reduce(
      (sum, p) => sum + p.completedCount,
      0
    );
    const completionRate =
      totalTrainings > 0 ? Math.round((completedTrainings / totalTrainings) * 100) : 0;

    const uniqueOffices = new Set(
      activeCategoryPersonnel.map((p) => p.department?.trim()).filter(Boolean)
    ).size;

    return {
      totalPersonnel,
      totalHours,
      totalTrainings,
      completionRate,
      uniqueOffices,
    };
  }, [activeCategoryPersonnel]);

  // Toggle accordion expand
  const togglePersonnelExpand = (key: string) => {
    setExpandedPersonnel((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Expand all or collapse all
  const handleToggleAll = (expand: boolean) => {
    const next: Record<string, boolean> = {};
    if (expand) {
      filteredPersonnel.forEach((p) => {
        const key = p.employeeId || p.employeeName;
        next[key] = true;
      });
    }
    setExpandedPersonnel(next);
  };

  // Helper to format and escape CSV cell
  const formatCsvCell = (value: any): string => {
    if (value === null || value === undefined) return '""';
    const str = String(value).replace(/\r?\n|\r/g, ' ').trim();
    return `"${str.replace(/"/g, '""')}"`;
  };

  // Trigger organized CSV file download
  const triggerCsvDownload = (csvRows: (string | number)[][], filename: string) => {
    const BOM = '\uFEFF';
    const csvContent =
      BOM +
      csvRows
        .map((row) => row.map((cell) => formatCsvCell(cell)).join(','))
        .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Export organized CSV roster
  const handleExportCsv = (mode: 'active' | 'all') => {
    const CSV_HEADERS = [
      'No.',
      'Commodity Program',
      'Program Code',
      'Employee Full Name',
      'Office / Operating Unit',
      'Position / Job Title',
      'Email Address',
      'Total Program Hours',
      'Total Courses Enrolled',
      'Training Course Title',
      'Type of L&D',
      'Duration (Hours)',
      'Start Date',
      'Completion Date',
      'Delivery Mode',
      'Training Status',
      'Training Provider',
      'Remarks / Specialization',
    ];

    const dateStamp = new Date().toISOString().split('T')[0];

    if (mode === 'active') {
      const activeMeta = SPECIFIC_CATEGORIES.find((c) => c.name === selectedCategory);
      const programCode = activeMeta ? activeMeta.code : 'AGRI';

      // Sort personnel alphabetically by employee name
      const sortedPersonnel = [...activeCategoryPersonnel].sort((a, b) =>
        a.employeeName.localeCompare(b.employeeName)
      );

      const rows: (string | number)[][] = [CSV_HEADERS];
      let rowNumber = 1;

      sortedPersonnel.forEach((person) => {
        const sortedRecords = [...person.records].sort((a, b) => {
          const dateA = a.completionDate || a.startDate || '';
          const dateB = b.completionDate || b.startDate || '';
          return dateA.localeCompare(dateB);
        });

        if (sortedRecords.length === 0) {
          rows.push([
            rowNumber++,
            selectedCategory,
            programCode,
            person.employeeName || '',
            person.department || '',
            person.jobTitle || '',
            person.employeeEmail || '',
            Number(person.completedCategoryHours || 0).toFixed(1),
            0,
            'Enrolled in program (No course records logged yet)',
            'N/A',
            0,
            'N/A',
            'N/A',
            'N/A',
            'Enrolled',
            'DA-ATI',
            activeMeta?.description || '',
          ]);
        } else {
          sortedRecords.forEach((rec) => {
            rows.push([
              rowNumber++,
              selectedCategory,
              programCode,
              person.employeeName || rec.employeeName || '',
              person.department || rec.department || '',
              person.jobTitle || rec.jobTitle || '',
              person.employeeEmail || rec.employeeEmail || '',
              Number(person.completedCategoryHours || 0).toFixed(1),
              person.records.length,
              rec.courseTitle || '',
              rec.typeOfLd || 'Technical',
              Number(rec.durationHours || 0).toFixed(1),
              rec.startDate || '',
              rec.completionDate || '',
              rec.deliveryMode || 'In-Person Workshop',
              rec.status || 'Completed',
              rec.provider || 'DA-ATI',
              rec.notes || '',
            ]);
          });
        }
      });

      const cleanCategoryName = selectedCategory.replace(/[^a-zA-Z0-9]/g, '_');
      const filename = `DA_ATI_${cleanCategoryName}_Personnel_Roster_${dateStamp}.csv`;
      triggerCsvDownload(rows, filename);

      setExportNotice(
        `Exported organized ${selectedCategory} roster (${sortedPersonnel.length} personnel, ${rows.length - 1} records).`
      );
    } else {
      // Export All 6 Banner Programs Master Roster
      const rows: (string | number)[][] = [CSV_HEADERS];
      let rowNumber = 1;
      let totalExportedPersons = 0;

      SPECIFIC_CATEGORIES.forEach((cat) => {
        const personnel = categoryPersonnelMap.get(cat.name) || [];
        totalExportedPersons += personnel.length;

        const sortedPersonnel = [...personnel].sort((a, b) =>
          a.employeeName.localeCompare(b.employeeName)
        );

        sortedPersonnel.forEach((person) => {
          const sortedRecords = [...person.records].sort((a, b) => {
            const dateA = a.completionDate || a.startDate || '';
            const dateB = b.completionDate || b.startDate || '';
            return dateA.localeCompare(dateB);
          });

          if (sortedRecords.length === 0) {
            rows.push([
              rowNumber++,
              cat.name,
              cat.code,
              person.employeeName || '',
              person.department || '',
              person.jobTitle || '',
              person.employeeEmail || '',
              Number(person.completedCategoryHours || 0).toFixed(1),
              0,
              'Enrolled in program (No course records logged yet)',
              'N/A',
              0,
              'N/A',
              'N/A',
              'N/A',
              'Enrolled',
              'DA-ATI',
              cat.description || '',
            ]);
          } else {
            sortedRecords.forEach((rec) => {
              rows.push([
                rowNumber++,
                cat.name,
                cat.code,
                person.employeeName || rec.employeeName || '',
                person.department || rec.department || '',
                person.jobTitle || rec.jobTitle || '',
                person.employeeEmail || rec.employeeEmail || '',
                Number(person.completedCategoryHours || 0).toFixed(1),
                person.records.length,
                rec.courseTitle || '',
                rec.typeOfLd || 'Technical',
                Number(rec.durationHours || 0).toFixed(1),
                rec.startDate || '',
                rec.completionDate || '',
                rec.deliveryMode || 'In-Person Workshop',
                rec.status || 'Completed',
                rec.provider || 'DA-ATI',
                rec.notes || '',
              ]);
            });
          }
        });
      });

      const filename = `DA_ATI_All_6_Commodity_Programs_Master_Roster_${dateStamp}.csv`;
      triggerCsvDownload(rows, filename);

      setExportNotice(
        `Exported organized Master Roster for all 6 Commodity Programs (${totalExportedPersons} total personnel entries).`
      );
    }

    setTimeout(() => {
      setExportNotice(null);
    }, 4500);
  };

  return (
    <div id="category-browser-page" className="space-y-5 animate-in fade-in duration-200">
      {/* Clean Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#071710] font-classic tracking-tight">
            Commodity Categories
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Select a category below to review trained personnel, hours, and courses.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <div className="relative inline-flex" id="export-dropdown-container">
            <button
              id="export-category-csv-btn"
              onClick={() => {
                exportCategoriesSpreadsheet(records, {
                  specificCategory: selectedCategory,
                  arrangement: 'grouped',
                });
                setExportNotice(`Exported ${selectedCategory} spreadsheet.`);
              }}
              disabled={activeCategoryPersonnel.length === 0}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-l-lg bg-white hover:bg-stone-50 text-[#0d281e] border border-stone-300 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#0d281e]" />
              <span>Export {selectedCategory}</span>
            </button>

            <button
              id="export-dropdown-toggle-btn"
              type="button"
              onClick={() => setIsExportMenuOpen((prev) => !prev)}
              className="px-2 py-2 rounded-r-lg border border-l-0 border-stone-300 bg-white hover:bg-stone-50 text-stone-600 text-xs transition-colors cursor-pointer"
              title="More export options"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {isExportMenuOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-72 rounded-xl bg-white border border-stone-200 shadow-lg z-50 p-1.5 space-y-0.5 text-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    exportFilteredSpreadsheet(
                      records.filter((r) => r.category === selectedCategory),
                      `${selectedCategory} Program Roster`,
                      `DA_ATI_${selectedCategory.replace(/\s+/g, '_')}`
                    );
                    setIsExportMenuOpen(false);
                    setExportNotice(`Exported ${selectedCategory} Excel workbook.`);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-stone-50 transition-colors flex items-center space-x-2.5 text-xs font-medium cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#0d281e] shrink-0" />
                  <span>Export {selectedCategory} (.xlsx)</span>
                </button>

                {onOpenExportToSheets && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsExportMenuOpen(false);
                      onOpenExportToSheets();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-stone-50 transition-colors flex items-center space-x-2.5 text-xs font-medium cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#8d6910] shrink-0" />
                    <span>All 6 Categories Workbook (.xlsx)</span>
                  </button>
                )}

                <div className="border-t border-stone-100 my-1" />

                <button
                  type="button"
                  onClick={() => {
                    handleExportCsv('active');
                    setIsExportMenuOpen(false);
                  }}
                  disabled={activeCategoryPersonnel.length === 0}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-stone-50 transition-colors flex items-center space-x-2.5 text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4 text-stone-500 shrink-0" />
                  <span>{selectedCategory} CSV Roster</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleExportCsv('all');
                    setIsExportMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-stone-50 transition-colors flex items-center space-x-2.5 text-xs font-medium cursor-pointer"
                >
                  <Download className="w-4 h-4 text-stone-500 shrink-0" />
                  <span>All 6 Categories Master CSV</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 6 Category Selector Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {SPECIFIC_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.name;
          const personnelUnderProgram = categoryPersonnelMap.get(cat.name) || [];
          const totalPersonnelCount = personnelUnderProgram.length;
          const totalHours = Math.round(
            personnelUnderProgram.reduce((acc, p) => acc + p.completedCategoryHours, 0)
          );

          return (
            <button
              key={cat.name}
              id={`category-tab-${cat.code.toLowerCase()}`}
              onClick={() => handleSelectProgram(cat.name)}
              className={`flex flex-col justify-between text-left p-4 rounded-xl border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-gradient-to-br from-[#0b261b] to-[#153e2e] text-white border-[#c5a059]/60 shadow-md -translate-y-0.5'
                  : 'agri-card text-slate-800 hover:-translate-y-0.5'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mb-1.5">
                  <span
                    className={`px-1.5 py-0.5 rounded font-semibold ${
                      isSelected
                        ? 'bg-[#dfb76c]/20 text-[#dfb76c]'
                        : `${cat.badgeColor}`
                    }`}
                  >
                    {cat.code}
                  </span>
                  <span className={isSelected ? 'text-stone-200' : 'text-stone-500'}>
                    {totalPersonnelCount} staff
                  </span>
                </div>
                <h3 className={`font-semibold text-xs leading-snug line-clamp-2 ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                  {cat.name}
                </h3>
              </div>
              <div className={`mt-3 pt-2 border-t text-[11px] font-mono tabular-nums flex items-center justify-between ${isSelected ? 'border-white/15 text-[#dfb76c]' : 'border-stone-100 text-[#0d281e]'}`}>
                <span>Completed</span>
                <strong className="font-bold">{totalHours} hrs</strong>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Category Summary Banner */}
      <div className="agri-card rounded-xl overflow-hidden">
        <div className="bg-gradient-to-r from-[#0d281e] to-[#174231] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-medium text-[#dfb76c] block">
              {activeCategoryMeta.tagline}
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-white font-classic">
              {activeCategoryMeta.name}
            </h2>
            <p className="text-xs text-stone-200/90 max-w-3xl">
              {activeCategoryMeta.description}
            </p>
          </div>
          <div className="shrink-0 hidden sm:flex items-center space-x-2 text-xs text-[#dfb76c] font-mono tabular-nums bg-white/10 px-3.5 py-2 rounded-lg border border-white/15">
            <Sprout className="w-4 h-4" />
            <span>{categoryMetrics.totalHours} total hrs</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-stone-200 bg-white">
          <div className="px-5 py-4">
            <span className="text-[11px] text-stone-500 block">Enrolled Personnel</span>
            <span className="text-xl font-bold text-[#071710] font-mono tabular-nums mt-0.5 block">
              {categoryMetrics.totalPersonnel}
            </span>
          </div>
          <div className="px-5 py-4">
            <span className="text-[11px] text-stone-500 block">Training Hours</span>
            <span className="text-xl font-bold text-[#0d281e] font-mono tabular-nums mt-0.5 block">
              {categoryMetrics.totalHours} hrs
            </span>
          </div>
          <div className="px-5 py-4">
            <span className="text-[11px] text-stone-500 block">Course Records</span>
            <span className="text-xl font-bold text-[#071710] font-mono tabular-nums mt-0.5 block">
              {categoryMetrics.totalTrainings}
            </span>
          </div>
          <div className="px-5 py-4">
            <span className="text-[11px] text-stone-500 block">Offices Represented</span>
            <span className="text-xl font-bold text-emerald-700 font-mono tabular-nums mt-0.5 block">
              {categoryMetrics.uniqueOffices}
            </span>
          </div>
        </div>
      </div>

      {/* Search, Filter & View Controls */}
      <div className="agri-card rounded-xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="category-personnel-search"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Search in ${selectedCategory}...`}
            className="w-full pl-9 pr-8 py-2 text-xs bg-stone-50 rounded-lg border border-stone-200 focus:outline-hidden focus:bg-white focus:border-[#0d281e] transition-colors"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5 cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto justify-end flex-wrap gap-y-2">
          <select
            id="category-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            aria-label="Filter by Status"
            className="text-xs bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-2 text-slate-700 focus:outline-hidden focus:border-[#0d281e] cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="Completed">Completed Only</option>
            <option value="In Progress">In Progress</option>
          </select>

          <select
            id="category-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            aria-label="Sort Personnel"
            className="text-xs bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-2 text-slate-700 focus:outline-hidden focus:border-[#0d281e] cursor-pointer"
          >
            <option value="name">Name (A-Z)</option>
            <option value="trainings">Most Courses</option>
            <option value="recent">Most Recent</option>
          </select>

          <div className="flex items-center p-0.5 bg-stone-100 rounded-lg border border-stone-200 text-xs">
            <button
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white text-[#0d281e] font-semibold shadow-2xs'
                  : 'text-stone-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white text-[#0d281e] font-semibold shadow-2xs'
                  : 'text-stone-600 hover:text-slate-900'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>

          {viewMode === 'cards' && (
            <div className="hidden sm:flex items-center space-x-2 pl-1">
              <button
                onClick={() => handleToggleAll(true)}
                className="text-xs text-stone-500 hover:text-[#0d281e] font-medium cursor-pointer"
              >
                Expand all
              </button>
              <button
                onClick={() => handleToggleAll(false)}
                className="text-xs text-stone-500 hover:text-[#0d281e] font-medium cursor-pointer"
              >
                Collapse
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Personnel List Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="font-semibold text-slate-900 text-sm">
            Personnel in {selectedCategory} ({filteredPersonnel.length})
          </h3>

          <span className="text-xs text-stone-500">
            {viewMode === 'cards' ? 'Expand a card to inspect courses' : 'Directory table'}
          </span>
        </div>

        {/* Empty State */}
        {filteredPersonnel.length === 0 ? (
          <div className="bg-white rounded-xl p-10 border border-stone-200 text-center space-y-3">
            <User className="w-7 h-7 text-stone-300 mx-auto" />
            <h4 className="font-semibold text-slate-800 text-sm">
              No personnel found under {selectedCategory}
            </h4>
            <p className="text-xs text-stone-500 max-w-md mx-auto">
              {searchTerm || selectedPersonFilter
                ? 'No personnel match your current filters.'
                : `No training records are logged under "${selectedCategory}" yet.`}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              {(searchTerm || selectedPersonFilter) && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedPersonFilter(null);
                  }}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-stone-300 text-slate-700 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear Filters</span>
                </button>
              )}
              {isSuperAdmin && onOpenAddModal && (
                <button
                  onClick={onOpenAddModal}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#0d281e] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Training Record</span>
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'table' ? (
          <div className="agri-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 bg-[#f4f7f4] text-[#071710] font-semibold">
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Office</th>
                    <th className="py-3 px-4">Position</th>
                    <th className="py-3 px-4">Courses ({selectedCategory})</th>
                    <th className="py-3 px-4 text-right">Hours</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredPersonnel.map((person) => {
                    const personKey = person.employeeId || person.employeeName;
                    return (
                      <tr key={personKey} className="hover:bg-stone-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{person.employeeName}</div>
                          <div className="text-[11px] text-stone-400 font-mono">{person.employeeId}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{person.department}</td>
                        <td className="py-3 px-4 text-stone-600">{person.jobTitle || '—'}</td>
                        <td className="py-3 px-4 max-w-xs">
                          {person.records.length > 1 ? (
                            <div>
                              <button
                                onClick={() => togglePersonnelExpand(personKey)}
                                className="inline-flex items-center space-x-1 text-[#0d281e] font-semibold hover:underline cursor-pointer"
                              >
                                <span>{person.records.length} trainings</span>
                                {expandedPersonnel[personKey] ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                              {expandedPersonnel[personKey] && (
                                <div className="mt-1.5 space-y-1 pt-1.5 border-t border-stone-100">
                                  {person.records.map((rec) => (
                                    <div
                                      key={rec.id}
                                      onClick={() => onViewRecord && onViewRecord(rec)}
                                      className="text-[11px] text-slate-700 hover:text-[#0d281e] hover:underline cursor-pointer truncate"
                                      title={rec.courseTitle}
                                    >
                                      {rec.courseTitle} ({rec.durationHours}h)
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div>
                              {person.records.map((rec) => (
                                <div
                                  key={rec.id}
                                  onClick={() => onViewRecord && onViewRecord(rec)}
                                  className="text-[11px] font-medium text-slate-800 hover:text-[#0d281e] hover:underline cursor-pointer truncate"
                                  title={rec.courseTitle}
                                >
                                  {rec.courseTitle} ({rec.durationHours}h)
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {person.completedCategoryHours} hrs
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-medium ${
                              person.completedCount === person.trainingsCount
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {person.completedCount}/{person.trainingsCount} Done
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {onViewRecord && person.records.length > 0 && (
                            <button
                              onClick={() => onViewRecord(person.records[0])}
                              className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
                            >
                              View
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredPersonnel.map((person) => {
              const personKey = person.employeeId || person.employeeName;
              const isExpanded = !!expandedPersonnel[personKey];

              return (
                <div
                  key={personKey}
                  id={`personnel-card-${(person.employeeId || person.employeeName).toLowerCase()}`}
                  className="bg-white rounded-xl border border-stone-200 hover:border-stone-300 transition-colors overflow-hidden"
                >
                  <div
                    onClick={() => togglePersonnelExpand(personKey)}
                    className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 cursor-pointer hover:bg-stone-50/60 transition-colors"
                  >
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#0d281e] text-[#dfb76c] flex items-center justify-center font-bold text-xs shrink-0">
                        {person.employeeName
                          .split(' ')
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join('')}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="font-semibold text-slate-900 text-sm truncate">
                          {person.employeeName}
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-stone-500 mt-0.5">
                          <span>{person.jobTitle || 'No position'}</span>
                          <span className="text-stone-300">·</span>
                          <span>{person.department}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-stone-100">
                      <div className="text-right font-mono tabular-nums">
                        <span className="text-xs font-semibold text-slate-900">
                          {person.completedCategoryHours} hrs
                        </span>
                        <span className="text-stone-300 mx-1.5">·</span>
                        <span className="text-xs text-stone-600">
                          {person.trainingsCount} {person.trainingsCount === 1 ? 'course' : 'courses'}
                        </span>
                      </div>

                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-stone-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-stone-400" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="bg-stone-50/70 px-4 py-3.5 border-t border-stone-200">
                      <div className="divide-y divide-stone-100 rounded-lg border border-stone-200 bg-white overflow-hidden text-xs">
                        {person.records.map((rec) => (
                          <div
                            key={rec.id}
                            onClick={() => onViewRecord && onViewRecord(rec)}
                            className="p-3 hover:bg-stone-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-slate-900 truncate">
                                {rec.courseTitle}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-stone-500 mt-0.5">
                                <span className="font-mono tabular-nums">
                                  {rec.completionDate || rec.startDate || 'No date'}
                                </span>
                                <span>·</span>
                                <span className="font-mono tabular-nums">{rec.durationHours} hrs</span>
                                <span>·</span>
                                <span>{rec.deliveryMode || 'In-Person Workshop'}</span>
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
                              <span className="text-xs font-semibold text-[#0d281e]">View</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Export Confirmation Feedback Notification */}
      {exportNotice && (
        <div
          id="export-notification-toast"
          className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-xl border bg-[#0d281e] text-white border-[#c5a059]/40 flex items-center space-x-2.5 text-xs font-medium animate-in fade-in slide-in-from-bottom-5 duration-200"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{exportNotice}</span>
          <button
            onClick={() => setExportNotice(null)}
            className="text-stone-400 hover:text-white ml-2 p-0.5 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
