import React, { useState } from 'react';
import { AuthUser } from '../types';
import { AtiLogo } from './AtiLogo';
import { X, Check, User, Mail, Building, Award, Camera } from 'lucide-react';
import { DEPARTMENTS } from '../data/mockRecords';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AuthUser;
  onSaveProfile: (updatedUser: AuthUser) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSaveProfile,
}) => {
  const [name, setName] = useState(currentUser.name || '');
  const [role, setRole] = useState(currentUser.role || 'L&D Training Administrator');
  const [avatarUrl, setAvatarUrl] = useState(currentUser.avatarUrl || '');
  const [department, setDepartment] = useState(
    currentUser.department || 'Information Services Division'
  );
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFeedback('Full Name is required.');
      return;
    }

    const updatedUser: AuthUser = {
      ...currentUser,
      name: name.trim(),
      role: role.trim(),
      department: department.trim(),
      phone: phone.trim(),
      avatarUrl: avatarUrl.trim(),
    };

    onSaveProfile(updatedUser);
    onClose();
  };

  return (
    <div
      id="user-profile-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs"
    >
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-gradient-to-r from-white via-[#faf7f0] to-[#f4ebe0] px-6 py-4 text-[#071710] flex items-center justify-between border-b border-[#c5a059]/30">
          <div className="flex items-center space-x-3">
            <AtiLogo size="sm" className="shadow-xs" />
            <div>
              <h2 className="font-bold text-base font-classic text-[#071710]">Edit User Profile</h2>
              <p className="text-xs text-[#8d6910] font-mono">{currentUser.email}</p>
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {feedback && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg">
              {feedback}
            </div>
          )}

          {/* Avatar Preview */}
          <div className="flex items-center space-x-4 p-3 bg-stone-50 rounded-xl border border-stone-200">
            <div className="relative">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name}
                  className="w-14 h-14 rounded-full object-cover border-2 border-[#c5a059] shadow-xs"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#0d281e] text-[#dfb76c] border-2 border-[#c5a059] flex items-center justify-center font-bold text-base font-classic">
                  {(name || 'User')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Avatar Photo URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://... image link"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] bg-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-stone-700 font-semibold mb-1">Full Name *</label>
            <div className="relative">
              <User className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-stone-700 font-semibold mb-1">Office / Division</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059] bg-white"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-stone-700 font-semibold mb-1">Contact Phone</label>
              <input
                type="text"
                placeholder="(02) 8929-8541"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-hidden focus:border-[#c5a059]"
              />
            </div>
          </div>

          <div className="bg-[#faf8f2] p-3 rounded-xl border border-[#c5a059]/30 text-[11px] text-stone-600 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#0d281e]">Google Account Authentication</span>
              <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                SSO Verified
              </span>
            </div>
            <p className="font-mono text-stone-600">{currentUser.email}</p>
            <div className="pt-1.5 border-t border-[#c5a059]/20 flex items-center justify-between">
              <span className="text-[10px] text-stone-500">Firebase Database Link:</span>
              <a
                href="https://console.firebase.google.com/project/gen-lang-client-0423123835/firestore/databases/ai-studio-employeelearning-2170946b-cf9a-4db0-9ad4-a3f86f905533/data"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-[#0d281e] hover:text-[#c5a059] font-medium underline flex items-center gap-1"
              >
                <span>Open Firebase Console</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="save-user-profile-btn"
              type="submit"
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-[#0d281e] hover:bg-[#153e2e] text-[#fcf9ee] font-semibold text-xs rounded-lg shadow-sm border border-[#c5a059]/60 transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-[#dfb76c]" />
              <span>Save Profile Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
