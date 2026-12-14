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
  Download,
  RefreshCw,
  Clock,
  FileSpreadsheet,
  Upload,
  PlusCircle,
  Edit3,
  Trash2,
  Compass,
  LogIn,
  Layers,
  ArrowUpDown,
  Calendar,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

export type HistoryGroupBy = 'day' | 'week' | 'month';
type SortOrder = 'newest' | 'oldest';

interface VisitorHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  visitors: VisitorLog[];
  activities: ActivityLog[];
  onRefresh?: () => void;
  isSuperAdmin?: boolean;
}

interface PeriodBucket<T> {
  key: string;
  label: string;
  sublabel: string;
  sortTime: number;
  items: T[];
}

function getMondayStart(d: Date): Date {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  return date;
}

function formatShortDate(d: Date, includeYear = true): string {
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  });
}

function getPeriodMeta(
  isoString: string,
  groupBy: HistoryGroupBy
): {
  key: string;
  label: string;
  sublabel: string;
  sortTime: number;
} {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return { key: 'unknown', label: 'Earlier', sublabel: '', sortTime: 0 };
  }

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;

  if (groupBy === 'day') {
    const dayStart = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    const t = dayStart.getTime();
    const yyyy = dayStart.getFullYear();
    const mm = String(dayStart.getMonth() + 1).padStart(2, '0');
    const dd = String(dayStart.getDate()).padStart(2, '0');
    const key = `${yyyy}-${mm}-${dd}`;
    const weekday = dayStart.toLocaleDateString('en-US', { weekday: 'long' });
    const fullDate = formatShortDate(dayStart, true);

    if (t === todayStart) {
      return { key, label: fullDate, sublabel: `Today · ${weekday}`, sortTime: t };
    }
    if (t === yesterdayStart) {
      return { key, label: fullDate, sublabel: `Yesterday · ${weekday}`, sortTime: t };
    }
    return { key, label: fullDate, sublabel: weekday, sortTime: t };
  }

  if (groupBy === 'week') {
    const weekStart = getMondayStart(parsed);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const currentWeekStart = getMondayStart(now).getTime();
    const lastWeekStart = currentWeekStart - 7 * 24 * 60 * 60 * 1000;
    const t = weekStart.getTime();

    const yyyy = weekStart.getFullYear();
    const mm = String(weekStart.getMonth() + 1).padStart(2, '0');
    const dd = String(weekStart.getDate()).padStart(2, '0');
    const key = `week-${yyyy}-${mm}-${dd}`;

    const sameYear = weekStart.getFullYear() === weekEnd.getFullYear();
    const rangeText = `${formatShortDate(weekStart, !sameYear)} – ${formatShortDate(weekEnd, true)}`;

    if (t === currentWeekStart) {
      return { key, label: rangeText, sublabel: 'This Week', sortTime: t };
    }
    if (t === lastWeekStart) {
      return { key, label: rangeText, sublabel: 'Last Week', sortTime: t };
    }
    return { key, label: rangeText, sublabel: 'Weekly Period', sortTime: t };
  }

  const monthStart = new Date(parsed.getFullYear(), parsed.getMonth(), 1);
  const t = monthStart.getTime();
  const key = `${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, '0')}`;
  const monthLabel = monthStart.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const isCurrentMonth =
    monthStart.getFullYear() === now.getFullYear() && monthStart.getMonth() === now.getMonth();

  return {
    key,
    label: monthLabel,
    sublabel: isCurrentMonth ? 'This Month' : 'Monthly Period',
    sortTime: t,
  };
}

function formatTimeColumn(isoString: string): { date: string; time: string; relative: string } {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return { date: '—', time: '', relative: '' };
  const dateStr = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timeStr = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return {
    date: dateStr,
    time: timeStr,
    relative: formatRelativeTime(isoString),
  };
}

function getActionVisual(type: ActivityActionType) {
  switch (type) {
    case 'create_record':
      return {
        icon: PlusCircle,
        label: 'Added Record',
        iconBox: 'bg-emerald-50 border-emerald-200/80',
        iconColor: 'text-emerald-700',
        labelColor: 'text-emerald-800',
      };
    case 'update_record':
      return {
        icon: Edit3,
        label: 'Updated Record',
        iconBox: 'bg-amber-50 border-amber-200/80',
        iconColor: 'text-amber-700',
        labelColor: 'text-amber-800',
      };
    case 'delete_record':
      return {
        icon: Trash2,
        label: 'Deleted Record',
        iconBox: 'bg-rose-50 border-rose-200/80',
        iconColor: 'text-rose-700',
        labelColor: 'text-rose-800',
      };
    case 'export':
      return {
        icon: FileSpreadsheet,
        label: 'Exported Report',
        iconBox: 'bg-teal-50 border-teal-200/80',
        iconColor: 'text-teal-700',
        labelColor: 'text-teal-800',
      };
    case 'import':
      return {
        icon: Upload,
        label: 'Imported CSV',
        iconBox: 'bg-indigo-50 border-indigo-200/80',
        iconColor: 'text-indigo-700',
        labelColor: 'text-indigo-800',
      };
    case 'manage_person':
      return {
        icon: UserCheck,
        label: 'Personnel Change',
        iconBox: 'bg-sky-50 border-sky-200/80',
        iconColor: 'text-sky-700',
        labelColor: 'text-sky-800',
      };
    case 'manage_category':
      return {
        icon: Layers,
        label: 'Category Change',
        iconBox: 'bg-purple-50 border-purple-200/80',
        iconColor: 'text-purple-700',
        labelColor: 'text-purple-800',
      };
    case 'manage_year':
      return {
        icon: Clock,
        label: 'Year Setting',
        iconBox: 'bg-amber-50 border-amber-200/80',
        iconColor: 'text-amber-700',
        labelColor: 'text-amber-800',
      };
    case 'navigation':
    case 'search_filter':
      return {
        icon: Compass,
        label: 'Viewed Page',
        iconBox: 'bg-stone-100 border-stone-200/80',
        iconColor: 'text-stone-500',
        labelColor: 'text-stone-600',
      };
    case 'login':
    case 'logout':
      return {
        icon: LogIn,
        label: type === 'login' ? 'Signed In' : 'Signed Out',
        iconBox: 'bg-sky-50 border-sky-200/80',
        iconColor: 'text-sky-700',
        labelColor: 'text-sky-800',
      };
    default:
      return {
        icon: History,
        label: 'Activity',
        iconBox: 'bg-stone-100 border-stone-200/80',
        iconColor: 'text-stone-500',
        labelColor: 'text-stone-600',
      };
  }
}

function getInitials(name: string): string {
  return (name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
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
  const [groupBy, setGroupBy] = useState<HistoryGroupBy>('day');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [collapsedBuckets, setCollapsedBuckets] = useState<Record<string, boolean>>({});
  const [isRefreshing, setIsRefreshing] = useState(false);

  const periodCounts = useMemo(() => {
    const now = new Date();
    const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayStart = todayDate.getTime();
    const weekStartDate = getMondayStart(now);
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekStartDate.getDate() + 6);
    const weekStart = weekStartDate.getTime();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    let today = 0;
    let thisWeek = 0;
    let thisMonth = 0;

    const list = activeTab === 'timeline' ? activities : visitors;
    list.forEach((item) => {
      const iso = 'timestamp' in item ? item.timestamp : item.visitedAt;
      const t = new Date(iso).getTime();
      if (Number.isNaN(t)) return;
      if (t >= todayStart) today++;
      if (t >= weekStart) thisWeek++;
      if (t >= monthStart) thisMonth++;
    });

    const todayLabel = formatShortDate(todayDate, false);
    const weekLabel = `${formatShortDate(weekStartDate, false)}–${weekEndDate.getDate()}`;
    const monthLabel = now.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

    return { today, thisWeek, thisMonth, todayLabel, weekLabel, monthLabel };
  }, [activities, visitors, activeTab]);

  const sortedVisitors = useMemo(() => {
    const copy = [...(visitors || [])];
    copy.sort((a, b) => {
      const diff = new Date(b.visitedAt).getTime() - new Date(a.visitedAt).getTime();
      return sortOrder === 'newest' ? diff : -diff;
    });
    return copy;
  }, [visitors, sortOrder]);

  const lastVisitor = useMemo(() => {
    if (!visitors || visitors.length === 0) return null;
    return [...visitors].sort(
      (a, b) => new Date(b.visitedAt).getTime() - new Date(a.visitedAt).getTime()
    )[0];
  }, [visitors]);

  const filteredActivities = useMemo(() => {
    const filtered = activities.filter((act) => {
      if (selectedVisitorId !== 'all') {
        const targetVis = visitors.find((v) => v.id === selectedVisitorId);
        if (act.visitorId) {
          if (act.visitorId !== selectedVisitorId && (!targetVis || targetVis.userEmail !== act.userEmail)) {
            return false;
          }
        } else if (!targetVis || targetVis.userEmail !== act.userEmail) {
          return false;
        }
      }

      if (selectedActionFilter !== 'all') {
        if (selectedActionFilter === 'edits') {
          if (
            ![
              'create_record',
              'update_record',
              'delete_record',
              'manage_person',
              'manage_category',
              'manage_year',
              'reset_data',
            ].includes(act.actionType)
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

    filtered.sort((a, b) => {
      const diff = new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      return sortOrder === 'newest' ? diff : -diff;
    });

    return filtered;
  }, [activities, selectedVisitorId, selectedActionFilter, searchQuery, visitors, sortOrder]);

  const filteredVisitors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedVisitors;
    return sortedVisitors.filter(
      (v) =>
        v.userName.toLowerCase().includes(q) ||
        v.userEmail.toLowerCase().includes(q) ||
        (v.deviceInfo || '').toLowerCase().includes(q)
    );
  }, [sortedVisitors, searchQuery]);

  const groupedActivities = useMemo<PeriodBucket<ActivityLog>[]>(() => {
    const map = new Map<string, PeriodBucket<ActivityLog>>();
    filteredActivities.forEach((act) => {
      const meta = getPeriodMeta(act.timestamp, groupBy);
      const existing = map.get(meta.key);
      if (existing) {
        existing.items.push(act);
      } else {
        map.set(meta.key, {
          key: meta.key,
          label: meta.label,
          sublabel: meta.sublabel,
          sortTime: meta.sortTime,
          items: [act],
        });
      }
    });
    const buckets = Array.from(map.values());
    buckets.sort((a, b) => (sortOrder === 'newest' ? b.sortTime - a.sortTime : a.sortTime - b.sortTime));
    return buckets;
  }, [filteredActivities, groupBy, sortOrder]);

  const groupedVisitors = useMemo<PeriodBucket<VisitorLog>[]>(() => {
    const map = new Map<string, PeriodBucket<VisitorLog>>();
    filteredVisitors.forEach((vis) => {
      const meta = getPeriodMeta(vis.visitedAt, groupBy);
      const existing = map.get(meta.key);
      if (existing) {
        existing.items.push(vis);
      } else {
        map.set(meta.key, {
          key: meta.key,
          label: meta.label,
          sublabel: meta.sublabel,
          sortTime: meta.sortTime,
          items: [vis],
        });
      }
    });
    const buckets = Array.from(map.values());
    buckets.sort((a, b) => (sortOrder === 'newest' ? b.sortTime - a.sortTime : a.sortTime - b.sortTime));
    return buckets;
  }, [filteredVisitors, groupBy, sortOrder]);

  if (!isOpen) return null;

  const handleRefreshClick = async () => {
    if (onRefresh) {
      setIsRefreshing(true);
      await onRefresh();
      setTimeout(() => setIsRefreshing(false), 300);
    }
  };

  const toggleBucket = (key: string) => {
    setCollapsedBuckets((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hasActiveFilters =
    selectedVisitorId !== 'all' || selectedActionFilter !== 'all' || searchQuery.trim() !== '';

  return (
    <div
      id="visitor-history-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
    >
      <div
        className="relative bg-[#f7f5f0] rounded-2xl w-full max-w-5xl shadow-2xl border border-stone-200 flex flex-col max-h-[90vh] overflow-hidden text-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="px-5 sm:px-6 py-4 bg-white flex items-center justify-between border-b border-stone-200 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#0d281e] flex items-center justify-center shrink-0">
              <History className="w-4.5 h-4.5 text-[#dfb76c]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold font-classic text-stone-900 truncate">
                Activity & Visitor History
              </h2>
              <p className="text-xs text-stone-500 truncate">
                Track changes, imports, exports, and visits organized by day, week, or month
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 shrink-0">
            {onRefresh && (
              <button
                type="button"
                onClick={handleRefreshClick}
                disabled={isRefreshing}
                className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
                title="Refresh history"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#0d281e]' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Period Quick Summary & Controls */}
        <div className="px-5 sm:px-6 py-3.5 bg-white border-b border-stone-200 space-y-3 shrink-0">
          {/* Row 1: Interactive Day / Week / Month Summary Cards + View Switcher */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            {/* Clickable Per Day / Per Week / Per Month Selector Cards */}
            <div
              className="lg:col-span-7 grid grid-cols-3 gap-2"
              role="group"
              aria-label="Sort and group history by day, week, or month"
            >
              {(
                [
                  {
                    id: 'day',
                    title: 'Per Day',
                    count: periodCounts.today,
                    caption: periodCounts.todayLabel,
                  },
                  {
                    id: 'week',
                    title: 'Per Week',
                    count: periodCounts.thisWeek,
                    caption: periodCounts.weekLabel,
                  },
                  {
                    id: 'month',
                    title: 'Per Month',
                    count: periodCounts.thisMonth,
                    caption: periodCounts.monthLabel,
                  },
                ] as const
              ).map((item) => {
                const isActive = groupBy === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setGroupBy(item.id);
                      setCollapsedBuckets({});
                    }}
                    className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-[#0d281e] border-[#0d281e] text-white shadow-xs'
                        : 'bg-stone-50 hover:bg-stone-100 border-stone-200 text-stone-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-bold whitespace-nowrap ${
                          isActive ? 'text-[#dfb76c]' : 'text-stone-900'
                        }`}
                      >
                        {item.title}
                      </div>
                      <div
                        className={`text-[10.5px] font-mono font-semibold whitespace-nowrap ${
                          isActive ? 'text-amber-100' : 'text-[#8d6910]'
                        }`}
                      >
                        {item.caption}
                      </div>
                    </div>
                    <span
                      className={`text-base font-bold font-mono tabular-nums shrink-0 ${
                        isActive ? 'text-white' : 'text-[#0d281e]'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right Controls: Activity vs Visitors + Chronological Order */}
            <div className="lg:col-span-5 flex items-center justify-between lg:justify-end gap-2 flex-wrap">
              <div className="flex items-center bg-stone-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveTab('timeline')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'timeline'
                      ? 'bg-white text-[#0d281e] shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Actions ({filteredActivities.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('visitors')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === 'visitors'
                      ? 'bg-white text-[#0d281e] shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Visitors ({filteredVisitors.length})
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-xs font-medium text-stone-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Toggle chronological order"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-stone-500" />
                <span>{sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}</span>
              </button>
            </div>
          </div>

          {/* Row 2: Search + Quick Action Category Tabs + User Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search user, action, or record..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-stone-50 rounded-lg border border-stone-200 focus:bg-white focus:border-[#0d281e] focus:outline-hidden"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {activeTab === 'timeline' && (
              <>
                <select
                  value={selectedActionFilter}
                  onChange={(e) => setSelectedActionFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-stone-800 text-xs font-medium focus:border-[#0d281e] focus:outline-hidden cursor-pointer"
                  aria-label="Filter by action category"
                >
                  <option value="all">All action types</option>
                  <option value="edits">Edits & updates</option>
                  <option value="exports_imports">Imports & exports</option>
                  <option value="navigation">Page views</option>
                  <option value="auth">Sign-ins</option>
                </select>

                <select
                  value={selectedVisitorId}
                  onChange={(e) => setSelectedVisitorId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-stone-800 text-xs font-medium focus:border-[#0d281e] focus:outline-hidden cursor-pointer max-w-[200px]"
                  aria-label="Filter by user"
                >
                  <option value="all">All users</option>
                  {sortedVisitors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.userName} · {formatRelativeTime(v.visitedAt)}
                    </option>
                  ))}
                </select>
              </>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedVisitorId('all');
                  setSelectedActionFilter('all');
                  setSearchQuery('');
                }}
                className="text-xs text-stone-600 hover:text-stone-900 underline px-1.5 py-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {/* Compact Most Recent Visitor Strip */}
          {lastVisitor && (
            <div className="bg-white rounded-xl px-4 py-2.5 border border-stone-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-7 h-7 rounded-full bg-[#0d281e] text-[#dfb76c] flex items-center justify-center font-bold text-[11px] font-classic shrink-0">
                  {getInitials(lastVisitor.userName)}
                </div>
                <div className="text-xs text-stone-700 truncate">
                  <span className="text-stone-500">Latest visitor: </span>
                  <strong className="font-semibold text-stone-900">{lastVisitor.userName}</strong>
                  <span className="text-stone-400 mx-1.5">·</span>
                  <span className="text-stone-500">
                    {lastVisitor.userRole.includes('Super Admin') ? 'Admin' : 'Viewer'}
                  </span>
                  <span className="text-stone-400 mx-1.5">·</span>
                  <span className="inline-block bg-[#fbf5e6] border border-[#c5a059]/45 text-[#0d281e] font-mono font-semibold text-[11px] px-2 py-0.5 rounded-md">
                    {formatFullTimestamp(lastVisitor.visitedAt)} · {formatRelativeTime(lastVisitor.visitedAt)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedVisitorId(
                    selectedVisitorId === lastVisitor.id ? 'all' : lastVisitor.id
                  );
                  setActiveTab('timeline');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedVisitorId === lastVisitor.id
                    ? 'bg-[#0d281e] text-[#dfb76c]'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-800'
                }`}
              >
                {selectedVisitorId === lastVisitor.id ? 'Showing latest visitor' : 'Show their actions'}
              </button>
            </div>
          )}

          {/* TAB 1: ORGANIZED PERIOD-GROUPED ACTIVITY TIMELINE */}
          {activeTab === 'timeline' && (
            <div className="space-y-4">
              {groupedActivities.length === 0 ? (
                <div className="bg-white rounded-xl p-10 text-center border border-stone-200 space-y-2">
                  <History className="w-8 h-8 text-stone-300 mx-auto" />
                  <p className="text-sm font-semibold text-stone-700">No matching activity</p>
                  <p className="text-xs text-stone-500">
                    Adjust your search or filters to view recorded history.
                  </p>
                </div>
              ) : (
                groupedActivities.map((bucket) => {
                  const isCollapsed = Boolean(collapsedBuckets[bucket.key]);
                  const uniqueUsersCount = new Set(bucket.items.map((i) => i.userEmail)).size;

                  return (
                    <section
                      key={bucket.key}
                      className="bg-white rounded-xl border border-stone-200 overflow-hidden"
                    >
                      {/* Highlighted Date / Period Header */}
                      <button
                        type="button"
                        onClick={() => toggleBucket(bucket.key)}
                        className="w-full px-4 py-2.5 bg-[#f7eed8] hover:bg-[#f2e5c5] border-b border-[#c5a059]/45 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          {isCollapsed ? (
                            <ChevronRight className="w-4 h-4 text-[#7a5a0d] shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#7a5a0d] shrink-0" />
                          )}
                          <span className="w-6 h-6 rounded-md bg-[#0d281e] text-[#dfb76c] flex items-center justify-center shrink-0">
                            <Calendar className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-[#071710] font-mono tracking-tight truncate">
                            {bucket.label}
                          </span>
                          {bucket.sublabel && (
                            <span className="text-xs font-semibold text-[#7a5a0d] truncate hidden sm:inline">
                              · {bucket.sublabel}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center space-x-2 text-[11px] font-mono tabular-nums text-[#0d281e] font-semibold shrink-0">
                          <span>
                            {bucket.items.length} {bucket.items.length === 1 ? 'action' : 'actions'}
                          </span>
                          <span className="text-[#c5a059]">·</span>
                          <span>
                            {uniqueUsersCount} {uniqueUsersCount === 1 ? 'user' : 'users'}
                          </span>
                        </div>
                      </button>

                      {/* Clean Columnar Rows */}
                      {!isCollapsed && (
                        <div className="divide-y divide-stone-100">
                          {bucket.items.map((act) => {
                            const visual = getActionVisual(act.actionType);
                            const ActionIcon = visual.icon;
                            const timeCol = formatTimeColumn(act.timestamp);

                            return (
                              <div
                                key={act.id}
                                className="px-4 py-3 hover:bg-stone-50/75 transition-colors grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-4 items-center"
                              >
                                {/* Column 1: Who */}
                                <div className="md:col-span-3 flex items-center space-x-2.5 min-w-0">
                                  <div className="w-7 h-7 rounded-full bg-stone-100 text-[#0d281e] border border-stone-200 flex items-center justify-center font-bold text-[10px] shrink-0">
                                    {getInitials(act.userName)}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-stone-900 truncate">
                                      {act.userName}
                                    </div>
                                    <div className="text-[10.5px] text-stone-500 truncate">
                                      {act.userRole.includes('Super Admin') ? 'Admin' : 'Viewer'}
                                    </div>
                                  </div>
                                </div>

                                {/* Column 2: What Happened */}
                                <div className="md:col-span-6 flex items-start space-x-2.5 min-w-0">
                                  <div
                                    className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${visual.iconBox}`}
                                  >
                                    <ActionIcon className={`w-3.5 h-3.5 ${visual.iconColor}`} />
                                  </div>
                                  <div className="min-w-0 space-y-0.5">
                                    <div className="flex items-baseline flex-wrap gap-x-2">
                                      <span className={`text-[11px] font-semibold ${visual.labelColor}`}>
                                        {visual.label}
                                      </span>
                                      {act.targetEntity && (
                                        <span className="text-[11px] text-stone-500 truncate max-w-[240px]">
                                          · {act.targetEntity}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs font-semibold text-stone-900 leading-snug">
                                      {act.actionTitle}
                                    </p>
                                    <p className="text-[11.5px] text-stone-600 leading-relaxed">
                                      {act.actionDetails}
                                    </p>
                                  </div>
                                </div>

                                {/* Column 3: Highlighted Date & Time */}
                                <div className="md:col-span-3 flex md:justify-end pl-9 md:pl-0">
                                  <div className="bg-[#fbf5e6] border border-[#c5a059]/45 rounded-lg px-2.5 py-1.5 text-left md:text-right font-mono tabular-nums">
                                    <div className="text-[11.5px] font-bold text-[#071710] whitespace-nowrap">
                                      {timeCol.date}
                                    </div>
                                    <div className="text-[10.5px] font-medium text-[#7a5a0d] whitespace-nowrap">
                                      {timeCol.time} · {timeCol.relative}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: ORGANIZED PERIOD-GROUPED VISITORS LOG */}
          {activeTab === 'visitors' && (
            <div className="space-y-4">
              {groupedVisitors.length === 0 ? (
                <div className="bg-white rounded-xl p-10 text-center border border-stone-200 space-y-2">
                  <UserCheck className="w-8 h-8 text-stone-300 mx-auto" />
                  <p className="text-sm font-semibold text-stone-700">No visitor sessions found</p>
                  <p className="text-xs text-stone-500">
                    Try clearing your search filter to see all recorded visits.
                  </p>
                </div>
              ) : (
                groupedVisitors.map((bucket) => {
                  const isCollapsed = Boolean(collapsedBuckets[bucket.key]);

                  return (
                    <section
                      key={bucket.key}
                      className="bg-white rounded-xl border border-stone-200 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleBucket(bucket.key)}
                        className="w-full px-4 py-2.5 bg-[#f7eed8] hover:bg-[#f2e5c5] border-b border-[#c5a059]/45 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          {isCollapsed ? (
                            <ChevronRight className="w-4 h-4 text-[#7a5a0d] shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#7a5a0d] shrink-0" />
                          )}
                          <span className="w-6 h-6 rounded-md bg-[#0d281e] text-[#dfb76c] flex items-center justify-center shrink-0">
                            <Calendar className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-[#071710] font-mono tracking-tight truncate">
                            {bucket.label}
                          </span>
                          {bucket.sublabel && (
                            <span className="text-xs font-semibold text-[#7a5a0d] truncate hidden sm:inline">
                              · {bucket.sublabel}
                            </span>
                          )}
                        </div>

                        <span className="text-[11px] font-mono tabular-nums font-semibold text-[#0d281e] shrink-0">
                          {bucket.items.length} {bucket.items.length === 1 ? 'visit' : 'visits'}
                        </span>
                      </button>

                      {!isCollapsed && (
                        <div className="divide-y divide-stone-100">
                          {bucket.items.map((visitor) => {
                            const visitorActsCount = activities.filter(
                              (a) => a.visitorId === visitor.id || a.userEmail === visitor.userEmail
                            ).length;
                            const timeCol = formatTimeColumn(visitor.visitedAt);

                            return (
                              <div
                                key={visitor.id}
                                className="px-4 py-3 hover:bg-stone-50/75 transition-colors flex flex-wrap items-center justify-between gap-3"
                              >
                                <div className="flex items-center space-x-3 min-w-0">
                                  <div className="w-8 h-8 rounded-full bg-[#0d281e] text-[#dfb76c] flex items-center justify-center font-bold text-xs font-classic shrink-0">
                                    {getInitials(visitor.userName)}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs sm:text-[13px] font-semibold text-stone-900 truncate">
                                      {visitor.userName}
                                    </div>
                                    <div className="text-[11px] text-stone-500 flex items-center flex-wrap gap-x-1.5">
                                      <span className="font-mono truncate">{visitor.userEmail}</span>
                                      <span aria-hidden="true">·</span>
                                      <span>
                                        {visitor.userRole.includes('Super Admin') ? 'Admin' : 'Viewer'}
                                      </span>
                                      {visitor.deviceInfo && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span>{visitor.deviceInfo}</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center space-x-3 shrink-0">
                                  <div className="bg-[#fbf5e6] border border-[#c5a059]/45 rounded-lg px-2.5 py-1 text-right font-mono tabular-nums">
                                    <div className="text-[11.5px] font-bold text-[#071710] whitespace-nowrap">
                                      {timeCol.date}
                                    </div>
                                    <div className="text-[10.5px] font-medium text-[#7a5a0d] whitespace-nowrap">
                                      {timeCol.time} · {visitorActsCount || visitor.actionsCount} actions
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedVisitorId(visitor.id);
                                      setActiveTab('timeline');
                                    }}
                                    className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-xs font-medium text-stone-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    View Actions
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Minimal Footer */}
        <div className="px-5 sm:px-6 py-3 bg-white border-t border-stone-200 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-stone-500 tabular-nums">
            {activeTab === 'timeline'
              ? `${filteredActivities.length} recorded ${filteredActivities.length === 1 ? 'action' : 'actions'}`
              : `${filteredVisitors.length} recorded ${filteredVisitors.length === 1 ? 'visit' : 'visits'}`}
          </span>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => exportActivityLogsToCsv(filteredActivities)}
              className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-stone-50 text-stone-800 border border-stone-200 font-medium text-xs transition-colors cursor-pointer inline-flex items-center space-x-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-stone-600" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-[#0d281e] hover:bg-[#153e2e] text-[#dfb76c] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
