import React, { useState, useEffect } from 'react';
import { CategoryItem, TypeOfLd } from '../types';
import { X, Sprout, Tag, FileText, Check, AlertCircle } from 'lucide-react';

interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveCategory: (category: CategoryItem) => void;
  initialCategory?: CategoryItem | null;
  defaultTypeOfLd?: TypeOfLd;
}

export const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
  isOpen,
  onClose,
  onSaveCategory,
  initialCategory,
  defaultTypeOfLd = 'Technical',
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [typeOfLd, setTypeOfLd] = useState<TypeOfLd>(defaultTypeOfLd);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialCategory) {
      setName(initialCategory.name);
      setCode(initialCategory.code || '');
      setDescription(initialCategory.description || '');
      setTypeOfLd(initialCategory.typeOfLd || 'Technical');
    } else {
      setName('');
      setCode('');
      setDescription('');
      setTypeOfLd(defaultTypeOfLd || 'Technical');
    }
    setError('');
  }, [initialCategory, defaultTypeOfLd, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please provide a category name.');
      return;
    }

    const categoryItem: CategoryItem = {
      id: initialCategory ? initialCategory.id : trimmedName,
      name: trimmedName,
      code: code.trim().toUpperCase() || trimmedName.slice(0, 4).toUpperCase(),
      description: description.trim() || undefined,
      typeOfLd: typeOfLd,
      isCustom: true,
      createdAt: initialCategory?.createdAt || new Date().toISOString(),
    };

    onSaveCategory(categoryItem);
    onClose();
  };

  return (
    <div
      id="category-form-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white max-w-md w-full rounded-2xl shadow-2xl border border-stone-200 overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="bg-gradient-to-r from-white via-[#faf7f0] to-[#f4ebe0] px-6 py-4 text-[#071710] flex items-center justify-between border-b border-[#c5a059]/30">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#c5a059]/20 border border-[#c5a059]/40 flex items-center justify-center text-[#8d6910]">
              <Sprout className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-base font-classic text-[#071710] tracking-wide">
                {initialCategory ? 'Edit Category' : 'Add New Category'}
              </h2>
              <p className="text-xs text-[#8d6910]">
                {initialCategory ? `Update ${initialCategory.name}` : 'Register a new curriculum or commodity program'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-[#071710] p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Category / Program Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Fisheries & Coastal Resources, Coffee Production..."
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!code && e.target.value) {
                  setCode(e.target.value.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase());
                }
              }}
              className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 font-semibold text-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Short Code / Acronym
              </label>
              <div className="relative">
                <Tag className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="e.g. FISH"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="w-full pl-8 pr-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Type of L&D Domain
              </label>
              <select
                value={typeOfLd}
                onChange={(e) => setTypeOfLd(e.target.value as TypeOfLd)}
                className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] bg-white font-semibold text-[#0d281e]"
              >
                <option value="Technical">Technical</option>
                <option value="Foundational">Foundational</option>
                <option value="Leadership">Leadership</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Description & Specializations
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Marine and freshwater aquaculture, post-harvest fish processing, coastal community extension..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20"
            />
          </div>

          <div className="flex items-center justify-end space-x-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0d281e] hover:bg-[#143a2c] text-white text-xs font-semibold rounded-xl transition-colors flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-[#dfb76c]" />
              <span>{initialCategory ? 'Update Category' : 'Save Category'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
