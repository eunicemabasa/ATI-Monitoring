import React, { useState, useMemo } from 'react';
import { VisitorLog, ActivityLog, ActivityActionType } from '../types';
import {
  formatRelativeTime,
  formatFullTimestamp,
  exportActivityLogsToCsv,
} from '../utils/visitorTracker';
import {
  X,
  History,
  UserCheck,
  Search,
  Filter,
  Download,
  RefreshCw,
  Clock,
  Sparkles,
  ShieldCheck,
  Eye,
  FileSpreadsheet,
  Upload,
  PlusCircle,
  Edit3,
  Trash2,
  Compass,
  LogIn,
  Layers,
  Laptop,
  CheckCircle2,
} from 'lucide-react';
import { AtiLogo } from './AtiLogo';

interface VisitorHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  visitors: VisitorLog[];
  activities: ActivityLog[];
  onRefresh?: () => void;
  isSuperAdmin?: boolean;
}

export const VisitorHistoryModal: React.FC<VisitorHistoryModalProps> = ({
  isOpen,
  onClose,
  visitors,
  activities,
  onRefresh,
}) => {
  const [selectedVisitorId, setSelectedVisitorId] = useState<string | 'all'>('all');
  const [selectedActionFilter, setSelectedActionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'timeline' | 'visitors'>('timeline');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Identify the Last / Most Recent Visitor
  const lastVisitor = useMemo(() => {
    if (!visitors || visitors.length === 0) return null;
    return visitors[0];
  }, [visitors]);

  // Filter activities based on selected visitor, filter category, and search query
  const filteredActivities = useMemo(() => {
    return activities.filter((act) => {
      // Visitor filter
      if (selectedVisitorId !== 'all') {
        if (act.visitorId && act.visitorId !== selectedVisitorId) {
          // If activity doesn't have matching visitorId, check userEmail as fallback
          const targetVis = visitors.find((v) => v.id === selectedVisitorId);
          if (!targetVis || targetVis.userEmail !== act.userEmail) {
            return false;
          }
        } else if (!act.visitorId) {
          const targetVis = visitors.find((v) => v.id === selectedVisitorId);
          if (!targetVis || targetVis.userEmail !== act.userEmail) {
            return false;
          }
        }
      }

      // Action type filter
      if (selectedActionFilter !== 'all') {
        if (selectedActionFilter === 'edits') {
          if (
            !['create_record', 'update_record', 'delete_record', 'manage_person', 'manage_category', 'manage_year'].includes(
              act.actionType
            )
          ) {
            return false;
          }
        } else if (selectedActionFilter === 'exports_imports') {
          if (!['export', 'import'].includes(act.actionType)) {
            return false;
          }
        } else if (selectedActionFilter === 'navigation') {
          if (!['navigation', 'search_filter'].includes(act.actionType)) {
            return false;
          }
        } else if (selectedActionFilter === 'auth') {
          if (!['login', 'logout'].includes(act.actionType)) {
            return false;
          }
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = act.userName.toLowerCase().includes(q);
        const matchesEmail = act.userEmail.toLowerCase().includes(q);
        const matchesTitle = act.actionTitle.toLowerCase().includes(q);
        const matchesDetails = act.actionDetails.toLowerCase().includes(q);
        const matchesTarget = (act.targetEntity || '').toLowerCase().includes(q);
        if (!matchesName && !matchesEmail && !matchesTitle && !matchesDetails && !matchesTarget) {
          return false;
        }
      }

      return true;
    });
  }, [activities, selectedVisitorId, selectedActionFilter, searchQuery, visitors]);

  // Count activities performed specifically by the last visitor
  const lastVisitorActivitiesCount = useMemo(() => {
    if (!lastVisitor) return 0;
    return activities.filter(
      (a) => a.visitorId === lastVisitor.id || a.userEmail === lastVisitor.userEmail
    ).length;
  }, [activities, lastVisitor]);

  if (!isOpen) return null;

  const handleRefreshClick = async () => {
    if (onRefresh) {
      setIsRefreshing(true);
      await onRefresh();
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const getActionBadge = (type: ActivityActionType) => {
    switch (type) {
      case 'create_record':
        return {
          icon: PlusCircle,
          label: 'Created Record',
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          iconColor: 'text-emerald-700',
        };
      case 'update_record':
        return {
          icon: Edit3,
          label: 'Updated Record',
          bg: 'bg-amber-50 text-amber-900 border-amber-200',
          iconColor: 'text-amber-700',
        };
      case 'delete_record':
        return {
          icon: Trash2,
          label: 'Deleted Record',
          bg: 'bg-rose-50 text-rose-800 border-rose-200',
          iconColor: 'text-rose-700',
        };
      case 'export':
        return {
          icon: FileSpreadsheet,
          label: 'Exported Data',
          bg: 'bg-teal-50 text-teal-800 border-teal-200',
          iconColor: 'text-teal-700',
        };
      case 'import':
        return {
          icon: Upload,
          label: 'Imported CSV',
          bg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
          iconColor: 'text-indigo-700',
        };
      case 'manage_person':
        return {
          icon: UserCheck,
          label: 'Personnel Profile',
          bg: 'bg-blue-50 text-blue-800 border-blue-200',
          iconColor: 'text-blue-700',
        };
      case 'manage_category':
        return {
          icon: Layers,
          label: 'Category Setting',
          bg: 'bg-purple-50 text-purple-800 border-purple-200',
          iconColor: 'text-purple-700',
        };
      case 'manage_year':
        return {
          icon: Clock,
          label: 'Year Benchmark',
          bg: 'bg-amber-50 text-amber-800 border-amber-200',
          iconColor: 'text-amber-700',
        };
      case 'navigation':
        return {
          icon: Compass,
          label: 'Page View',
          bg: 'bg-stone-100 text-stone-700 border-stone-200',
          iconColor: 'text-stone-600',
        };
      case 'login':
        return {
          icon: LogIn,
          label: 'Signed In',
          bg: 'bg-sky-50 text-sky-800 border-sky-200',
          iconColor: 'text-sky-700',
        };
      default:
        return {
          icon: History,
          label: 'Activity',
          bg: 'bg-stone-100 text-stone-700 border-stone-200',
          iconColor: 'text-stone-600',
        };
    }
  };

  return (
    <div
      id="visitor-history-modal"
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 animate-in fade-in duration-150"
    >
      <div
        className="relative bg-[#fdfcf9] rounded-2xl w-full max-w-4xl shadow-2xl border border-[#c5a059]/40 flex flex-col max-h-[92vh] overflow-hidden text-stone-900 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 sm:px-7 py-4 bg-gradient-to-r from-white via-[#faf7f0] to-[#f4ebe0] text-[#071710] flex items-center justify-between border-b border-[#c5a059]/30 shrink-0">
          <div className="flex items-center space-x-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#c5a059] to-[#dfb76c] border border-[#f7e4b5] flex items-center justify-center shadow-xs shrink-0">
              <History className="w-5 h-5 text-[#071710]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold font-classic tracking-tight text-[#071710] truncate">
                  Visitor & Activity Audit History
                </h2>
                <span className="hidden sm:inline-flex items-center space-x-1 text-[10px] font-mono text-[#8d6910] bg-[#c5a059]/15 border border-[#c5a059]/35 px-2 py-0.5 rounded-full">
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>Real-time Audit Trail</span>
                </span>
              </div>
              <p className="text-xs text-[#8d6910] truncate font-sans">
                Track the last visitor to the platform and see the complete timeline of what they did.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {onRefresh && (
              <button
                onClick={handleRefreshClick}
                disabled={isRefreshing}
                className="p-1.5 rounded-lg text-stone-500 hover:text-[#071710] hover:bg-[#071710]/5 transition-colors cursor-pointer"
                title="Refresh audit history from Firestore"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#8d6910]' : ''}`} />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-stone-500 hover:text-[#071710] hover:bg-[#071710]/5 transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-[#faf8f2]">
          
          {/* ========================================================================= */}
          {/* SPOTLIGHT: THE LAST / MOST RECENT VISITOR CARD                            */}
          {/* ========================================================================= */}
          {lastVisitor ? (
            <div
              id="last-visitor-spotlight-card"
              className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-[#c5a059]/70 shadow-md relative overflow-hidden bg-gradient-to-br from-white via-[#fcfaf4] to-[#f6f0df]"
            >
              {/* Corner Watermark Badge */}
              <div className="absolute top-0 right-0 bg-gradient-to-l from-[#c5a059] to-[#dfb76c] text-[#071710] font-bold text-[10px] uppercase font-mono px-3 py-1 rounded-bl-xl shadow-xs flex items-center space-x-1">
                <UserCheck className="w-3 h-3" />
                <span>Last Visitor to Platform</span>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                {/* Visitor Profile Info */}
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div className="relative shrink-0">
                    {lastVisitor.avatarUrl ? (
                      <img
                        src={lastVisitor.avatarUrl}
                        alt={lastVisitor.userName}
                        className="w-13 h-13 rounded-full object-cover border-2 border-[#c5a059] shadow-sm"
                      />
                    ) : (
                      <div className="w-13 h-13 rounded-full bg-gradient-to-br from-[#0d281e] via-[#143c2c] to-[#091b14] text-[#dfb76c] border-2 border-[#c5a059] flex items-center justify-center font-bold text-base font-classic shadow-sm">
                        {lastVisitor.userName
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                    )}
                    <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white" />
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center space-x-2 flex-wrap gap-1">
                      <h3 className="text-base font-bold text-[#071710] font-classic tracking-tight">
                        {lastVisitor.userName}
                      </h3>
                      {lastVisitor.userRole.includes('Super Admin') ? (
                        <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-emerald-800 bg-emerald-100/80 border border-emerald-300 px-2 py-0.5 rounded-full">
                          <ShieldCheck className="w-3 h-3 text-emerald-700" />
                          <span>HR Super Admin</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-sky-800 bg-sky-100/80 border border-sky-300 px-2 py-0.5 rounded-full">
                          <Eye className="w-3 h-3 text-sky-700" />
                          <span>Viewer (Read-Only)</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-stone-600 font-mono truncate">{lastVisitor.userEmail}</p>

                    <div className="flex items-center space-x-3 text-[11px] text-stone-500 flex-wrap gap-y-1 pt-0.5">
                      <span className="inline-flex items-center space-x-1 text-[#0d281e] font-medium">
                        <Clock className="w-3.5 h-3.5 text-[#c5a059]" />
                        <span>Visited: <strong>{formatRelativeTime(lastVisitor.visitedAt)}</strong></span>
                      </span>
                      <span>•</span>
                      <span className="text-stone-600">
                        {formatFullTimestamp(lastVisitor.visitedAt)}
                      </span>
                      {lastVisitor.deviceInfo && (
                        <>
                          <span>•</span>
                          <span className="inline-flex items-center space-x-1 text-stone-600">
                            <Laptop className="w-3 h-3 text-stone-400" />
                            <span>{lastVisitor.deviceInfo}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Quick Action Filter Button */}
                <div className="flex items-center sm:flex-col items-end gap-2 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#c5a059]/20">
                  <div className="text-left sm:text-right">
                    <span className="text-[11px] text-stone-500 block">Actions Recorded:</span>
                    <span className="text-base font-bold text-[#0d281e] font-mono">
                      {lastVisitorActivitiesCount} actions
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedVisitorId(
                        selectedVisitorId === lastVisitor.id ? 'all' : lastVisitor.id
                      );
                      setActiveTab('timeline');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-xs flex items-center space-x-1.5 ${
                      selectedVisitorId === lastVisitor.id
                        ? 'bg-[#0d281e] text-[#dfb76c] border border-[#dfb76c]'
                        : 'bg-white hover:bg-[#faf7ed] text-[#0d281e] border border-[#c5a059]/70 hover:border-[#c5a059]'
                    }`}
                  >
                    <span>
                      {selectedVisitorId === lastVisitor.id
                        ? 'Showing This Visitor'
                        : "Filter to Last Visitor's Actions"}
                    </span>
                    {selectedVisitorId === lastVisitor.id && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#dfb76c]" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* ========================================================================= */}
          {/* NAVIGATION TABS & FILTER BAR                                              */}
          {/* ========================================================================= */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* Tab Selector */}
              <div className="flex items-center space-x-1 bg-stone-200/70 p-1 rounded-xl">
                <button
                  onClick={() => setActiveTab('timeline')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center space-x-1.5 ${
                    activeTab === 'timeline'
                      ? 'bg-white text-[#0d281e] shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <History className="w-3.5 h-3.5 text-[#c5a059]" />
                  <span>Action Timeline ({filteredActivities.length})</span>
                </button>
                <button
                  onClick={() => setActiveTab('visitors')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center space-x-1.5 ${
                    activeTab === 'visitors'
                      ? 'bg-white text-[#0d281e] shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#c5a059]" />
                  <span>Visitors Log ({visitors.length})</span>
                </button>
              </div>

              {/* Search Box */}
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search activities or visitor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-white rounded-xl border border-stone-300 focus:border-[#c5a059] focus:outline-hidden shadow-2xs"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Sub-Filters: Visitor Selector & Action Category */}
            {activeTab === 'timeline' && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider flex items-center space-x-1">
                  <Filter className="w-3 h-3 text-[#c5a059]" />
                  <span>Filter:</span>
                </span>

                {/* Filter by Visitor */}
                <select
                  value={selectedVisitorId}
                  onChange={(e) => setSelectedVisitorId(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-stone-800 text-xs font-medium focus:border-[#c5a059] focus:outline-hidden shadow-2xs cursor-pointer"
                >
                  <option value="all">All Visitors ({activities.length} total actions)</option>
                  {visitors.map((v, i) => (
                    <option key={v.id} value={v.id}>
                      {i === 0 ? '★ ' : ''}
                      {v.userName} ({v.userEmail}) • {formatRelativeTime(v.visitedAt)}
                    </option>
                  ))}
                </select>

                {/* Action Type Filter Pills */}
                {[
                  { id: 'all', label: 'All Actions' },
                  { id: 'edits', label: 'Record & Directory Edits' },
                  { id: 'exports_imports', label: 'Exports & Imports' },
                  { id: 'navigation', label: 'Page Views' },
                  { id: 'auth', label: 'Logins' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedActionFilter(cat.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      selectedActionFilter === cat.id
                        ? 'bg-[#0d281e] text-[#dfb76c] font-semibold shadow-2xs'
                        : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}

                {(selectedVisitorId !== 'all' || selectedActionFilter !== 'all' || searchQuery) && (
                  <button
                    onClick={() => {
                      setSelectedVisitorId('all');
                      setSelectedActionFilter('all');
                      setSearchQuery('');
                    }}
                    className="text-[11px] text-rose-600 hover:text-rose-800 font-medium underline cursor-pointer ml-auto"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* ========================================================================= */}
          {/* TAB 1: ACTIVITY TIMELINE (WHAT THE LAST VISITOR / VISITORS DID)           */}
          {/* ========================================================================= */}
          {activeTab === 'timeline' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-stone-500 px-1">
                <span className="font-semibold text-stone-700">
                  Showing {filteredActivities.length} Action{filteredActivities.length === 1 ? '' : 's'}
                  {selectedVisitorId !== 'all' && lastVisitor && selectedVisitorId === lastVisitor.id && (
                    <span className="text-[#0d281e] font-bold"> for Last Visitor ({lastVisitor.userName})</span>
                  )}
                </span>
                <span className="text-[11px]">Chronological (Newest first)</span>
              </div>

              {filteredActivities.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 text-center border border-stone-200 space-y-2">
                  <History className="w-10 h-10 text-stone-300 mx-auto" />
                  <p className="text-sm font-semibold text-stone-700">No activities match your filter</p>
                  <p className="text-xs text-stone-500">
                    Try clearing filters or search to view the complete history of actions.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredActivities.map((act) => {
                    const badge = getActionBadge(act.actionType);
                    const ActionIcon = badge.icon;
                    const isFromLastVisitor = lastVisitor && act.userEmail === lastVisitor.userEmail;

                    return (
                      <div
                        key={act.id}
                        className={`bg-white rounded-xl p-3.5 sm:p-4 border transition-all hover:shadow-sm ${
                          isFromLastVisitor
                            ? 'border-[#c5a059]/40 hover:border-[#c5a059]'
                            : 'border-stone-200 hover:border-stone-300'
                        }`}
                      >
                        <div className="flex items-start space-x-3.5">
                          {/* Action Icon Badge */}
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${badge.bg}`}
                            title={badge.label}
                          >
                            <ActionIcon className={`w-4 h-4 ${badge.iconColor}`} />
                          </div>

                          {/* Action Body */}
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <h4 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight">
                                {act.actionTitle}
                              </h4>
                              <div className="flex items-center space-x-1.5 text-[11px] text-stone-500 shrink-0">
                                <Clock className="w-3 h-3 text-[#c5a059]" />
                                <span className="font-semibold text-stone-700">
                                  {formatRelativeTime(act.timestamp)}
                                </span>
                                <span className="hidden sm:inline font-mono">
                                  ({formatFullTimestamp(act.timestamp)})
                                </span>
                              </div>
                            </div>

                            <p className="text-xs text-stone-700 leading-relaxed font-sans">
                              {act.actionDetails}
                            </p>

                            {/* Metadata Pills */}
                            <div className="flex items-center space-x-2 pt-1 flex-wrap gap-y-1">
                              {/* Performed By Pill */}
                              <span className="inline-flex items-center space-x-1 text-[10.5px] font-medium text-stone-700 bg-stone-100 px-2 py-0.5 rounded-md border border-stone-200">
                                <UserCheck className="w-3 h-3 text-stone-500" />
                                <span>{act.userName}</span>
                                {act.userRole.includes('Super Admin') ? (
                                  <span className="text-[9.5px] text-emerald-700 font-bold ml-1">
                                    [Admin]
                                  </span>
                                ) : (
                                  <span className="text-[9.5px] text-sky-700 font-medium ml-1">
                                    [Viewer]
                                  </span>
                                )}
                              </span>

                              {/* Target Entity Pill */}
                              {act.targetEntity && (
                                <span className="inline-flex items-center text-[10.5px] font-mono text-[#0d281e] bg-[#f4ece1] px-2 py-0.5 rounded-md border border-[#c5a059]/30">
                                  {act.targetEntity}
                                </span>
                              )}

                              {/* Action Category Badge */}
                              <span
                                className={`text-[10px] font-semibold px-2 py-0.2 rounded border ${badge.bg}`}
                              >
                                {badge.label}
                              </span>

                              {isFromLastVisitor && (
                                <span className="text-[10px] font-bold text-[#8d6910] bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                                  Last Visitor
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 2: VISITORS DIRECTORY (SUMMARY OF ALL VISITOR SESSIONS)               */}
          {/* ========================================================================= */}
          {activeTab === 'visitors' && (
            <div className="space-y-3">
              <div className="text-xs text-stone-500 px-1">
                <span>Recent platform visitors and active sessions</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {visitors.map((visitor, idx) => {
                  const isLatest = idx === 0;
                  const visitorActs = activities.filter(
                    (a) => a.visitorId === visitor.id || a.userEmail === visitor.userEmail
                  );

                  return (
                    <div
                      key={visitor.id}
                      className={`bg-white rounded-xl p-4 border transition-all space-y-3 ${
                        isLatest
                          ? 'border-[#c5a059] ring-2 ring-[#c5a059]/20 shadow-sm'
                          : 'border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center space-x-3 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-[#0d281e] text-[#dfb76c] border border-[#c5a059] flex items-center justify-center font-bold text-xs font-classic shrink-0">
                            {visitor.userName
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center space-x-1.5">
                              <h4 className="text-xs font-bold text-slate-900 truncate font-classic">
                                {visitor.userName}
                              </h4>
                              {isLatest && (
                                <span className="text-[9.5px] font-bold bg-[#c5a059] text-[#071710] px-1.5 py-0.2 rounded font-mono">
                                  LAST VISITOR
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-stone-500 font-mono truncate">{visitor.userEmail}</p>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            visitor.userRole.includes('Super Admin')
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-sky-50 text-sky-800 border-sky-200'
                          }`}
                        >
                          {visitor.userRole.includes('Super Admin') ? 'Super Admin' : 'Viewer'}
                        </span>
                      </div>

                      {/* Timestamps & Device Info */}
                      <div className="text-[11px] space-y-1 bg-stone-50 rounded-lg p-2.5 border border-stone-200/60 font-sans text-stone-600">
                        <div className="flex items-center justify-between">
                          <span className="text-stone-500">Visit Time:</span>
                          <span className="font-semibold text-stone-800">
                            {formatRelativeTime(visitor.visitedAt)} ({formatFullTimestamp(visitor.visitedAt)})
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-stone-500">Actions Performed:</span>
                          <span className="font-bold text-[#0d281e] font-mono">
                            {visitorActs.length || visitor.actionsCount} actions
                          </span>
                        </div>
                        {visitor.deviceInfo && (
                          <div className="flex items-center justify-between">
                            <span className="text-stone-500">Device/Browser:</span>
                            <span className="text-stone-700 font-mono text-[10px]">{visitor.deviceInfo}</span>
                          </div>
                        )}
                      </div>

                      {/* View Action History Button */}
                      <button
                        onClick={() => {
                          setSelectedVisitorId(visitor.id);
                          setActiveTab('timeline');
                        }}
                        className="w-full py-1.5 px-3 rounded-lg bg-[#faf8f2] hover:bg-[#f3edd9] text-[#0d281e] border border-[#c5a059]/50 font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center space-x-1"
                      >
                        <History className="w-3.5 h-3.5 text-[#c5a059]" />
                        <span>View All {visitorActs.length} Actions</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 sm:px-7 py-3.5 bg-white border-t border-[#c5a059]/30 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-2 text-xs text-stone-500">
            <AtiLogo size="xs" />
            <span>ATI • DA Official Employee Learning & Development Audit Trail</span>
          </div>

          <div className="flex items-center space-x-2.5 w-full sm:w-auto justify-end">
            <button
              onClick={() => exportActivityLogsToCsv(filteredActivities)}
              className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 font-medium text-xs transition-colors cursor-pointer flex items-center space-x-1.5 shadow-2xs"
              title="Download filtered activity log as CSV file"
            >
              <Download className="w-3.5 h-3.5 text-stone-600" />
              <span>Export Audit Log (.csv)</span>
            </button>

            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#0d281e] to-[#153e2e] text-[#dfb76c] hover:text-white font-semibold text-xs border border-[#c5a059]/60 transition-all cursor-pointer shadow-xs"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
