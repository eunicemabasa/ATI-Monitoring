import React, { useState } from 'react';
import { Calendar, Plus, X, AlertCircle } from 'lucide-react';

interface AddYearModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingYears: string[];
  onAddYear: (year: string) => void;
}

export const AddYearModal: React.FC<AddYearModalProps> = ({
  isOpen,
  onClose,
  existingYears,
  onAddYear,
}) => {
  const [yearInput, setYearInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanYear = yearInput.trim();

    if (!cleanYear) {
      setError('Please enter a valid year.');
      return;
    }

    const yearNum = parseInt(cleanYear, 10);
    if (isNaN(yearNum) || cleanYear.length !== 4) {
      setError('Please enter a valid 4-digit calendar year (e.g., 2026).');
      return;
    }

    if (yearNum < 2024) {
      setError('Monitoring records start strictly from Year 2024 onwards.');
      return;
    }

    if (yearNum > 2099) {
      setError('Please enter a reasonable monitoring year.');
      return;
    }

    if (existingYears.includes(cleanYear)) {
      setError(`Calendar Year ${cleanYear} is already in the monitoring list.`);
      return;
    }

    onAddYear(cleanYear);
    setYearInput('');
    setError(null);
    onClose();
  };

  const handleQuickPick = (yr: string) => {
    setYearInput(yr);
    setError(null);
  };

  const suggestions = ['2027', '2028', '2029'].filter((y) => !existingYears.includes(y));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-md w-full border border-[#c5a059]/40 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-white via-[#faf7f0] to-[#f4ebe0] p-5 text-[#071710] flex items-center justify-between border-b border-[#c5a059]/30">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#c5a059] to-[#dfb76c] text-[#071710] flex items-center justify-center font-bold shadow-xs">
              <Calendar className="w-5 h-5 text-[#071710]" />
            </div>
            <div>
              <h2 className="text-base font-bold font-classic tracking-tight text-[#071710]">
                Add Monitoring Year
              </h2>
              <p className="text-xs text-[#8d6910]">
                Expand tracking to a new calendar cycle
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-[#071710] hover:bg-[#071710]/5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 font-classic mb-1.5">
              Calendar Year (4 Digits)
            </label>
            <div className="relative">
              <input
                type="number"
                min="2024"
                max="2099"
                step="1"
                placeholder="e.g. 2026"
                autoFocus
                value={yearInput}
                onChange={(e) => {
                  setYearInput(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-hidden focus:bg-white focus:border-[#0d281e] focus:ring-2 focus:ring-[#0d281e]/15 font-mono font-bold text-slate-900 transition-all placeholder:font-normal placeholder:text-stone-400"
              />
            </div>

            {error && (
              <div className="flex items-center space-x-1.5 text-xs text-rose-600 mt-2 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Quick Suggestions */}
          {suggestions.length > 0 && (
            <div>
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block mb-1.5">
                Quick Suggestions:
              </span>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => handleQuickPick(yr)}
                    className="px-3 py-1 rounded-lg text-xs font-mono font-bold bg-stone-100 hover:bg-[#faf7ee] text-slate-700 hover:text-[#0d281e] border border-stone-200 hover:border-[#c5a059] transition-all cursor-pointer flex items-center space-x-1"
                  >
                    <Plus className="w-3 h-3 text-[#c5a059]" />
                    <span>{yr}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="p-3 bg-[#fcfbf7] border border-[#c5a059]/30 rounded-xl text-xs text-stone-600 space-y-1">
            <p className="font-semibold text-[#0d281e]">Active Monitoring Years:</p>
            <p className="font-mono text-[11px] text-stone-500">
              {existingYears.sort().join(', ')}
            </p>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end space-x-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-slate-900 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-[#0d281e] hover:bg-[#153e2e] text-[#fcf9ee] border border-[#c5a059]/60 text-xs font-semibold rounded-lg shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#dfb76c]" />
              <span>Add Year</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
