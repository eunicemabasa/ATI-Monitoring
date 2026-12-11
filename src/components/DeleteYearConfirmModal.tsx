import React from 'react';
import { AlertTriangle, Trash2, X, Calendar } from 'lucide-react';

interface DeleteYearConfirmModalProps {
  year: string | null;
  recordsCount: number;
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: (year: string) => void;
}

export const DeleteYearConfirmModal: React.FC<DeleteYearConfirmModalProps> = ({
  year,
  recordsCount,
  isOpen,
  onClose,
  onConfirmDelete,
}) => {
  if (!isOpen || !year) return null;

  return (
    <div
      id="delete-year-confirm-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/65 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95">
        {/* Danger Header */}
        <div className="bg-rose-900 px-6 py-4 text-white flex items-center justify-between border-b border-rose-800">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-800/80 border border-rose-600 flex items-center justify-center text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-300" />
            </div>
            <div>
              <h2 className="font-bold text-sm font-classic text-rose-50 tracking-wide">
                Remove Calendar Year {year}
              </h2>
              <p className="text-[11px] text-rose-200/90">
                Remove monitoring year from Date of Training
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-rose-300 hover:text-white p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-xs text-stone-700 leading-relaxed">
            Are you sure you want to remove{' '}
            <strong className="text-slate-900 font-semibold underline decoration-rose-300">
              Calendar Year {year}
            </strong>{' '}
            from the active monitoring list?
          </p>

          {recordsCount > 0 ? (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-1.5 text-xs text-amber-900">
              <div className="flex items-center space-x-2 font-bold text-amber-950">
                <Calendar className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Notice: Contains {recordsCount} Training {recordsCount === 1 ? 'Record' : 'Records'}</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-normal">
                Removing this year will delete its {recordsCount} associated training {recordsCount === 1 ? 'record' : 'records'} and unlist Calendar Year {year}. You can re-include or re-add Calendar Year {year} at any time.
              </p>
            </div>
          ) : (
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-600">
              There are currently <strong>0 training records</strong> logged in Year {year}. You can re-include or re-add Year {year} at any time using the &quot;Add Year&quot; or &quot;Include Year&quot; button.
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-2.5 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-slate-900 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              id="confirm-remove-year-btn"
              onClick={() => {
                onConfirmDelete(year);
                onClose();
              }}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Confirm & Remove Year</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
