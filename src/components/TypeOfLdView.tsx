import React, { useState, useMemo, useEffect } from 'react';
import { TrainingRecord, TypeOfLd, CategoryItem } from '../types';
import { getTypeOfLd } from '../utils/analytics';
import { DEFAULT_COMMODITY_CATEGORIES } from '../utils/storage';
import { CategoryFormModal } from './CategoryFormModal';
import {
  Search,
  Users,
  Compass,
  Sprout,
  ShieldCheck,
  BookOpen,
  Filter,
  X,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Tag,
  AlertTriangle,
  Clock,
  CheckCircle2,
  FolderPlus,
  Sparkles,
} from 'lucide-react';

interface TypeOfLdViewProps {
  records: TrainingRecord[];
  categories: CategoryItem[];
  isSuperAdmin?: boolean;
  selectedType?: TypeOfLd;
  selectedCategory?: string;
  onViewRecord: (record: TrainingRecord) => void;
  onOpenAddRecord?: (defaultType?: TypeOfLd, defaultCategory?: string) => void;
  onEditRecord?: (record: TrainingRecord) => void;
  onDeleteRecord?: (recordId: string, courseTitle: string) => void;
  onSaveCategory: (category: CategoryItem) => void;
  onDeleteCategory: (categoryId: string) => void;
}

const OFFICIAL_TYPES: TypeOfLd[] = ['Foundational', 'Technical', 'Leadership'];

export const TypeOfLdView: React.FC<TypeOfLdViewProps> = ({
  records,
  categories,
  isSuperAdmin = false,
  selectedType: initialSelectedType = 'Technical',
  selectedCategory: initialSelectedCategory = 'all',
  onViewRecord,
  onOpenAddRecord,
  onEditRecord,
  onDeleteRecord,
  onSaveCategory,
  onDeleteCategory,
}) => {
  const [activeType, setActiveType] = useState<TypeOfLd>(initialSelectedType);
  const [activeCategory, setActiveCategory] = useState<string>(initialSelectedCategory);
  const [search, setSearch] = useState('');

  // Sync internal state with external navigation props
  useEffect(() => {
    if (initialSelectedType) {
      setActiveType(initialSelectedType);
    }
  }, [initialSelectedType]);

  useEffect(() => {
    if (initialSelectedCategory !== undefined) {
      setActiveCategory(initialSelectedCategory);
    }
  }, [initialSelectedCategory]);

  // Fallback to official baseline commodity categories if categories prop is empty
  const effectiveCategories = useMemo(() => {
    return categories && categories.length > 0 ? categories : DEFAULT_COMMODITY_CATEGORIES;
  }, [categories]);

  // Category Add/Edit Modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);

  // Delete Category Confirmation Modal
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryItem | null>(null);

  // Delete Record Confirmation Modal
  const [recordToDelete, setRecordToDelete] = useState<TrainingRecord | null>(null);

  // Group metrics by the 3 official Types of L&D
  const typeMetrics = useMemo(() => {
    const map = new Map<
      TypeOfLd,
      {
        count: number;
        totalHours: number;
        uniquePersonnel: Set<string>;
        uniqueCourses: Set<string>;
      }
    >();

    OFFICIAL_TYPES.forEach((t) => {
      map.set(t, {
        count: 0,
        totalHours: 0,
        uniquePersonnel: new Set(),
        uniqueCourses: new Set(),
      });
    });

    records.forEach((r) => {
      const t = getTypeOfLd(r);
      const m = map.get(t);
      if (m) {
        m.count += 1;
        m.totalHours += r.durationHours || 0;
        m.uniquePersonnel.add(r.employeeName);
        m.uniqueCourses.add(r.courseTitle);
      }
    });

    return map;
  }, [records]);

  // Categories belonging to the active Type of L&D
  const currentCategories = useMemo(() => {
    return effectiveCategories.filter((c) => (c.typeOfLd || 'Technical') === activeType);
  }, [effectiveCategories, activeType]);

  // User-added categories that show on the 1st Bar
  const userAddedCategories = useMemo(() => {
    return effectiveCategories.filter((c) => {
      if (c.isCustom) return true;
      const isDefault = DEFAULT_COMMODITY_CATEGORIES.some(
        (d) =>
          d.name.toLowerCase() === c.name.toLowerCase() ||
          d.id.toLowerCase() === c.id.toLowerCase()
      );
      return !isDefault;
    });
  }, [effectiveCategories]);

  // Filter records based on selected Type, Category, and search query
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      // If a specific category filter is active (from 1st Bar or 2nd Bar)
      if (activeCategory !== 'all') {
        const rCat = (r.category || '').toLowerCase();
        const target = activeCategory.toLowerCase();
        if (rCat !== target && !rCat.includes(target) && !target.includes(rCat)) {
          return false;
        }
      } else {
        const rType = getTypeOfLd(r);
        if (rType !== activeType) return false;
      }

      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.employeeName.toLowerCase().includes(q) ||
          r.courseTitle.toLowerCase().includes(q) ||
          (r.department && r.department.toLowerCase().includes(q)) ||
          (r.jobTitle && r.jobTitle.toLowerCase().includes(q)) ||
          (r.category && r.category.toLowerCase().includes(q)) ||
          (r.provider && r.provider.toLowerCase().includes(q)) ||
          (r.status && r.status.toLowerCase().includes(q))
        );
      }

      return true;
    });
  }, [records, activeType, activeCategory, search]);

  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat: CategoryItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingCategory(cat);
    setIsCategoryModalOpen(true);
  };

  const handleConfirmDeleteCategory = () => {
    if (!categoryToDelete) return;
    onDeleteCategory(categoryToDelete.id);
    if (activeCategory === categoryToDelete.name || activeCategory === categoryToDelete.id) {
      setActiveCategory('all');
    }
    setCategoryToDelete(null);
  };

  const handleConfirmDeleteRecord = () => {
    if (!recordToDelete) return;
    if (onDeleteRecord) {
      onDeleteRecord(recordToDelete.id, recordToDelete.courseTitle);
    }
    setRecordToDelete(null);
  };

  const activeCategoryMeta = useMemo(() => {
    if (activeCategory === 'all') return null;
    return categories.find((c) => c.name === activeCategory || c.id === activeCategory);
  }, [categories, activeCategory]);

  return (
    <div id="type-of-ld-view" className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#071710] font-classic tracking-tight">
            Type of L&amp;D
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Browse training records by Foundational, Technical, and Leadership domains.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          {isSuperAdmin && (
            <button
              onClick={handleOpenAddCategory}
              className="px-3 py-2 bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1.5 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5 text-stone-600" />
              <span>Add Category</span>
            </button>
          )}

          {isSuperAdmin && onOpenAddRecord && (
            <button
              onClick={() => onOpenAddRecord(activeType, activeCategory !== 'all' ? activeCategory : undefined)}
              className="px-3.5 py-2 bg-[#0d281e] hover:bg-[#143a2c] text-white rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#dfb76c]" />
              <span>Add Record</span>
            </button>
          )}
        </div>
      </div>

      {/* Domain Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {OFFICIAL_TYPES.map((type) => {
          const isSelected = activeType === type && activeCategory === 'all';
          const metrics = typeMetrics.get(type) || { count: 0, totalHours: 0 };
          const iconTint =
            type === 'Foundational'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
              : type === 'Technical'
              ? 'bg-teal-50 text-teal-800 border border-teal-200/80'
              : 'bg-amber-50 text-amber-800 border border-amber-200/80';

          return (
            <button
              key={type}
              id={`type-bar-btn-${type.toLowerCase()}`}
              onClick={() => {
                setActiveType(type);
                setActiveCategory('all');
              }}
              className={`px-4 py-4 rounded-xl transition-all flex items-center justify-between text-left cursor-pointer border ${
                isSelected
                  ? 'bg-gradient-to-br from-[#0b261b] to-[#153e2e] text-white border-[#c5a059]/60 shadow-md -translate-y-0.5'
                  : 'agri-card text-stone-800 hover:-translate-y-0.5'
              }`}
            >
              <div className="flex items-center space-x-3.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-[#dfb76c]/20 text-[#dfb76c] border border-[#dfb76c]/30'
                      : iconTint
                  }`}
                >
                  {type === 'Foundational' && <ShieldCheck className="w-4.5 h-4.5" />}
                  {type === 'Technical' && <Sprout className="w-4.5 h-4.5" />}
                  {type === 'Leadership' && <Compass className="w-4.5 h-4.5" />}
                </div>
                <div>
                  <span className="font-bold text-sm block">{type}</span>
                  <span className={`text-xs font-mono tabular-nums ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                    {metrics.count} records · <strong className={isSelected ? 'text-[#dfb76c]' : 'text-[#0d281e]'}>{metrics.totalHours} hrs</strong>
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Custom Categories Row (if any) */}
      {userAddedCategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {userAddedCategories.map((cat) => {
            const isSelected = activeCategory === cat.name || activeCategory === cat.id;
            return (
              <div
                key={cat.id}
                onClick={() => {
                  setActiveType(cat.typeOfLd || 'Technical');
                  setActiveCategory(cat.name);
                }}
                className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-[#0d281e] text-white border-[#0d281e]'
                    : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                }`}
              >
                <span>{cat.name}</span>
                {isSuperAdmin && (
                  <div className="flex items-center space-x-1 ml-1">
                    <button
                      onClick={(e) => handleOpenEditCategory(cat, e)}
                      className="p-0.5 hover:text-[#dfb76c] cursor-pointer"
                      title={`Edit ${cat.name}`}
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setCategoryToDelete(cat);
                      }}
                      className="p-0.5 hover:text-rose-400 cursor-pointer"
                      title={`Delete ${cat.name}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Category Filter Strip */}
      <div className="agri-card rounded-xl p-3.5 space-y-3">
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-0.5">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
              activeCategory === 'all'
                ? 'bg-[#0d281e] text-white font-semibold'
                : 'bg-[#f4f7f4] hover:bg-[#e8efe8] text-stone-700'
            }`}
          >
            All {activeType} ({typeMetrics.get(activeType)?.count || 0})
          </button>

          {currentCategories.map((cat) => {
            const isCatActive = activeCategory === cat.name || activeCategory === cat.id;
            const catRecordsCount = records.filter(
              (r) =>
                getTypeOfLd(r) === activeType &&
                ((r.category || '').toLowerCase() === cat.name.toLowerCase() ||
                  (r.category || '').toLowerCase() === (cat.id || '').toLowerCase())
            ).length;

            return (
              <div
                key={cat.id}
                className={`group inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors border shrink-0 ${
                  isCatActive
                    ? 'bg-[#0d281e] text-white border-[#0d281e] font-semibold'
                    : 'bg-white hover:bg-stone-50 text-stone-700 border-stone-200'
                }`}
              >
                <button
                  onClick={() => setActiveCategory(cat.name)}
                  className="cursor-pointer flex items-center space-x-1.5"
                >
                  <span>{cat.name}</span>
                  <span className={`text-[11px] font-mono tabular-nums ${isCatActive ? 'text-[#dfb76c]' : 'text-stone-400'}`}>
                    ({catRecordsCount})
                  </span>
                </button>

                {isSuperAdmin && (
                  <div className="flex items-center space-x-0.5 ml-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => handleOpenEditCategory(cat, e)}
                      className="p-0.5 rounded hover:text-[#dfb76c] cursor-pointer"
                      title={`Edit ${cat.name}`}
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setCategoryToDelete(cat);
                      }}
                      className="p-0.5 rounded hover:text-rose-400 cursor-pointer"
                      title={`Delete ${cat.name}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {activeCategoryMeta && (
          <div className="pt-2.5 border-t border-stone-100 text-xs text-stone-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-slate-900">{activeCategoryMeta.name}</span>
              <span className="text-stone-300 mx-1.5">·</span>
              <span>{activeCategoryMeta.description || 'Specialized training category.'}</span>
            </div>

            {isSuperAdmin && (
              <div className="flex items-center space-x-3 shrink-0">
                <button
                  onClick={() => handleOpenEditCategory(activeCategoryMeta)}
                  className="text-xs font-medium text-[#0d281e] hover:underline cursor-pointer"
                >
                  Edit Category
                </button>
                <button
                  onClick={() => setCategoryToDelete(activeCategoryMeta)}
                  className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Search & Records Table */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder={`Search within ${activeType}${activeCategory !== 'all' ? ` (${activeCategory})` : ''}...`}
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

          <span className="text-xs text-stone-500 font-mono tabular-nums">
            Showing {filteredRecords.length} records
          </span>
        </div>

        <div className="agri-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#f4f7f4] border-b border-stone-200 text-[#071710] font-semibold">
                <tr>
                  <th className="py-3 px-4 w-12">No.</th>
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Office</th>
                  <th className="py-3 px-4">Training Course</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Hours</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-stone-500">
                      <div className="max-w-xs mx-auto space-y-2">
                        <BookOpen className="w-7 h-7 text-stone-300 mx-auto" />
                        <p className="font-semibold text-slate-800">No training records found</p>
                        {isSuperAdmin && onOpenAddRecord && (
                          <button
                            onClick={() => onOpenAddRecord(activeType, activeCategory !== 'all' ? activeCategory : undefined)}
                            className="mt-2 px-3 py-1.5 bg-[#0d281e] text-white rounded-lg text-xs font-medium inline-flex items-center space-x-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Record</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((r, idx) => (
                    <tr key={r.id || idx} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-2.5 px-4 text-stone-400 font-mono tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {r.employeeName}
                      </td>
                      <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">
                        {r.department}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-800 max-w-md">
                        {r.courseTitle}
                      </td>
                      <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">
                        {r.category}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-stone-800 whitespace-nowrap">
                        {r.durationHours} hrs
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            r.status === 'Completed'
                              ? 'text-emerald-700'
                              : r.status === 'Overdue'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-stone-500 font-mono tabular-nums whitespace-nowrap">
                        {r.completionDate || r.startDate}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-1">
                          <button
                            onClick={() => onViewRecord(r)}
                            className="p-1 rounded text-stone-400 hover:text-[#0d281e] hover:bg-stone-100 cursor-pointer"
                            title="View details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {isSuperAdmin && onEditRecord && (
                            <button
                              onClick={() => onEditRecord(r)}
                              className="p-1 rounded text-stone-400 hover:text-[#0d281e] hover:bg-stone-100 cursor-pointer"
                              title="Edit record"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {isSuperAdmin && onDeleteRecord && (
                            <button
                              onClick={() => setRecordToDelete(r)}
                              className="p-1 rounded text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Delete record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Category Form Modal (Add / Edit) */}
      <CategoryFormModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        onSaveCategory={onSaveCategory}
        initialCategory={editingCategory}
        defaultTypeOfLd={activeType}
      />

      {/* Delete Category Confirmation Dialog */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 shadow-2xl border border-stone-200 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="font-bold text-base text-slate-900 font-classic">
                Delete Category: {categoryToDelete.name}?
              </h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Are you sure you want to remove <strong>{categoryToDelete.name}</strong> from the categories list? Existing training records associated with this category will remain in the database.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-stone-100">
              <button
                onClick={() => setCategoryToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteCategory}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs"
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Record Confirmation Dialog */}
      {recordToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 shadow-2xl border border-stone-200 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="font-bold text-base text-slate-900 font-classic">
                Delete Training Record?
              </h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Are you sure you want to delete the record for <strong>{recordToDelete.employeeName}</strong> taking <em>&quot;{recordToDelete.courseTitle}&quot;</em> ({recordToDelete.durationHours} hrs)? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-stone-100">
              <button
                onClick={() => setRecordToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteRecord}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs"
              >
                Yes, Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
