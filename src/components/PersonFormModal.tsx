import React, { useState, useEffect } from 'react';
import { Person, TrainingRecord, TypeOfLd, TrainingStatus, DeliveryMode } from '../types';
import { DEPARTMENTS, CATEGORIES, DELIVERY_MODES } from '../data/mockRecords';
import { X, Check, User, Building2, Briefcase, Mail, Phone, BookOpen, Plus } from 'lucide-react';

interface PersonFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    person: Person,
    initialRecord?: TrainingRecord,
    originalPerson?: Person
  ) => void;
  initialPerson?: Person | null;
}

export const PersonFormModal: React.FC<PersonFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialPerson,
}) => {
  const isEditing = Boolean(initialPerson);

  const [personData, setPersonData] = useState<Person>({
    id: '',
    name: '',
    email: '',
    department: 'Information Services Division',
    jobTitle: '',
    phone: '',
  });

  // Optional initial training course when adding a new person
  const [includeTraining, setIncludeTraining] = useState(false);
  const [trainingData, setTrainingData] = useState<{
    courseTitle: string;
    typeOfLd: TypeOfLd;
    category: string;
    durationHours: number;
    deliveryMode: DeliveryMode;
    status: TrainingStatus;
  }>({
    courseTitle: '',
    typeOfLd: 'Technical',
    category: 'Rice',
    durationHours: 8.0,
    deliveryMode: 'In-Person Workshop',
    status: 'Completed',
  });

  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (initialPerson) {
      setPersonData({ ...initialPerson });
      setIncludeTraining(false);
    } else {
      const generatedId = `EMP-${Math.floor(2000 + Math.random() * 8000)}`;
      setPersonData({
        id: generatedId,
        name: '',
        email: '',
        department: 'Information Services Division',
        jobTitle: '',
        phone: '',
      });
      setIncludeTraining(false);
      setTrainingData({
        courseTitle: '',
        typeOfLd: 'Technical',
        category: 'Rice',
        durationHours: 8.0,
        deliveryMode: 'In-Person Workshop',
        status: 'Completed',
      });
    }
    setValidationError('');
  }, [initialPerson, isOpen]);

  if (!isOpen) return null;

  // Auto-fill email suggestion if adding and email hasn't been manually edited
  const handleNameChange = (name: string) => {
    setPersonData((prev) => {
      const autoEmail = !isEditing && (!prev.email || prev.email.includes('@ati.da.gov.ph'))
        ? `${name.trim().toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.')}@ati.da.gov.ph`
        : prev.email;
      return { ...prev, name, email: autoEmail };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!personData.name.trim()) {
      setValidationError('Full Name is required.');
      return;
    }
    if (!personData.id.trim()) {
      setValidationError('Employee ID is required.');
      return;
    }

    const email =
      personData.email.trim() ||
      `${personData.name.toLowerCase().replace(/\s+/g, '.')}@ati.da.gov.ph`;

    const finalPerson: Person = {
      ...personData,
      id: personData.id.trim(),
      name: personData.name.trim(),
      email,
      jobTitle: personData.jobTitle?.trim() || '',
      updatedAt: new Date().toISOString(),
      createdAt: personData.createdAt || new Date().toISOString(),
    };

    let initialRecord: TrainingRecord | undefined;
    if (!isEditing && includeTraining && trainingData.courseTitle.trim()) {
      initialRecord = {
        id: `TRN-2026-${Math.floor(100 + Math.random() * 900)}`,
        employeeId: finalPerson.id,
        employeeName: finalPerson.name,
        employeeEmail: finalPerson.email,
        department: finalPerson.department,
        jobTitle: finalPerson.jobTitle,
        courseTitle: trainingData.courseTitle.trim(),
        category: trainingData.category,
        typeOfLd: trainingData.typeOfLd,
        provider: 'Agricultural Training Institute',
        deliveryMode: trainingData.deliveryMode,
        durationHours: Number(trainingData.durationHours) || 8,
        startDate: new Date().toISOString().split('T')[0],
        completionDate: trainingData.status === 'Completed' ? new Date().toISOString().split('T')[0] : undefined,
        status: trainingData.status,
        isMandatory: false,
        updatedAt: new Date().toISOString(),
      };
    }

    onSave(finalPerson, initialRecord, initialPerson || undefined);
    onClose();
  };

  return (
    <div
      id="person-form-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto"
    >
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 overflow-hidden my-8 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="bg-gradient-to-r from-white via-[#faf7f0] to-[#f4ebe0] px-6 py-4 text-[#071710] flex items-center justify-between border-b border-[#c5a059]/30">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#c5a059]/20 border border-[#c5a059]/40 flex items-center justify-center text-[#8d6910]">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-base font-classic text-[#071710] tracking-wide">
                {isEditing ? 'Edit Person Data' : 'Add New Person'}
              </h2>
              <p className="text-xs text-[#8d6910]">
                {isEditing
                  ? `Updating profile for ${initialPerson?.name}`
                  : 'Register employee in the Personnel Learning Directory'}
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
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            {validationError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg font-medium">
                {validationError}
              </div>
            )}

            {isEditing && (
              <div className="p-3 bg-[#faf7ed] border border-[#c5a059]/40 rounded-xl text-xs text-[#5a4310] flex items-start space-x-2">
                <Building2 className="w-4 h-4 text-[#8d6910] shrink-0 mt-0.5" />
                <span>
                  <strong>Note:</strong> Changes to name, position, office, and email will automatically synchronize across all associated training records for this person.
                </span>
              </div>
            )}

            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Full Name *
              </label>
              <input
                id="person-input-name"
                type="text"
                required
                placeholder="e.g. Maria Santos"
                value={personData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 font-semibold text-slate-900"
              />
            </div>

            {/* Position / Job Title */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-stone-500" />
                  Position / Designation
                </span>
                <span className="text-[10px] text-stone-400">User Input</span>
              </label>
              <input
                id="person-input-position"
                type="text"
                placeholder="Enter position / designation (or leave empty)"
                value={personData.jobTitle || ''}
                onChange={(e) => setPersonData({ ...personData, jobTitle: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20"
              />
            </div>

            {/* Office / Division */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-stone-500" />
                Office / Operating Unit / Division *
              </label>
              <select
                id="person-input-office"
                value={personData.department}
                onChange={(e) => setPersonData({ ...personData, department: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 bg-white"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            {/* Contact Details: Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-stone-500" />
                  Official Email
                </label>
                <input
                  id="person-input-email"
                  type="email"
                  placeholder="name@ati.da.gov.ph"
                  value={personData.email}
                  onChange={(e) => setPersonData({ ...personData, email: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-stone-500" />
                  Contact Number
                </label>
                <input
                  id="person-input-phone"
                  type="text"
                  placeholder="e.g. +63 917 123 4567"
                  value={personData.phone || ''}
                  onChange={(e) => setPersonData({ ...personData, phone: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 font-mono"
                />
              </div>
            </div>

            {/* If adding a new person: Optional initial course section */}
            {!isEditing && (
              <div className="pt-3 border-t border-stone-100">
                <label className="flex items-center space-x-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeTraining}
                    onChange={(e) => setIncludeTraining(e.target.checked)}
                    className="rounded text-[#0d281e] focus:ring-[#c5a059] w-4 h-4 cursor-pointer"
                  />
                  <div className="flex items-center space-x-1.5">
                    <BookOpen className="w-4 h-4 text-[#c5a059]" />
                    <span className="text-xs font-semibold text-stone-800">
                      Enroll this person in an initial training course now
                    </span>
                  </div>
                </label>

                {includeTraining && (
                  <div className="mt-3 p-4 bg-[#fbfbf8] border border-[#133a2b]/15 rounded-xl space-y-3 animate-in fade-in duration-150">
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                        Course Title *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. In-Depth Training on Climate-Smart Rice Production"
                        value={trainingData.courseTitle}
                        onChange={(e) =>
                          setTrainingData({ ...trainingData, courseTitle: e.target.value })
                        }
                        className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 bg-white font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                          Type of L&D *
                        </label>
                        <select
                          value={trainingData.typeOfLd}
                          onChange={(e) =>
                            setTrainingData({
                              ...trainingData,
                              typeOfLd: e.target.value as TypeOfLd,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 bg-white font-semibold text-[#0d281e]"
                        >
                          <option value="Foundational">Foundational</option>
                          <option value="Technical">Technical</option>
                          <option value="Leadership">Leadership</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                          Category *
                        </label>
                        <select
                          value={trainingData.category}
                          onChange={(e) =>
                            setTrainingData({ ...trainingData, category: e.target.value })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 bg-white"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                          Duration (Hours)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="1"
                          max="200"
                          value={trainingData.durationHours}
                          onChange={(e) =>
                            setTrainingData({
                              ...trainingData,
                              durationHours: parseFloat(e.target.value) || 8,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 bg-white font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                          Status
                        </label>
                        <select
                          value={trainingData.status}
                          onChange={(e) =>
                            setTrainingData({
                              ...trainingData,
                              status: e.target.value as TrainingStatus,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] focus:ring-2 focus:ring-[#c5a059]/20 bg-white"
                        >
                          <option value="Completed">Completed</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Scheduled">Scheduled</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="save-person-btn"
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-[#dfb76c] bg-[#0d281e] hover:bg-[#153e2e] border border-[#c5a059]/50 rounded-lg shadow-2xs transition-colors flex items-center space-x-1.5 cursor-pointer font-classic"
            >
              <Check className="w-4 h-4 text-[#c5a059]" />
              <span>{isEditing ? 'Save Person Changes' : 'Add Person'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
