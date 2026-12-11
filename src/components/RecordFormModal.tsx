import React, { useState, useEffect, useMemo } from 'react';
import { TrainingRecord, TrainingStatus, DeliveryMode, TypeOfLd, Person, CategoryItem } from '../types';
import { DEPARTMENTS, CATEGORIES, DELIVERY_MODES } from '../data/mockRecords';
import { X, Check, BookOpen, User, Calendar, Award } from 'lucide-react';

interface RecordFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (record: TrainingRecord) => void;
  initialData?: TrainingRecord | null;
  initialRecord?: TrainingRecord | null;
  persons?: Person[];
  prefilledPerson?: Person | null;
  defaultTypeOfLd?: TypeOfLd;
  defaultCategory?: string;
  categories?: CategoryItem[];
}

export const RecordFormModal: React.FC<RecordFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  initialRecord,
  persons = [],
  prefilledPerson,
  defaultTypeOfLd = 'Technical',
  defaultCategory = 'Rice',
  categories = [],
}) => {
  const activeInitial = initialRecord || initialData;
  const isEditing = Boolean(activeInitial);

  // Available categories combining base categories and any dynamic custom categories
  const allAvailableCategories = useMemo(() => {
    const list = [...CATEGORIES];
    categories.forEach((cat) => {
      if (cat.name && !list.includes(cat.name as any)) {
        list.push(cat.name as any);
      }
    });
    return list;
  }, [categories]);

  const [formData, setFormData] = useState<Partial<TrainingRecord>>({
    employeeId: '',
    employeeName: '',
    employeeEmail: '',
    department: 'Information Services Division',
    jobTitle: '',
    courseTitle: '',
    category: defaultCategory || 'Rice',
    typeOfLd: defaultTypeOfLd || 'Technical',
    provider: 'Agricultural Training Institute',
    deliveryMode: 'In-Person Workshop',
    durationHours: 8.0,
    startDate: new Date().toISOString().split('T')[0],
    completionDate: '',
    status: 'Completed',
    score: null,
    certificateId: '',
    isMandatory: false,
    notes: '',
  });

  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (activeInitial) {
      setFormData({
        ...activeInitial,
        typeOfLd: activeInitial.typeOfLd || 'Technical',
      });
    } else if (prefilledPerson) {
      setFormData({
        id: `TRN-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        employeeId: prefilledPerson.id,
        employeeName: prefilledPerson.name,
        employeeEmail: prefilledPerson.email,
        department: prefilledPerson.department,
        jobTitle: prefilledPerson.jobTitle,
        courseTitle: '',
        category: defaultCategory || 'Rice',
        typeOfLd: defaultTypeOfLd || 'Technical',
        provider: 'Agricultural Training Institute',
        deliveryMode: 'In-Person Workshop',
        durationHours: 8.0,
        startDate: new Date().toISOString().split('T')[0],
        completionDate: new Date().toISOString().split('T')[0],
        status: 'Completed',
        score: null,
        certificateId: '',
        isMandatory: false,
        notes: '',
      });
    } else {
      setFormData({
        id: `TRN-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        employeeId: 'EMP-' + Math.floor(2000 + Math.random() * 8000),
        employeeName: '',
        employeeEmail: '',
        department: 'Information Services Division',
        jobTitle: '',
        courseTitle: '',
        category: defaultCategory || 'Rice',
        typeOfLd: defaultTypeOfLd || 'Technical',
        provider: 'Agricultural Training Institute',
        deliveryMode: 'In-Person Workshop',
        durationHours: 8.0,
        startDate: new Date().toISOString().split('T')[0],
        completionDate: new Date().toISOString().split('T')[0],
        status: 'Completed',
        score: null,
        certificateId: '',
        isMandatory: false,
        notes: '',
      });
    }
    setValidationError('');
  }, [activeInitial, prefilledPerson, isOpen, defaultTypeOfLd, defaultCategory]);

  if (!isOpen) return null;

  const handleSelectExistingPerson = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    if (!selectedId) return;
    const found = persons.find((p) => p.id === selectedId || p.name === selectedId);
    if (found) {
      setFormData((prev) => ({
        ...prev,
        employeeId: found.id,
        employeeName: found.name,
        employeeEmail: found.email,
        department: found.department,
        jobTitle: found.jobTitle,
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.employeeName?.trim()) {
      setValidationError('Employee Name is required.');
      return;
    }
    if (!formData.courseTitle?.trim()) {
      setValidationError('Course Title is required.');
      return;
    }
    if (!formData.durationHours || formData.durationHours <= 0) {
      setValidationError('Duration hours must be greater than 0.');
      return;
    }

    const email =
      formData.employeeEmail?.trim() ||
      `${formData.employeeName.toLowerCase().replace(/\s+/g, '.')}@ati.da.gov.ph`;

    const finalRecord: TrainingRecord = {
      id: formData.id || `TRN-2026-${Date.now().toString().slice(-4)}`,
      employeeId: formData.employeeId?.trim() || 'EMP-9999',
      employeeName: formData.employeeName.trim(),
      employeeEmail: email,
      department: formData.department || 'Information Services Division',
      jobTitle: formData.jobTitle?.trim() || '',
      courseTitle: formData.courseTitle.trim(),
      category: formData.category || 'Rice',
      typeOfLd: (formData.typeOfLd as TypeOfLd) || 'Technical',
      provider: formData.provider?.trim() || 'Agricultural Training Institute',
      deliveryMode: formData.deliveryMode || 'In-Person Workshop',
      durationHours: Number(formData.durationHours),
      startDate: formData.startDate || new Date().toISOString().split('T')[0],
      completionDate: formData.status === 'Completed' ? (formData.completionDate || formData.startDate) : formData.completionDate,
      status: (formData.status as TrainingStatus) || 'Completed',
      score: formData.score !== null && formData.score !== undefined ? Number(formData.score) : undefined,
      certificateId: formData.certificateId?.trim() || undefined,
      isMandatory: Boolean(formData.isMandatory),
      notes: formData.notes?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    onSave(finalRecord);
    onClose();
  };

  return (
    <div
      id="record-form-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto"
    >
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden my-8 animate-in fade-in zoom-in-95">
        {/* Header in Luxury Ivory & Gold */}
        <div className="bg-gradient-to-r from-white via-[#faf7f0] to-[#f4ebe0] px-6 py-4 text-[#071710] flex items-center justify-between border-b border-[#c5a059]/30">
          <div>
            <h2 className="font-bold text-base font-classic text-[#071710] tracking-wide">
              {isEditing ? 'Edit Training Record' : 'Create New Training Record'}
            </h2>
            <p className="text-xs text-[#8d6910]">
              {isEditing ? `Updating record ID ${formData.id}` : 'Enroll employee in new curriculum record'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-[#071710] p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            {validationError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg font-medium">
                {validationError}
              </div>
            )}

            {/* Quick Person Picker */}
            {!isEditing && persons.length > 0 && (
              <div className="p-3 bg-[#faf7ed] border border-[#c5a059]/40 rounded-xl">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5a4310] mb-1 font-classic">
                  Select Existing Person / Employee
                </label>
                <select
                  onChange={handleSelectExistingPerson}
                  defaultValue=""
                  className="w-full px-3 py-1.5 text-xs border border-[#c5a059]/50 rounded-lg focus:outline-hidden focus:border-[#c5a059] bg-white font-medium text-[#0d281e]"
                >
                  <option value="">-- Choose person from directory (or fill fields below) --</option>
                  {persons.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.jobTitle ? `(${p.jobTitle})` : ''} - {p.department}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Section 1: Employee Details */}
            <div>
              <h3 className="text-xs font-bold text-[#0d281e] font-classic uppercase tracking-wider flex items-center mb-3">
                <User className="w-4 h-4 mr-1.5 text-[#c5a059]" />
                Employee Profile
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Employee Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Elena Santos"
                    value={formData.employeeName}
                    onChange={(e) => setFormData({ ...formData, employeeName: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 font-classic font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Department *
                  </label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 bg-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Position / Designation
                  </label>
                  <input
                    type="text"
                    placeholder="Enter position / designation (or leave empty)"
                    value={formData.jobTitle || ''}
                    onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Work Email
                  </label>
                  <input
                    type="email"
                    placeholder="name@ati.da.gov.ph"
                    value={formData.employeeEmail}
                    onChange={(e) => setFormData({ ...formData, employeeEmail: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Course & Curriculum */}
            <div className="pt-3 border-t border-stone-100">
              <h3 className="text-xs font-bold text-[#0d281e] font-classic uppercase tracking-wider flex items-center mb-3">
                <BookOpen className="w-4 h-4 mr-1.5 text-[#c5a059]" />
                Course & Curriculum Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Course Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. In-Depth Training on Climate-Smart Agriculture"
                    value={formData.courseTitle}
                    onChange={(e) => setFormData({ ...formData, courseTitle: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 font-classic font-semibold"
                  />
                </div>

                {/* Type of L&D */}
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-[#c5a059]" />
                      Type of L&D *
                    </span>
                    <span className="text-[10px] text-stone-400">3 official types</span>
                  </label>
                  <select
                    value={formData.typeOfLd || 'Technical'}
                    onChange={(e) => setFormData({ ...formData, typeOfLd: e.target.value as TypeOfLd })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 bg-white font-semibold text-[#0d281e]"
                  >
                    <option value="Foundational">Foundational</option>
                    <option value="Technical">Technical</option>
                    <option value="Leadership">Leadership</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Curriculum Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 bg-white"
                  >
                    {allAvailableCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Training Provider / Platform
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Agricultural Training Institute, IRRI, PhilRice"
                    value={formData.provider}
                    onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Delivery Mode
                  </label>
                  <select
                    value={formData.deliveryMode}
                    onChange={(e) => setFormData({ ...formData, deliveryMode: e.target.value as DeliveryMode })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 bg-white"
                  >
                    {DELIVERY_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Training Duration (Hours) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="200"
                    required
                    value={formData.durationHours}
                    onChange={(e) => setFormData({ ...formData, durationHours: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 font-classic font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Schedule, Status & Certification */}
            <div className="pt-3 border-t border-stone-100">
              <h3 className="text-xs font-bold text-[#0d281e] font-classic uppercase tracking-wider flex items-center mb-3">
                <Calendar className="w-4 h-4 mr-1.5 text-[#c5a059]" />
                Schedule, Status & Certification
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Status *
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as TrainingStatus })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 bg-white font-medium"
                  >
                    <option value="Completed">Completed</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Completion Date
                  </label>
                  <input
                    type="date"
                    value={formData.completionDate || ''}
                    onChange={(e) => setFormData({ ...formData, completionDate: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20"
                  />
                </div>
              </div>

              {/* Mandatory flag */}
              <div className="mt-3 p-3 bg-[#fbf7ed] border border-[#c5a059]/40 rounded-xl">
                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isMandatory}
                    onChange={(e) => setFormData({ ...formData, isMandatory: e.target.checked })}
                    className="rounded text-[#0d281e] focus:ring-[#c5a059] w-4 h-4"
                  />
                  <div>
                    <span className="text-xs font-semibold text-[#0d281e] font-classic">
                      Mandatory Corporate Compliance Training
                    </span>
                    <p className="text-[11px] text-stone-500">
                      Check if this training is required for regulatory, safety, or company policy compliance.
                    </p>
                  </div>
                </label>
              </div>

              {/* Notes */}
              <div className="mt-3">
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  L&D Notes & Instructor Comments
                </label>
                <textarea
                  rows={2}
                  placeholder="Additional context, project defense date, capstone completion..."
                  value={formData.notes || ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20"
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="save-training-record-btn"
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-[#dfb76c] bg-[#0d281e] hover:bg-[#153e2e] border border-[#c5a059]/50 rounded-lg shadow-2xs transition-colors flex items-center space-x-1.5 cursor-pointer font-classic"
            >
              <Check className="w-4 h-4 text-[#c5a059]" />
              <span>{isEditing ? 'Save Changes' : 'Create Record'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
