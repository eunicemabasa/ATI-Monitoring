import React, { useState, useRef, useEffect } from 'react';
import { AuthUser, TrainingRecord, VisitorLog } from '../types';
import { AtiLogo } from './AtiLogo';
import {
  Plus,
  ChevronDown,
  ShieldCheck,
  RefreshCw,
  LogOut,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  Edit3,
  FileSpreadsheet,
  History,
} from 'lucide-react';
import { NavTab } from './Sidebar';

interface NavbarProps {
  currentTab: NavTab;
  currentUser: AuthUser | null;
  records?: TrainingRecord[];
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onToggleMobileSidebar?: () => void;
  onOpenAddModal: () => void;
  onOpenImportModal: () => void;
  onOpenExportToSheets?: () => void;
  onOpenVisitorHistory?: () => void;
  lastVisitor?: VisitorLog | null;
  onSignOut: () => void;
  onOpenAuthModal: () => void;
  onOpenEditProfile?: () => void;
  onResetData: () => void;
  globalSearch?: string;
  onGlobalSearchChange?: (query: string) => void;
  onSelectTab: (tab: NavTab) => void;
  onSelectPerson?: (personName: string) => void;
  onSelectRecord?: (record: TrainingRecord) => void;
  onSelectPosition?: (position: string) => void;
  onSelectOffice?: (office: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  currentUser,
  isSidebarOpen = true,
  onToggleSidebar,
  onToggleMobileSidebar,
  onOpenAddModal,
  onOpenExportToSheets,
  onOpenVisitorHistory,
  lastVisitor,
  onSignOut,
  onOpenAuthModal,
  onOpenEditProfile,
  onResetData,
}) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const handleToggle = onToggleSidebar || onToggleMobileSidebar || (() => {});

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getPageTitle = (tab: NavTab): string => {
    switch (tab) {
      case 'welcome':
        return 'Home';
      case 'dashboard':
        return 'Dashboard Overview';
      case 'name':
        return 'Employees';
      case 'position':
        return 'Positions';
      case 'office':
        return 'Offices & Units';
      case 'training-programs':
        return 'Training Programs';
      case 'date-of-training':
        return 'Annual Timeline';
      case 'type-of-ld':
        return 'Type of L&D';
      case 'categories':
        return 'Categories';
      case 'csv-hub':
        return 'CSV Workspace';
      default:
        return 'ATI L&D Portal';
    }
  };

  return (
    <header
      id="app-navbar"
      className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-t-2 border-t-[#0d281e] border-b border-stone-200/90 shadow-2xs px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4"
    >
      {/* Left: Sidebar Toggle & Clean Page Title */}
      <div className="flex items-center space-x-3 min-w-0">
        <button
          id="sidebar-toggle-btn"
          onClick={handleToggle}
          className="p-2 rounded-lg text-stone-600 hover:text-[#0d281e] hover:bg-emerald-50/70 transition-colors cursor-pointer shrink-0"
          title={isSidebarOpen ? 'Hide side panel' : 'Show side panel'}
          aria-label={isSidebarOpen ? 'Hide side panel' : 'Show side panel'}
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="w-5 h-5" />
          ) : (
            <PanelLeftOpen className="w-5 h-5" />
          )}
        </button>

        {!isSidebarOpen && (
          <div className="hidden sm:flex items-center shrink-0">
            <AtiLogo size="xs" />
          </div>
        )}

        <div className="min-w-0 flex items-center space-x-2.5">
          <span className="hidden sm:inline-block w-1.5 h-5 rounded-full bg-gradient-to-b from-[#0d281e] to-[#c5a059] shrink-0" />
          <h1 className="text-base sm:text-lg font-bold text-[#071710] tracking-tight truncate font-classic">
            {getPageTitle(currentTab)}
          </h1>
        </div>
      </div>

      {/* Right: Clean Primary Actions & Account Menu */}
      <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
        {onOpenVisitorHistory && (
          <button
            id="navbar-last-visitor-btn"
            onClick={onOpenVisitorHistory}
            className="hidden md:inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-[#f4f7f4] hover:bg-[#e9efe9] border border-[#dce4dc] text-stone-700 hover:text-[#071710] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="View recent visitors and activity log"
          >
            <History className="w-3.5 h-3.5 text-[#0d281e]" />
            <span>
              Last Visitor: <strong className="text-[#071710] font-semibold">{lastVisitor?.userName || 'Recent'}</strong>
            </span>
          </button>
        )}

        {onOpenExportToSheets && (
          <button
            id="navbar-export-sheets-btn"
            onClick={onOpenExportToSheets}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-white hover:bg-emerald-50/50 text-[#0d281e] border border-stone-200 hover:border-[#0d281e]/30 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Export formatted Excel report"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#1b5e3f]" />
            <span className="hidden sm:inline">Export Report</span>
          </button>
        )}

        {currentUser?.isSuperAdmin && (
          <button
            id="navbar-add-record-btn"
            onClick={onOpenAddModal}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-[#0d281e] hover:bg-[#153e2e] text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#dfb76c]" />
            <span>Add Record</span>
          </button>
        )}

        {/* Profile Dropdown */}
        <div className="relative" ref={profileMenuRef}>
          <button
            id="navbar-profile-btn"
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            className="flex items-center space-x-2 p-1 pr-2 rounded-full hover:bg-stone-100 border border-stone-200 transition-colors cursor-pointer focus:outline-hidden"
            aria-expanded={isProfileMenuOpen}
            aria-label="Account menu"
          >
            {currentUser ? (
              <>
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#0d281e] text-[#dfb76c] flex items-center justify-center font-bold text-[11px]">
                    {(currentUser.name || 'User')
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                )}
                <span className="hidden xl:inline text-xs font-medium text-stone-800 max-w-[110px] truncate">
                  {currentUser.name}
                </span>
              </>
            ) : (
              <div className="w-7 h-7 rounded-full bg-[#0d281e] text-[#dfb76c] flex items-center justify-center font-bold text-xs">
                DA
              </div>
            )}
            <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
          </button>

          {isProfileMenuOpen && (
            <div
              id="navbar-profile-dropdown"
              className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-lg border border-stone-200 py-1.5 z-50 text-xs"
            >
              {currentUser && (
                <div className="px-4 py-2.5 border-b border-stone-100">
                  <p className="font-semibold text-stone-900 truncate">{currentUser.name}</p>
                  <p className="text-[11px] text-stone-500 truncate">{currentUser.email}</p>
                </div>
              )}

              <div className="py-1">
                {currentUser?.isSuperAdmin && onOpenEditProfile && (
                  <button
                    id="navbar-edit-profile-btn"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onOpenEditProfile();
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-stone-50 text-stone-800 flex items-center space-x-2 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-stone-500" />
                    <span>Edit Profile</span>
                  </button>
                )}

                {onOpenExportToSheets && (
                  <button
                    id="navbar-dropdown-export-sheets-btn"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onOpenExportToSheets();
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-stone-50 text-stone-800 flex items-center space-x-2 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-stone-500" />
                    <span>Export Report (.xlsx)</span>
                  </button>
                )}

                {onOpenVisitorHistory && (
                  <button
                    id="navbar-dropdown-visitor-history-btn"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onOpenVisitorHistory();
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-stone-50 text-stone-800 flex items-center space-x-2 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5 text-stone-500" />
                    <span>Visitor & Activity Log</span>
                  </button>
                )}

                <a
                  href="https://console.firebase.google.com/project/gen-lang-client-0423123835/firestore/databases/ai-studio-employeelearning-2170946b-cf9a-4db0-9ad4-a3f86f905533/data"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="w-full text-left px-4 py-2 hover:bg-stone-50 text-stone-800 flex items-center justify-between cursor-pointer"
                >
                  <span>Firebase Database</span>
                  <ExternalLink className="w-3 h-3 text-stone-400" />
                </a>

                <button
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    onOpenAuthModal();
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-stone-50 text-stone-700 flex items-center space-x-2 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-stone-500" />
                  <span>Switch Account</span>
                </button>

                {currentUser?.isSuperAdmin && (
                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      if (window.confirm('Reset all training records to default test dataset?')) {
                        onResetData();
                      }
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-stone-50 text-amber-700 flex items-center space-x-2 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
                    <span>Reset Default Records</span>
                  </button>
                )}
              </div>

              {currentUser && (
                <div className="border-t border-stone-100 pt-1">
                  <button
                    id="navbar-dropdown-logout-btn"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-rose-50 text-rose-700 font-medium flex items-center space-x-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-600" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
