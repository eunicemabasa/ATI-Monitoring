import React, { useMemo } from 'react';
import { TrainingRecord, AuthUser } from '../types';
import { NavTab } from './Sidebar';
import { AtiLogo } from './AtiLogo';
import {
  LayoutDashboard,
  Calendar,
  User,
  Building2,
  Plus,
  ArrowRight,
  Upload,
  LayoutGrid,
} from 'lucide-react';

interface WelcomeViewProps {
  currentUser: AuthUser | null;
  records: TrainingRecord[];
  onSelectTab: (tab: NavTab) => void;
  onOpenAddModal: () => void;
  onOpenImportModal: () => void;
  onOpenExportToSheets?: () => void;
  onSelectCategory?: (category: string) => void;
}

const COMMODITY_CATEGORIES = [
  { name: 'Rice Program', target: 'Rice', barColor: 'bg-amber-600', dotColor: 'bg-amber-500' },
  { name: 'Corn & Cassava', target: 'Corn and Cassava', barColor: 'bg-yellow-600', dotColor: 'bg-yellow-500' },
  { name: 'Livestock & Poultry', target: 'Livestock and Poultry', barColor: 'bg-rose-600', dotColor: 'bg-rose-500' },
  { name: 'High-Value Crops (HVCDP)', target: 'High-Value Crops (HVCDP)', barColor: 'bg-emerald-700', dotColor: 'bg-emerald-600' },
  { name: 'Organic Agriculture', target: 'Organic Agriculture', barColor: 'bg-teal-700', dotColor: 'bg-teal-600' },
  { name: 'Urban & Peri-Urban Agriculture', target: 'Urban and Peri-Urban Agriculture', barColor: 'bg-sky-700', dotColor: 'bg-sky-600' },
];

export const WelcomeView: React.FC<WelcomeViewProps> = ({
  currentUser,
  records,
  onSelectTab,
  onOpenAddModal,
  onOpenImportModal,
  onSelectCategory,
}) => {
  const summary = useMemo(() => {
    const uniqueEmployees = new Set(records.map((r) => r.employeeName)).size;
    const totalHours = records.reduce((sum, r) => sum + (Number(r.durationHours) || 0), 0);
    return {
      totalRecords: records.length,
      uniqueEmployees,
      totalHours,
    };
  }, [records]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, { records: number; hours: number }> = {};
    COMMODITY_CATEGORIES.forEach((c) => {
      counts[c.name] = { records: 0, hours: 0 };
    });

    records.forEach((r) => {
      const cat = (r.category || '').toLowerCase();
      const course = (r.courseTitle || '').toLowerCase();
      const hrs = Number(r.durationHours) || 0;

      if (cat.includes('rice') || course.includes('rice') || course.includes('palay')) {
        counts['Rice Program'].records += 1;
        counts['Rice Program'].hours += hrs;
      } else if (cat.includes('corn') || cat.includes('cassava') || course.includes('corn') || course.includes('maize')) {
        counts['Corn & Cassava'].records += 1;
        counts['Corn & Cassava'].hours += hrs;
      } else if (cat.includes('livestock') || cat.includes('poultry') || course.includes('livestock') || course.includes('swine') || course.includes('poultry')) {
        counts['Livestock & Poultry'].records += 1;
        counts['Livestock & Poultry'].hours += hrs;
      } else if (cat.includes('high-value') || cat.includes('hvcdp') || course.includes('coffee') || course.includes('cacao') || course.includes('gap')) {
        counts['High-Value Crops (HVCDP)'].records += 1;
        counts['High-Value Crops (HVCDP)'].hours += hrs;
      } else if (cat.includes('organic') || course.includes('organic') || course.includes('pgs')) {
        counts['Organic Agriculture'].records += 1;
        counts['Organic Agriculture'].hours += hrs;
      } else if (cat.includes('urban') || course.includes('urban') || course.includes('hydroponic')) {
        counts['Urban & Peri-Urban Agriculture'].records += 1;
        counts['Urban & Peri-Urban Agriculture'].hours += hrs;
      }
    });

    return counts;
  }, [records]);

  const maxCategoryHours = useMemo(() => {
    return Math.max(
      1,
      ...COMMODITY_CATEGORIES.map((c) => categoryCounts[c.name]?.hours || 0)
    );
  }, [categoryCounts]);

  const recentActivities = useMemo(() => {
    return [...records]
      .sort((a, b) => {
        const dateA = a.completionDate || a.startDate || '';
        const dateB = b.completionDate || b.startDate || '';
        return dateB.localeCompare(dateA);
      })
      .slice(0, 5);
  }, [records]);

  const quickLinks = [
    {
      id: 'dashboard',
      title: 'Dashboard',
      subtitle: 'Metrics, years & office compliance',
      icon: LayoutDashboard,
      iconBg: 'bg-emerald-50 text-[#0d281e] border border-emerald-200/80',
      hoverBorder: 'hover:border-emerald-700/50',
      onClick: () => onSelectTab('dashboard'),
    },
    {
      id: 'name',
      title: 'Employees',
      subtitle: `${summary.uniqueEmployees} staff profiles & histories`,
      icon: User,
      iconBg: 'bg-amber-50 text-amber-800 border border-amber-200/80',
      hoverBorder: 'hover:border-amber-600/50',
      onClick: () => onSelectTab('name'),
    },
    {
      id: 'categories',
      title: 'Categories',
      subtitle: '6 agricultural commodity programs',
      icon: LayoutGrid,
      iconBg: 'bg-teal-50 text-teal-800 border border-teal-200/80',
      hoverBorder: 'hover:border-teal-600/50',
      onClick: () => onSelectTab('categories'),
    },
    {
      id: 'date-of-training',
      title: 'By Year',
      subtitle: 'Annual records from 2024 onward',
      icon: Calendar,
      iconBg: 'bg-stone-100 text-stone-800 border border-stone-200',
      hoverBorder: 'hover:border-stone-400',
      onClick: () => onSelectTab('date-of-training'),
    },
  ];

  return (
    <div id="welcome-view-root" className="space-y-6 pb-8">
      {/* 1. Stately ATI Emerald Welcome Hero */}
      <div className="agri-hero-surface rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden">
        <img
          src="/landing-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-luminosity pointer-events-none"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center space-x-4 sm:space-x-5">
            <AtiLogo size="lg" className="shrink-0 hidden sm:inline-flex" />
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#dfb76c]">
                Agricultural Training Institute · Learning &amp; Development
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-classic">
                Mabuhay, {currentUser?.name || 'Administrator'}
              </h2>
              <p className="text-sm text-stone-200/90 max-w-xl">
                Manage employee training records, track hours across offices, and export formatted reports in one place.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-300 font-mono tabular-nums">
                <span>
                  <strong className="text-white">{summary.totalRecords.toLocaleString()}</strong> Records
                </span>
                <span aria-hidden="true" className="text-[#dfb76c]">·</span>
                <span>
                  <strong className="text-white">{summary.uniqueEmployees.toLocaleString()}</strong> Employees
                </span>
                <span aria-hidden="true" className="text-[#dfb76c]">·</span>
                <span>
                  <strong className="text-[#dfb76c]">{summary.totalHours.toLocaleString()}</strong> Total Hours
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              id="welcome-btn-dashboard"
              onClick={() => onSelectTab('dashboard')}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-[#dfb76c] hover:bg-[#e8c680] text-[#071710] font-bold text-xs shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Open Dashboard</span>
            </button>

            {currentUser?.isSuperAdmin && (
              <button
                id="welcome-btn-add-record"
                onClick={onOpenAddModal}
                className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-lg bg-white/12 hover:bg-white/20 text-white border border-white/20 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4 text-[#dfb76c]" />
                <span>Add Record</span>
              </button>
            )}

            {currentUser?.isSuperAdmin && (
              <button
                id="welcome-btn-import"
                onClick={onOpenImportModal}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 rounded-lg bg-transparent hover:bg-white/10 text-stone-200 border border-white/15 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-[#dfb76c]" />
                <span>Import CSV</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Color-Accented Quick Access Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              id={`welcome-card-${item.id}`}
              onClick={item.onClick}
              className={`agri-card ${item.hoverBorder} hover:-translate-y-0.5 rounded-xl p-5 text-left transition-all cursor-pointer group flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between mb-3.5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.iconBg}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-[#0d281e] group-hover:translate-x-0.5 transition-all" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">{item.title}</h3>
                <p className="text-xs text-stone-500 mt-0.5">{item.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Activity & Category Coverage Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Training Activity */}
        <div className="lg:col-span-7 agri-card rounded-xl overflow-hidden">
          <div className="px-5 py-4 bg-[#f4f7f4] border-b border-stone-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#071710]">Recent Training Records</h3>
              <p className="text-[11px] text-stone-500">Latest staff completions and enrollments</p>
            </div>
            <button
              onClick={() => onSelectTab('date-of-training')}
              className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
            >
              View timeline
            </button>
          </div>

          <div className="divide-y divide-stone-100">
            {recentActivities.map((rec) => (
              <div
                key={rec.id}
                onClick={() => onSelectTab('name')}
                className="px-5 py-3.5 hover:bg-[#f8faf7] transition-colors cursor-pointer flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-stone-900 truncate">
                    {rec.courseTitle}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5 truncate">
                    {rec.employeeName} · {rec.department} ·{' '}
                    <span className="font-mono tabular-nums">{rec.completionDate || rec.startDate}</span>
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-mono tabular-nums font-semibold text-[#0d281e] block">
                    {rec.durationHours} hrs
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      rec.status === 'Completed' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {rec.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Training Coverage by Category */}
        <div className="lg:col-span-5 agri-card rounded-xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-5 py-4 bg-[#f4f7f4] border-b border-stone-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#071710]">Commodity Categories</h3>
                <p className="text-[11px] text-stone-500">Training hours distribution</p>
              </div>
              <button
                onClick={() => onSelectTab('categories')}
                className="text-xs font-semibold text-[#0d281e] hover:underline cursor-pointer"
              >
                Browse all
              </button>
            </div>

            <div className="divide-y divide-stone-100">
              {COMMODITY_CATEGORIES.map((cat) => {
                const stats = categoryCounts[cat.name] || { records: 0, hours: 0 };
                const widthPct = Math.max(4, Math.round((stats.hours / maxCategoryHours) * 100));
                return (
                  <button
                    key={cat.name}
                    onClick={() => {
                      if (onSelectCategory) onSelectCategory(cat.target);
                      else onSelectTab('categories');
                    }}
                    className="w-full px-5 py-3 hover:bg-[#f8faf7] transition-colors cursor-pointer text-left space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-medium text-stone-900 truncate">
                        {cat.name}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-stone-600 shrink-0">
                        {stats.records} rec · <strong className="text-[#071710]">{stats.hours} hrs</strong>
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${cat.barColor} transition-all duration-300`}
                        style={{ width: `${stats.hours > 0 ? widthPct : 0}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-5 py-3 bg-[#f4f7f4] border-t border-stone-200 flex items-center justify-between text-xs text-stone-600">
            <span className="inline-flex items-center space-x-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#0d281e]" />
              <span>Explore operating unit hours</span>
            </span>
            <button
              id="welcome-btn-offices"
              onClick={() => onSelectTab('office')}
              className="font-semibold text-[#0d281e] hover:underline cursor-pointer"
            >
              Offices →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
