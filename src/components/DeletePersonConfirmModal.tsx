import React from 'react';
import { Person, TrainingRecord } from '../types';
import { AlertTriangle, Trash2, X, User, BookOpen } from 'lucide-react';

interface DeletePersonConfirmModalProps {
  person: Person | null;
  recordsCount: number;
  totalHours: number;
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: (personId: string, personName: string) => void;
}

export const DeletePersonConfirmModal: React.FC<DeletePersonConfirmModalProps> = ({
  person,
  recordsCount,
  totalHours,
  isOpen,
  onClose,
  onConfirmDelete,
}) => {
  if (!isOpen || !person) return null;

  return (
    <div
      id="delete-person-confirm-modal"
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
                Delete Personnel Confirmation
              </h2>
              <p className="text-[11px] text-rose-200/90">
                Irreversible removal of employee and training logs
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
            Are you sure you want to permanently delete{' '}
            <strong className="text-slate-900 font-semibold underline decoration-rose-300">
              {person.name}
            </strong>{' '}
            from the agency personnel directory?
          </p>

          {/* Person summary box */}
          <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-full bg-[#0d281e] text-[#dfb76c] font-bold text-xs flex items-center justify-center">
                  {person.name.charAt(0)}
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">{person.name}</h4>
                  <p className="text-[11px] text-stone-500">{person.jobTitle || 'No position designated'}</p>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-stone-200/60 flex items-center justify-between text-[11px] text-stone-600">
              <span>{person.department}</span>
              <span className="font-semibold text-[#0d281e]">
                {recordsCount} training {recordsCount === 1 ? 'record' : 'records'} ({totalHours} hrs)
              </span>
            </div>
          </div>

          {recordsCount > 0 ? (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-900 flex items-start space-x-2">
              <BookOpen className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>
                <strong>Warning:</strong> Deleting this person will also delete all{' '}
                <strong>{recordsCount} associated training history records</strong> totaling{' '}
                <strong>{totalHours} hours</strong> from both local storage and cloud database.
              </span>
            </div>
          ) : (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900">
              This person has no associated training records. Only their directory entry will be removed.
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            id="confirm-delete-person-btn"
            type="button"
            onClick={() => {
              onConfirmDelete(person.id, person.name);
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 border border-rose-800 rounded-lg shadow-2xs transition-colors flex items-center space-x-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Person & Records</span>
          </button>
        </div>
      </div>
    </div>
  );
};
