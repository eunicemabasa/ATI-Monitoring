import React from 'react';
import { AuthUser, CategoryItem, TypeOfLd } from '../types';
import { DEFAULT_COMMODITY_CATEGORIES } from '../utils/storage';
import { AtiLogo } from './AtiLogo';
import {
  LayoutDashboard,
  User,
  Building2,
  GraduationCap,
  Calendar,
  LayoutGrid,
  Upload,
  PlusCircle,
  Plus,
  LogOut,
  Sprout,
  Wheat,
  PanelLeftClose,
  FileSpreadsheet,
  Award,
  ChevronDown,
  ChevronUp,
  Eye,
  History,
} from 'lucide-react';

export type NavTab =
  | 'welcome'
  | 'dashboard'
  | 'name'
  | 'position'
  | 'office'
  | 'training-programs'
  | 'date-of-training'
  | 'type-of-ld'
  | 'categories'
  | 'csv-hub';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  recordCount: number;
  employeeCount: number;
  currentUser: AuthUser | null;
  onOpenImportModal: () => void;
  onOpenExportToSheets?: () => void;
  onOpenVisitorHistory?: () => void;
  onOpenAddModal: () => void;
  onOpenAuthModal: () => void;
  onOpenEditProfile?: () => void;
  onSignOut: () => void;
  isOpen?: boolean;
  onClose?: () => void;
  onToggle?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onNavigateToYear?: (year: string) => void;
  selectedYearForDate?: string;
  onNavigateToCategory?: (category: string) => void;
  selectedCategoryForBrowser?: string;
  categories?: CategoryItem[];
  onNavigateToTypeOfLd?: (type: TypeOfLd, categoryId?: string) => void;
  selectedTypeOfLd?: TypeOfLd;
  selectedCategoryForTypeOfLd?: string;
  onOpenAddCategory?: () => void;
  customYears?: string[];
  removedYears?: string[];
  onOpenAddYear?: () => void;
  onAddYear?: (year: string) => void;
  onNavigateToOffice?: (office: string) => void;
  selectedOfficeName?: string | null;
  onNavigateToProgram?: (query: string) => void;
  selectedProgramQuery?: string;
  onOpenAddPerson?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  currentUser,
  onOpenImportModal,
  onOpenExportToSheets,
  onOpenVisitorHistory,
  onOpenAddModal,
  onOpenAuthModal,
  onOpenEditProfile,
  onSignOut,
  isOpen,
  onClose,
  onToggle,
  isMobileOpen,
  onCloseMobile,
  onNavigateToYear,
  selectedYearForDate,
  onNavigateToCategory,
  selectedCategoryForBrowser,
  categories = [],
  onNavigateToTypeOfLd,
  selectedTypeOfLd = 'Technical',
  selectedCategoryForTypeOfLd = 'all',
  onOpenAddCategory,
  customYears = [],
  removedYears = [],
  onOpenAddYear,
  onAddYear,
}) => {
  const isPanelOpen = isOpen !== undefined ? isOpen : Boolean(isMobileOpen);
  const handleClose = onClose || onCloseMobile || (() => {});
  const handleToggle = onToggle || handleClose;

  // Collapsible states specifically for Type of L&D, Date of Training, and Categories only
  const [isTypeOfLdOpen, setIsTypeOfLdOpen] = React.useState(true);
  const [isDateOfTrainingOpen, setIsDateOfTrainingOpen] = React.useState(true);
  const [isCategoriesOpen, setIsCategoriesOpen] = React.useState(true);

  // Nested Technical expand/collapse inside Type of L&D
  const [isTechnicalExpanded, setIsTechnicalExpanded] = React.useState(true);

  const effectiveCategories =
    categories && categories.length > 0 ? categories : DEFAULT_COMMODITY_CATEGORIES;

  const navItems = [
    {
      id: 'welcome' as NavTab,
      label: 'Welcome Page',
      icon: Wheat,
    },
    {
      id: 'dashboard' as NavTab,
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'name' as NavTab,
      label: 'Names',
      icon: User,
    },
    {
      id: 'type-of-ld' as NavTab,
      label: 'Type of L&D',
      icon: Award,
    },
    {
      id: 'office' as NavTab,
      label: 'Office',
      icon: Building2,
    },
    {
      id: 'training-programs' as NavTab,
      label: 'Training Programs',
      icon: GraduationCap,
    },
    {
      id: 'date-of-training' as NavTab,
      label: 'Date of Training',
      icon: Calendar,
    },
    {
      id: 'categories' as NavTab,
      label: 'Categories',
      icon: LayoutGrid,
    },
    ...(currentUser?.isSuperAdmin
      ? [
          {
            id: 'csv-hub' as NavTab,
            label: 'Universal CSV Hub',
            icon: FileSpreadsheet,
          },
        ]
      : []),
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isPanelOpen && (
        <div
          className="fixed inset-0 bg-stone-950/80 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={handleClose}
        />
      )}

      {/* Sidebar container */}
      <aside
        id="app-sidebar"
        className={`fixed top-0 bottom-0 left-0 z-40 w-68 bg-gradient-to-b from-[#04120a] via-[#071911] to-[#030d07] text-stone-200 border-r border-[#c5a059]/40 flex flex-col transition-transform duration-300 ease-in-out shadow-[6px_0_30px_rgba(0,0,0,0.5),inset_-1px_0_0_rgba(197,160,89,0.18)] overflow-hidden ${
          isPanelOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Tactile Botanical Wallpaper Underlay */}
        <div
          className="absolute inset-0 pointer-events-none z-0 opacity-5 mix-blend-screen bg-cover bg-center"
          style={{
            backgroundImage: `url('/src/assets/images/agri_sidebar_dark_texture_1790213982225.jpg')`,
          }}
          aria-hidden="true"
        />

        {/* Ambient Golden Harvest Halo Glows */}
        <div
          className="absolute -top-12 -left-12 w-44 h-44 bg-[#c5a059]/10 rounded-full blur-2xl pointer-events-none z-0"
          aria-hidden="true"
        />
        <div
          className="absolute bottom-20 -right-12 w-44 h-44 bg-[#dfb76c]/8 rounded-full blur-2xl pointer-events-none z-0"
          aria-hidden="true"
        />

        {/* Content Container */}
        <div className="relative z-10 flex flex-col h-full">
          {/* Brand Logo Header */}
          <div className="h-16 px-3.5 border-b border-[#c5a059]/25 flex items-center justify-between bg-[#041009]/80 backdrop-blur-sm">
            <div className="flex items-center space-x-2.5 min-w-0">
              <AtiLogo size="md" className="shadow-md shadow-black/60 ring-1 ring-[#c5a059]/35 shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-white text-sm tracking-tight font-classic truncate">
                    ATI • L&D Monitoring
                  </span>
                  <img
                    src="/src/assets/images/agri_gold_crest_1790213687656.jpg"
                    alt="DA Crest"
                    className="w-4 h-4 rounded-full border border-[#dfb76c] shrink-0 object-cover shadow-xs"
                  />
                </div>
                <p className="text-[10px] font-semibold text-[#dfb76c] tracking-wider uppercase font-mono truncate">
                  ATI • Department of Agriculture
                </p>
              </div>
            </div>

            {/* Dedicated Hide Side Panel Button */}
            <button
              id="sidebar-hide-button"
              onClick={handleToggle}
              className="p-1.5 rounded-lg text-stone-400 hover:text-[#dfb76c] hover:bg-[#0c2319] border border-transparent hover:border-[#c5a059]/40 transition-all cursor-pointer shrink-0"
              title="Hide Side Panel"
              aria-label="Hide Side Panel"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* Gilded Accent Hairline Divider */}
          <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#c5a059]/50 to-transparent" />

          {/* Action Quick Launch Button (Super Admin Only) or Viewer Status */}
          <div className="px-3.5 pt-3.5 pb-1.5">
            {currentUser?.isSuperAdmin ? (
              <button
                id="sidebar-new-record-btn"
                onClick={() => {
                  onOpenAddModal();
                  if (window.innerWidth < 1024) handleClose();
                }}
                className="w-full flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#0d2a1e] via-[#143a2a] to-[#0e2d20] hover:from-[#133d2c] hover:to-[#1b4d37] text-[#fbf6ea] border border-[#c5a059]/55 hover:border-[#dfb76c] font-semibold text-xs shadow-[0_4px_16px_rgba(7,23,16,0.45),inset_0_1px_0_rgba(223,183,108,0.2)] transition-all cursor-pointer group hover:scale-[1.01]"
              >
                <PlusCircle className="w-4 h-4 text-[#dfb76c] group-hover:rotate-90 transition-transform duration-300" />
                <span className="font-classic tracking-wide text-white">New Training Record</span>
              </button>
            ) : (
              <div
                id="sidebar-viewing-mode-badge"
                className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-xl bg-[#081e13]/90 border border-sky-400/30 text-sky-200 text-xs shadow-xs"
                title="Your standard account has viewing-only privileges. Edits are restricted to HR Super Admin."
              >
                <Eye className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="font-semibold text-[11px] text-sky-100">Viewing-Only Mode</span>
              </div>
            )}
          </div>

          {/* Main Navigation */}
          <div className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
            <div className="px-3 pt-1 pb-1 flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#c5a059] uppercase tracking-widest font-mono">
                Navigation
              </span>
              <span className="text-[9px] text-[#c5a059]/60 font-mono">DA-ATI</span>
            </div>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              const isCollapsibleSpecial =
                item.id === 'type-of-ld' ||
                item.id === 'date-of-training' ||
                item.id === 'categories';

              // For the 3 specific items: render collapsible toggle chevron
              // For all other buttons: render completely standard button without changing anything
              return (
                <div key={item.id} className="space-y-0.5">
                  {/* Navigation Button */}
                  <div
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all cursor-pointer group border ${
                      isActive
                        ? 'bg-gradient-to-r from-[#123826] to-[#0c281b] text-white font-semibold border-[#c5a059]/60 shadow-[0_2px_10px_rgba(0,0,0,0.35)] border-l-[3px] border-l-[#dfb76c]'
                        : 'text-stone-300 hover:text-white bg-[#06150f]/30 hover:bg-[#0c2419]/70 border-transparent hover:border-[#c5a059]/25'
                    }`}
                    onClick={() => {
                      onSelectTab(item.id);
                      if (item.id === 'type-of-ld') setIsTypeOfLdOpen(true);
                      if (item.id === 'date-of-training') setIsDateOfTrainingOpen(true);
                      if (item.id === 'categories') setIsCategoriesOpen(true);
                      if (window.innerWidth < 1024) handleClose();
                    }}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 transition-transform group-hover:scale-105 shrink-0 ${
                          isActive ? 'text-[#dfb76c]' : 'text-stone-400 group-hover:text-[#dfb76c]'
                        }`}
                      />
                      <span className="font-classic tracking-wide truncate">{item.label}</span>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0">
                      {isActive && <Sprout className="w-3.5 h-3.5 text-[#dfb76c] shrink-0" />}

                      {/* Chevron toggle ONLY on the 3 specific buttons requested by the user */}
                      {isCollapsibleSpecial && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item.id === 'type-of-ld') setIsTypeOfLdOpen((prev) => !prev);
                            if (item.id === 'date-of-training')
                              setIsDateOfTrainingOpen((prev) => !prev);
                            if (item.id === 'categories') setIsCategoriesOpen((prev) => !prev);
                          }}
                          className={`p-0.5 rounded-md transition-colors cursor-pointer ${
                            isActive
                              ? 'text-[#dfb76c] hover:bg-black/20'
                              : 'text-stone-400 hover:text-[#dfb76c]'
                          }`}
                          title={
                            item.id === 'type-of-ld'
                              ? isTypeOfLdOpen
                                ? 'Collapse Type of L&D'
                                : 'Expand Type of L&D'
                              : item.id === 'date-of-training'
                              ? isDateOfTrainingOpen
                                ? 'Collapse Date of Training'
                                : 'Expand Date of Training'
                              : isCategoriesOpen
                              ? 'Collapse Categories'
                              : 'Expand Categories'
                          }
                        >
                          {(item.id === 'type-of-ld' && isTypeOfLdOpen) ||
                          (item.id === 'date-of-training' && isDateOfTrainingOpen) ||
                          (item.id === 'categories' && isCategoriesOpen) ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* ================================================================= */}
                  {/* Collapsible Sub-items for Type of L&D */}
                  {/* ================================================================= */}
                  {item.id === 'type-of-ld' && isTypeOfLdOpen && (
                    <div className="pl-4 pr-2 py-1.5 space-y-1 bg-[#05140e]/60 rounded-xl mx-1 my-0.5 border border-[#c5a059]/15 animate-in fade-in duration-150">
                      {/* Foundational */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onNavigateToTypeOfLd) onNavigateToTypeOfLd('Foundational');
                          else onSelectTab('type-of-ld');
                          if (window.innerWidth < 1024) handleClose();
                        }}
                        className={`w-full px-2.5 py-1 rounded-md text-[11px] font-classic transition-all cursor-pointer flex items-center justify-between ${
                          currentTab === 'type-of-ld' && selectedTypeOfLd === 'Foundational'
                            ? 'bg-gradient-to-r from-[#c5a059] to-[#dfb76c] text-[#071710] font-bold shadow-xs'
                            : 'bg-[#0b2419] hover:bg-[#133c2a] text-stone-300 hover:text-[#dfb76c] border border-[#c5a059]/20'
                        }`}
                      >
                        <span>Foundational</span>
                      </button>

                      {/* Technical with expandable programs */}
                      <div>
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsTechnicalExpanded((prev) => !prev);
                            if (onNavigateToTypeOfLd) onNavigateToTypeOfLd('Technical');
                            else onSelectTab('type-of-ld');
                          }}
                          className={`w-full px-2.5 py-1 rounded-md text-[11px] font-classic transition-all cursor-pointer flex items-center justify-between ${
                            currentTab === 'type-of-ld' && selectedTypeOfLd === 'Technical'
                              ? 'bg-gradient-to-r from-[#c5a059] to-[#dfb76c] text-[#071710] font-bold shadow-xs'
                              : 'bg-[#0b2419] hover:bg-[#133c2a] text-stone-300 hover:text-[#dfb76c] border border-[#c5a059]/20'
                          }`}
                        >
                          <span>Technical</span>
                          <div className="flex items-center space-x-1">
                            <span className="text-[9.5px] opacity-80 font-mono">
                              ({effectiveCategories.filter((c) => (c.typeOfLd || 'Technical') === 'Technical').length})
                            </span>
                            {isTechnicalExpanded ? (
                              <ChevronUp className="w-3 h-3 text-current" />
                            ) : (
                              <ChevronDown className="w-3 h-3 text-current" />
                            )}
                          </div>
                        </div>

                        {/* Expanded Technical Categories */}
                        {isTechnicalExpanded && (
                          <div className="pl-2 pt-1 pb-1 space-y-1 border-l-2 border-[#c5a059]/35 ml-2.5 mt-1">
                            {effectiveCategories
                              .filter((c) => (c.typeOfLd || 'Technical') === 'Technical')
                              .map((cat) => {
                                const isCatSelected =
                                  currentTab === 'type-of-ld' &&
                                  selectedTypeOfLd === 'Technical' &&
                                  (selectedCategoryForTypeOfLd === cat.name ||
                                    selectedCategoryForTypeOfLd === cat.id);
                                return (
                                  <button
                                    key={cat.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (onNavigateToTypeOfLd) {
                                        onNavigateToTypeOfLd('Technical', cat.name);
                                      } else {
                                        onSelectTab('type-of-ld');
                                      }
                                      if (window.innerWidth < 1024) handleClose();
                                    }}
                                    className={`w-full text-left px-2 py-0.5 rounded text-[10px] transition-all truncate cursor-pointer block ${
                                      isCatSelected
                                        ? 'bg-[#dfb76c] text-[#071710] font-bold'
                                        : 'text-stone-300 hover:text-white hover:bg-[#133c2a]'
                                    }`}
                                    title={cat.name}
                                  >
                                    • {cat.name}
                                  </button>
                                );
                              })}

                            {/* Add Category button (Super Admin Only) */}
                            {currentUser?.isSuperAdmin && onOpenAddCategory && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenAddCategory();
                                  if (window.innerWidth < 1024) handleClose();
                                }}
                                className="w-full text-left px-2 py-0.5 rounded text-[10px] font-bold text-[#dfb76c] hover:bg-[#133c2a] border border-dashed border-[#c5a059]/40 hover:border-[#dfb76c] cursor-pointer flex items-center space-x-1 mt-1"
                                title="Add a new category"
                              >
                                <Plus className="w-2.5 h-2.5" />
                                <span>Add Category</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Leadership */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onNavigateToTypeOfLd) onNavigateToTypeOfLd('Leadership');
                          else onSelectTab('type-of-ld');
                          if (window.innerWidth < 1024) handleClose();
                        }}
                        className={`w-full px-2.5 py-1 rounded-md text-[11px] font-classic transition-all cursor-pointer flex items-center justify-between ${
                          currentTab === 'type-of-ld' && selectedTypeOfLd === 'Leadership'
                            ? 'bg-gradient-to-r from-[#c5a059] to-[#dfb76c] text-[#071710] font-bold shadow-xs'
                            : 'bg-[#0b2419] hover:bg-[#133c2a] text-stone-300 hover:text-[#dfb76c] border border-[#c5a059]/20'
                        }`}
                      >
                        <span>Leadership</span>
                      </button>
                    </div>
                  )}

                  {/* ================================================================= */}
                  {/* Collapsible Sub-buttons for Date of Training */}
                  {/* ================================================================= */}
                  {item.id === 'date-of-training' && isDateOfTrainingOpen && (
                    <div className="pl-6 pr-2 py-1 flex items-center space-x-1.5 flex-wrap gap-1 bg-[#05140e]/60 rounded-lg mx-1 my-0.5 border border-[#c5a059]/15 animate-in fade-in duration-150">
                      {Array.from(
                        new Set([
                          '2024',
                          '2025',
                          '2026',
                          ...customYears.filter((yr) => !removedYears.includes(yr)),
                        ])
                      )
                        .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
                        .map((yr) => {
                          const isSelectedYr =
                            currentTab === 'date-of-training' && selectedYearForDate === yr;
                          return (
                            <button
                              key={yr}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onNavigateToYear) {
                                  onNavigateToYear(yr);
                                } else {
                                  onSelectTab('date-of-training');
                                }
                                if (window.innerWidth < 1024) handleClose();
                              }}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition-all cursor-pointer ${
                                isSelectedYr
                                  ? 'bg-gradient-to-r from-[#c5a059] to-[#dfb76c] text-[#071710] shadow-xs'
                                  : 'bg-[#0b2419] hover:bg-[#133c2a] text-[#dfb76c] border border-[#c5a059]/30 hover:border-[#dfb76c]'
                              }`}
                              title={`View Year ${yr} Data`}
                            >
                              {yr}
                            </button>
                          );
                        })}
                      {currentUser?.isSuperAdmin && onOpenAddYear && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenAddYear();
                            if (window.innerWidth < 1024) handleClose();
                          }}
                          className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#0b2419] hover:bg-[#133c2a] text-[#dfb76c] border border-dashed border-[#c5a059]/40 hover:border-[#dfb76c] cursor-pointer inline-flex items-center gap-0.5"
                          title="Add a new monitoring year"
                        >
                          <Plus className="w-2.5 h-2.5 text-[#dfb76c]" />
                          <span>Year</span>
                        </button>
                      )}
                      {currentUser?.isSuperAdmin && !Array.from(new Set(['2024', '2025', '2026', ...customYears.filter((yr) => !removedYears.includes(yr))])).includes('2027') && onAddYear && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddYear('2027');
                            if (window.innerWidth < 1024) handleClose();
                          }}
                          className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#0b2419] hover:bg-[#133c2a] text-[#dfb76c] border border-[#c5a059]/40 hover:border-[#dfb76c] cursor-pointer inline-flex items-center gap-0.5"
                          title="Include Calendar Year 2027"
                        >
                          <Plus className="w-2.5 h-2.5 text-[#dfb76c]" />
                          <span>2027</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* ================================================================= */}
                  {/* Collapsible Sub-buttons for Categories */}
                  {/* ================================================================= */}
                  {item.id === 'categories' && isCategoriesOpen && (
                    <div className="pl-5 pr-2 py-1.5 flex items-center space-x-1 flex-wrap gap-1 bg-[#05140e]/60 rounded-lg mx-1 my-0.5 border border-[#c5a059]/15 animate-in fade-in duration-150">
                      {[
                        { label: 'Rice', id: 'Rice' },
                        { label: 'Corn', id: 'Corn and Cassava' },
                        { label: 'Livestock', id: 'Livestock and Poultry' },
                        { label: 'HVCDP', id: 'High-Value Crops (HVCDP)' },
                        { label: 'Organic', id: 'Organic Agriculture' },
                        { label: 'Urban', id: 'Urban and Peri-Urban Agriculture' },
                      ].map((cat) => {
                        const isSelectedCat =
                          currentTab === 'categories' && selectedCategoryForBrowser === cat.id;
                        return (
                          <button
                            key={cat.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onNavigateToCategory) {
                                onNavigateToCategory(cat.id);
                              } else {
                                onSelectTab('categories');
                              }
                              if (window.innerWidth < 1024) handleClose();
                            }}
                            className={`px-2 py-0.5 rounded-md text-[9.5px] transition-all cursor-pointer ${
                              isSelectedCat
                                ? 'bg-gradient-to-r from-[#c5a059] to-[#dfb76c] text-[#071710] font-bold shadow-xs'
                                : 'bg-[#0b2419] hover:bg-[#133c2a] text-stone-300 hover:text-[#dfb76c] border border-[#c5a059]/25'
                            }`}
                            title={`View ${cat.label} Program`}
                          >
                            {cat.label}
                          </button>
                        );
                      })}

                      {currentUser?.isSuperAdmin && onOpenAddCategory && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenAddCategory();
                            if (window.innerWidth < 1024) handleClose();
                          }}
                          className="px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-[#0b2419] hover:bg-[#133c2a] text-[#dfb76c] border border-dashed border-[#c5a059]/40 hover:border-[#dfb76c] cursor-pointer inline-flex items-center gap-0.5"
                          title="Add a new category"
                        >
                          <Plus className="w-2 h-2 text-[#dfb76c]" />
                          <span>Add</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Gilded Accent Hairline Divider */}
          <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#c5a059]/40 to-transparent" />

          {/* Bottom Section: Import CSV & Profile */}
          <div className="p-3 bg-[#041009]/90 backdrop-blur-md space-y-1.5 border-t border-[#c5a059]/25">
            {/* Last Visitor & Activity History */}
            {onOpenVisitorHistory && (
              <button
                id="sidebar-visitor-history-btn"
                onClick={() => {
                  onOpenVisitorHistory();
                  if (window.innerWidth < 1024) handleClose();
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-stone-200 hover:text-white bg-[#092216] hover:bg-[#113824] border border-[#c5a059]/40 hover:border-[#dfb76c] transition-all cursor-pointer group"
                title="View last visitor to the platform and see the history of what they did"
              >
                <div className="flex items-center space-x-2.5">
                  <History className="w-4 h-4 text-[#dfb76c] group-hover:rotate-[-30deg] transition-transform" />
                  <span className="font-classic">Last Visitor & Activity</span>
                </div>
                <span className="text-[10px] text-[#dfb76c] border border-[#c5a059]/40 bg-[#04120a] px-1.5 py-0.5 rounded font-mono font-semibold">
                  Audit
                </span>
              </button>
            )}

            {/* Export to Sheets */}
            {onOpenExportToSheets && (
              <button
                id="sidebar-export-sheets-btn"
                onClick={() => {
                  onOpenExportToSheets();
                  if (window.innerWidth < 1024) handleClose();
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-stone-200 hover:text-white bg-[#0a281a] hover:bg-[#123e2a] border border-[#c5a059]/40 hover:border-[#dfb76c] transition-all cursor-pointer group"
              >
                <div className="flex items-center space-x-2.5">
                  <FileSpreadsheet className="w-4 h-4 text-[#dfb76c] group-hover:-translate-y-0.5 transition-transform" />
                  <span className="font-classic">Export Categories & Names</span>
                </div>
                <span className="text-[10px] text-emerald-300 border border-emerald-500/40 bg-[#04120a] px-1.5 py-0.5 rounded font-mono font-semibold">
                  .xlsx
                </span>
              </button>
            )}

            {/* Import CSV (Super Admin Only) */}
            {currentUser?.isSuperAdmin && (
              <button
                id="sidebar-import-csv-btn"
                onClick={() => {
                  onOpenImportModal();
                  if (window.innerWidth < 1024) handleClose();
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-stone-300 hover:text-white bg-[#081f14] hover:bg-[#103322] border border-[#c5a059]/30 hover:border-[#dfb76c] transition-all cursor-pointer group"
              >
                <div className="flex items-center space-x-2.5">
                  <Upload className="w-4 h-4 text-[#dfb76c] group-hover:-translate-y-0.5 transition-transform" />
                  <span className="font-classic">Import CSV</span>
                </div>
                <span className="text-[10px] text-[#dfb76c] border border-[#c5a059]/35 bg-[#041009] px-1.5 py-0.5 rounded font-mono">
                  .csv
                </span>
              </button>
            )}

            {/* Profile & Log out Card */}
            {currentUser ? (
              <div className="pt-2 border-t border-[#c5a059]/20 space-y-2">
                <div
                  className={`flex items-center space-x-2.5 p-1.5 rounded-xl bg-[#081e13]/80 border border-[#c5a059]/25 transition-all ${
                    currentUser.isSuperAdmin
                      ? 'hover:bg-[#0e2c1d] hover:border-[#c5a059]/60 cursor-pointer'
                      : 'cursor-default'
                  }`}
                  onClick={currentUser.isSuperAdmin ? (onOpenEditProfile || onOpenAuthModal) : undefined}
                  title={currentUser.isSuperAdmin ? 'Click to edit profile' : 'View-only visitor account'}
                >
                  <div className="relative shrink-0">
                    {currentUser.avatarUrl ? (
                      <img
                        src={currentUser.avatarUrl}
                        alt={currentUser.name}
                        className="w-8 h-8 rounded-full object-cover border border-[#c5a059]/80 shadow-xs"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0d281e] to-[#143a2c] text-[#dfb76c] border border-[#c5a059]/80 flex items-center justify-center text-xs font-bold font-classic shadow-xs">
                        {(currentUser.name || 'User')
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                    )}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-[#041009]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-white truncate font-classic">{currentUser.name}</p>
                  </div>
                </div>

                {/* Dedicated Sign Out Button */}
                <button
                  id="sidebar-signout-btn"
                  onClick={onSignOut}
                  title="Sign out of system"
                  className="w-full flex items-center justify-center space-x-2 py-1.5 px-3 rounded-xl bg-rose-950/30 hover:bg-rose-950/60 text-rose-300 hover:text-white border border-rose-800/40 hover:border-rose-600 text-[11px] font-semibold transition-all cursor-pointer shadow-xs"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-400" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="pt-2 border-t border-[#c5a059]/20">
                <button
                  id="sidebar-google-signin-btn"
                  onClick={onOpenAuthModal}
                  className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-xl bg-gradient-to-r from-[#c5a059] to-[#dfb76c] text-[#071710] font-bold text-xs shadow-md transition-all cursor-pointer border border-[#f7e4b5]"
                >
                  <span>Sign in with Google</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
