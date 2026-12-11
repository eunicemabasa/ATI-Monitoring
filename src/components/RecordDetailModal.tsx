import React, { useState } from 'react';
import { TrainingRecord } from '../types';
import { getTypeOfLd } from '../utils/analytics';
import {
  X,
  Award,
  Calendar,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Copy,
  Check,
  FileText,
  Tag,
} from 'lucide-react';

interface RecordDetailModalProps {
  record: TrainingRecord | null;
  isOpen?: boolean;
  isSuperAdmin?: boolean;
  onClose: () => void;
  onEdit: (record: TrainingRecord) => void;
  onDelete: (recordId: string) => void;
}

export const RecordDetailModal: React.FC<RecordDetailModalProps> = ({
  record,
  isOpen = true,
  isSuperAdmin = false,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [copiedCert, setCopiedCert] = useState(false);

  if (!isOpen || !record) return null;

  const handleCopyCert = () => {
    if (record.certificateId) {
      navigator.clipboard.writeText(record.certificateId);
      setCopiedCert(true);
      setTimeout(() => setCopiedCert(false), 2000);
    }
  };

  const getStatusBadge = () => {
    switch (record.status) {
      case 'Completed':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[#0d281e]/10 text-[#0d281e] border border-[#133a2b]/30">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-[#0d281e]" />
            Completed
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[#fdf9ee] text-[#916b0f] border border-[#c5a059]/40">
            <Clock className="w-3.5 h-3.5 mr-1 text-[#b8860b]" />
            In Progress
          </span>
        );
      case 'Scheduled':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[#f0f6f3] text-[#1b4332] border border-[#1b4332]/30">
            <Calendar className="w-3.5 h-3.5 mr-1 text-[#1b4332]" />
            Scheduled
          </span>
        );
      case 'Overdue':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />
            Overdue
          </span>
        );
    }
  };

  return (
    <div
      id="record-detail-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto"
    >
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden my-8 animate-in fade-in zoom-in-95">
        {/* Header in Luxury Ivory & Gold */}
        <div className="bg-gradient-to-r from-white via-[#faf7f0] to-[#f4ebe0] px-6 py-5 text-[#071710] flex items-start justify-between border-b border-[#c5a059]/30">
          <div>
            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
              <span className="text-xs font-mono text-[#8d6910] font-semibold">{record.id}</span>
              <span className="text-[10px] font-bold text-[#071710] bg-[#c5a059]/20 border border-[#c5a059]/40 px-2 py-0.5 rounded-full font-classic">
                {getTypeOfLd(record)}
              </span>
              {record.isMandatory && (
                <span className="text-[10px] font-bold text-[#8d6910] bg-[#fbf5e6] border border-[#c5a059]/40 px-2 py-0.5 rounded-full font-classic">
                  Mandatory Compliance
                </span>
              )}
            </div>
            <h2 className="font-bold text-base font-classic text-[#071710] mt-1 leading-snug tracking-wide">
              {record.courseTitle}
            </h2>
            <p className="text-xs text-[#8d6910] mt-0.5 font-medium">
              {record.category} • {record.provider}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-[#071710] p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 text-xs text-stone-700 max-h-[70vh] overflow-y-auto">
          {/* Status & Hours Highlight */}
          <div className="flex items-center justify-between p-3.5 bg-stone-50 border border-stone-200/80 rounded-xl">
            <div className="flex items-center space-x-2">
              <span className="text-stone-500 font-medium">Status:</span>
              {getStatusBadge()}
            </div>
            <div className="flex items-center space-x-1.5">
              <Clock className="w-4 h-4 text-[#0d281e]" />
              <span className="font-bold text-slate-900 text-sm font-classic">{record.durationHours} hrs</span>
              <span className="text-stone-400">({record.deliveryMode})</span>
            </div>
          </div>

          {/* Employee Info Block */}
          <div>
            <h3 className="font-bold text-[#0d281e] font-classic uppercase text-[11px] tracking-wider mb-2 flex items-center">
              <User className="w-3.5 h-3.5 mr-1.5 text-[#c5a059]" />
              Employee Information
            </h3>
            <div className="grid grid-cols-2 gap-3 p-3.5 bg-white border border-stone-200 rounded-xl">
              <div className="col-span-2">
                <span className="text-stone-400 text-[11px] block">Full Name</span>
                <span className="font-semibold text-slate-900 text-xs font-classic">{record.employeeName}</span>
              </div>
              <div>
                <span className="text-stone-400 text-[11px] block">Department</span>
                <span className="font-medium text-slate-800 text-xs">{record.department}</span>
              </div>
              <div>
                <span className="text-stone-400 text-[11px] block">Position / Designation</span>
                <span className="text-slate-800 text-xs">{record.jobTitle || 'Unassigned / Not Specified'}</span>
              </div>
              <div className="col-span-2">
                <span className="text-stone-400 text-[11px] block">Work Email</span>
                <span className="text-stone-700 text-xs font-mono">{record.employeeEmail}</span>
              </div>
            </div>
          </div>

          {/* Schedule & Timeline Block */}
          <div>
            <h3 className="font-bold text-[#0d281e] font-classic uppercase text-[11px] tracking-wider mb-2 flex items-center">
              <Calendar className="w-3.5 h-3.5 mr-1.5 text-[#c5a059]" />
              Timeline & Schedule
            </h3>
            <div className="grid grid-cols-2 gap-3 p-3.5 bg-white border border-stone-200 rounded-xl">
              <div>
                <span className="text-stone-400 text-[11px] block">Start Date</span>
                <span className="font-medium text-slate-800 text-xs font-mono">{record.startDate}</span>
              </div>
              <div>
                <span className="text-stone-400 text-[11px] block">Completion Date</span>
                <span className="font-medium text-slate-800 text-xs font-mono">
                  {record.completionDate || 'In Progress'}
                </span>
              </div>
              <div>
                <span className="text-stone-400 text-[11px] block">Duration Hours</span>
                <span className="font-bold text-slate-900 text-xs font-mono">
                  {record.durationHours} hrs
                </span>
              </div>
              <div>
                <span className="text-stone-400 text-[11px] block">Training Provider</span>
                <span className="text-slate-800 text-xs font-medium">{record.provider}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {record.notes && (
            <div>
              <h3 className="font-bold text-[#0d281e] font-classic uppercase text-[11px] tracking-wider mb-1 flex items-center">
                <FileText className="w-3.5 h-3.5 mr-1.5 text-[#c5a059]" />
                Instructor Notes & Audit Logs
              </h3>
              <p className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-600 leading-relaxed">
                {record.notes}
              </p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-stone-600 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
            <span className="font-medium">Official DA-ATI Learning & Development Record</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-stone-700 bg-white hover:bg-stone-100 border border-stone-300 rounded-xl transition-colors cursor-pointer shadow-2xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
