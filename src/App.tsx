import React, { useState, useEffect, useCallback, useRef } from 'react';
import { TrainingRecord, FilterState, AuthUser, TrainingStatus, Person, CategoryItem, TypeOfLd, VisitorLog, ActivityLog, ActivityActionType } from './types';
import {
  loadTrainingRecords,
  saveTrainingRecords,
  resetTrainingRecordsToDefault,
  loadAuthUser,
  saveAuthUser,
  loadPersons,
  savePersons,
  loadCustomYears,
  saveCustomYears,
  loadRemovedYears,
  saveRemovedYears,
  loadCategoryItems,
  saveCategoryItems,
  DEFAULT_COMMODITY_CATEGORIES,
  LEGACY_MOCK_POSITIONS,
  extractPersonsFromRecords,
} from './utils/storage';
import {
  loadVisitorLogs,
  loadActivityLogs,
  recordVisitorSession,
  recordUserActivity,
  syncLogsWithFirestore,
} from './utils/visitorTracker';
import { exportRecordsToCsv } from './utils/csv';
import { isSuperAdminEmail, getUserRoleInfo } from './utils/auth';
import { Sidebar, NavTab } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { DashboardOverview } from './components/DashboardOverview';
import { NameView } from './components/NameView';
import { PositionView } from './components/PositionView';
import { OfficeView } from './components/OfficeView';
import { TrainingProgramsView } from './components/TrainingProgramsView';
import { DateOfTrainingView } from './components/DateOfTrainingView';
import { TypeOfLdView } from './components/TypeOfLdView';
import { CategoryBrowser } from './components/CategoryBrowser';
import { UniversalCsvHubView } from './components/UniversalCsvHubView';
import { ImportCsvModal } from './components/ImportCsvModal';
import { ExportToSheetsModal } from './components/ExportToSheetsModal';
import { RecordFormModal } from './components/RecordFormModal';
import { RecordDetailModal } from './components/RecordDetailModal';
import { GoogleSignInModal } from './components/GoogleSignInModal';
import { AddYearModal } from './components/AddYearModal';
import { CategoryFormModal } from './components/CategoryFormModal';
import { PersonFormModal } from './components/PersonFormModal';
import { UserProfileModal } from './components/UserProfileModal';
import { VisitorHistoryModal } from './components/VisitorHistoryModal';
import { LandingLoginPage } from './components/LandingLoginPage';
import { WelcomeView } from './components/WelcomeView';
import { VisitorPortalView } from './components/VisitorPortalView';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import {
  auth,
  saveRecordToFirestore,
  syncAllRecordsToFirestore,
  replaceAllRecordsInFirestore,
  deleteRecordFromFirestore,
  savePersonToFirestore,
  syncAllPersonsToFirestore,
  replaceAllPersonsInFirestore,
  deletePersonFromFirestore,
  saveCategoryToFirestore,
  syncAllCategoriesToFirestore,
  deleteCategoryFromFirestore,
  saveUserProfileToFirestore,
  saveMonitoringYearsToFirestore,
  subscribeToTrainingRecords,
  subscribeToPersons,
  subscribeToCategories,
  subscribeToMonitoringYears,
  signOutFromFirebase,
  onAuthStateChange,
  checkGoogleRedirectResult,
  formatGoogleAuthError,
} from './lib/firebase';

export default function App() {
  const [records, setRecords] = useState<TrainingRecord[]>(() => loadTrainingRecords());
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => loadAuthUser());
  const isSuperAdmin = Boolean(currentUser && isSuperAdminEmail(currentUser.email));
  const [currentTab, setCurrentTab] = useState<NavTab>('welcome');
  const [selectedYearForDate, setSelectedYearForDate] = useState<string>('all');
  const [selectedCategoryForBrowser, setSelectedCategoryForBrowser] = useState<string>('Rice');

  // Visitor & Audit History State
  const [visitors, setVisitors] = useState<VisitorLog[]>(() => loadVisitorLogs());
  const [activities, setActivities] = useState<ActivityLog[]>(() => loadActivityLogs());
  const [isVisitorHistoryOpen, setIsVisitorHistoryOpen] = useState(false);

  // Identify Last / Most Recent Visitor
  const lastVisitor = visitors && visitors.length > 0 ? visitors[0] : null;

  // Centralized action logger
  const logAction = useCallback(
    (action: {
      actionType: ActivityActionType;
      actionTitle: string;
      actionDetails: string;
      targetEntity?: string;
    }) => {
      const newAct = recordUserActivity(currentUser, action);
      setActivities((prev) => [newAct, ...prev]);
      setVisitors(loadVisitorLogs());
    },
    [currentUser]
  );

  const handleSelectTab = useCallback(
    (tab: NavTab) => {
      setCurrentTab(tab);
      const tabNames: Record<NavTab, string> = {
        welcome: 'Welcome Page',
        dashboard: 'Dashboard Overview',
        name: 'Names Directory',
        position: 'Records by Position',
        office: 'Records by Office',
        'training-programs': 'Training Programs View',
        'date-of-training': 'Date of Training View',
        'type-of-ld': 'Type of L&D View',
        categories: 'Categories Browser',
        'csv-hub': 'Universal CSV Hub',
      };
      logAction({
        actionType: 'navigation',
        actionTitle: `Viewed ${tabNames[tab] || tab}`,
        actionDetails: `Navigated to ${tabNames[tab] || tab} section on portal.`,
        targetEntity: tabNames[tab] || tab,
      });
    },
    [logAction]
  );

  const handleNavigateToYear = (year: string) => {
    setSelectedYearForDate(year);
    handleSelectTab('date-of-training');
    logAction({
      actionType: 'search_filter',
      actionTitle: `Filtered Records by Year ${year}`,
      actionDetails: `Loaded training records for calendar year ${year}.`,
      targetEntity: `Year ${year}`,
    });
  };

  const handleNavigateToCategory = (cat: string) => {
    let targetCat = cat;
    const lower = cat.toLowerCase();
    if (lower.includes('rice')) targetCat = 'Rice';
    else if (lower.includes('corn') || lower.includes('cassava')) targetCat = 'Corn and Cassava';
    else if (lower.includes('livestock') || lower.includes('poultry')) targetCat = 'Livestock and Poultry';
    else if (lower.includes('high-value') || lower.includes('hvcdp')) targetCat = 'High-Value Crops (HVCDP)';
    else if (lower.includes('organic')) targetCat = 'Organic Agriculture';
    else if (lower.includes('urban') || lower.includes('peri-urban')) targetCat = 'Urban and Peri-Urban Agriculture';

    setSelectedCategoryForBrowser(targetCat);
    handleSelectTab('categories');
    logAction({
      actionType: 'search_filter',
      actionTitle: `Viewed Category "${targetCat}"`,
      actionDetails: `Explored courses and participants under ${targetCat}.`,
      targetEntity: targetCat,
    });
  };

  // Type of L&D State and Categories
  const [categories, setCategories] = useState<CategoryItem[]>(() => loadCategoryItems());
  const [selectedTypeOfLd, setSelectedTypeOfLd] = useState<TypeOfLd>('Technical');
  const [selectedCategoryForTypeOfLd, setSelectedCategoryForTypeOfLd] = useState<string>('all');
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [defaultTypeOfLdForRecord, setDefaultTypeOfLdForRecord] = useState<TypeOfLd | undefined>(undefined);
  const [defaultCategoryForRecord, setDefaultCategoryForRecord] = useState<string | undefined>(undefined);

  const handleNavigateToTypeOfLd = (type: TypeOfLd, categoryId?: string) => {
    setSelectedTypeOfLd(type);
    setSelectedCategoryForTypeOfLd(categoryId || 'all');
    handleSelectTab('type-of-ld');
    logAction({
      actionType: 'navigation',
      actionTitle: `Viewed Type of L&D (${type}${categoryId && categoryId !== 'all' ? ` - ${categoryId}` : ''})`,
      actionDetails: `Examined curriculum under ${type} learning and development track.`,
      targetEntity: type,
    });
  };

  const handleSaveCategory = (category: CategoryItem) => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Only HR Super Admins (eunice.mabasa@neu.edu.ph, c.nino.ati.da@gmail.com, h.ambrosio.ati.da@gmail.com) can modify categories.', 'error');
      return;
    }
    setCategories((prev) => {
      const idx = prev.findIndex(
        (c) => c.id === category.id || c.name.toLowerCase() === category.name.toLowerCase()
      );
      let next: CategoryItem[];
      if (idx >= 0) {
        next = [...prev];
        next[idx] = category;
        showToast(`Category "${category.name}" updated.`, 'success');
        logAction({
          actionType: 'manage_category',
          actionTitle: `Updated Category "${category.name}"`,
          actionDetails: `Modified ${category.name} settings (L&D Type: ${category.typeOfLd || 'Technical'}).`,
          targetEntity: category.name,
        });
      } else {
        next = [...prev, category];
        showToast(`Added new category "${category.name}".`, 'success');
        logAction({
          actionType: 'manage_category',
          actionTitle: `Created New Category "${category.name}"`,
          actionDetails: `Added new commodity category to curriculum (L&D Type: ${category.typeOfLd || 'Technical'}).`,
          targetEntity: category.name,
        });
      }
      saveCategoryItems(next);
      return next;
    });
    saveCategoryToFirestore(category).catch((e) => {
      console.warn('Save category Firestore:', e);
      showToast('Saved locally, but failed to sync category to cloud database. Please verify sign-in.', 'error');
    });
  };

  const handleDeleteCategory = (categoryId: string) => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Only HR Super Admins (eunice.mabasa@neu.edu.ph, c.nino.ati.da@gmail.com, h.ambrosio.ati.da@gmail.com) can delete categories.', 'error');
      return;
    }
    setCategories((prev) => {
      const cat = prev.find((c) => c.id === categoryId);
      const next = prev.filter((c) => c.id !== categoryId);
      saveCategoryItems(next);
      showToast(`Category "${cat?.name || categoryId}" deleted.`, 'info');
      logAction({
        actionType: 'manage_category',
        actionTitle: `Deleted Category "${cat?.name || categoryId}"`,
        actionDetails: `Removed category classification from system.`,
        targetEntity: cat?.name || categoryId,
      });
      return next;
    });
    deleteCategoryFromFirestore(categoryId).catch((e) => {
      console.warn('Delete category Firestore:', e);
      showToast('Failed to delete category from cloud database.', 'error');
    });
    if (selectedCategoryForTypeOfLd === categoryId) {
      setSelectedCategoryForTypeOfLd('all');
    }
  };

  const handleOpenAddRecordForType = (type?: TypeOfLd, category?: string) => {
    if (!isSuperAdmin) return;
    setEditingRecord(null);
    setDefaultTypeOfLdForRecord(type || 'Technical');
    setDefaultCategoryForRecord(category && category !== 'all' ? category : undefined);
    setIsRecordFormOpen(true);
  };

  // Office & Training Program Navigation State
  const [selectedOfficeName, setSelectedOfficeName] = useState<string | null>(null);
  const [trainingProgramSearch, setTrainingProgramSearch] = useState<string>('');
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);

  const handleNavigateToOffice = (office: string) => {
    setSelectedOfficeName(office === 'all' ? null : office);
    setCurrentTab('office');
  };

  const handleNavigateToProgram = (query: string) => {
    setTrainingProgramSearch(query);
    setCurrentTab('training-programs');
  };

  const [filters, setFilters] = useState<FilterState>({
    search: '',
    status: 'all',
    department: 'all',
    category: 'all',
    deliveryMode: 'all',
    isMandatory: 'all',
    dateRange: 'all',
  });

  // Modal and drawer states
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('ld_sidebar_open');
      if (stored !== null) {
        return stored === 'true';
      }
      return window.innerWidth >= 1024;
    }
    return true;
  });

  const handleToggleSidebar = () => {
    setIsSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ld_sidebar_open', String(next));
      } catch {}
      return next;
    });
  };

  const handleCloseSidebar = () => {
    setIsSidebarOpen(false);
    try {
      localStorage.setItem('ld_sidebar_open', 'false');
    } catch {}
  };

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExportToSheetsOpen, setIsExportToSheetsOpen] = useState(false);
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TrainingRecord | null>(null);
  const [viewingRecord, setViewingRecord] = useState<TrainingRecord | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [persons, setPersons] = useState<Person[]>(() => loadPersons());

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type: 'success' | 'info' | 'error';
  } | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  // Custom Monitoring Years (persisted: 2024-2026 base years, plus any user-added years like 2027)
  const [customYears, setCustomYears] = useState<string[]>(() => loadCustomYears());
  const [removedYears, setRemovedYears] = useState<string[]>(() => loadRemovedYears());
  const [isAddYearModalOpen, setIsAddYearModalOpen] = useState(false);

  const handleAddYear = useCallback((year: string) => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Only HR Super Admins (eunice.mabasa@neu.edu.ph, c.nino.ati.da@gmail.com, h.ambrosio.ati.da@gmail.com) can manage monitoring years.', 'error');
      return;
    }
    const nextRemoved = removedYears.filter((y) => y !== year);
    const nextCustom = customYears.includes(year) ? customYears : [...customYears, year].sort();

    setRemovedYears(nextRemoved);
    saveRemovedYears(nextRemoved);
    setCustomYears(nextCustom);
    saveCustomYears(nextCustom);

    saveMonitoringYearsToFirestore(nextCustom, nextRemoved).catch((e) =>
      console.warn('Sync monitoring years Firestore:', e)
    );

    setSelectedYearForDate(year);
    showToast(`Calendar Year ${year} added to monitoring!`, 'success');
    logAction({
      actionType: 'manage_year',
      actionTitle: `Added Monitoring Year ${year}`,
      actionDetails: `Included Calendar Year ${year} into active training records benchmarks.`,
      targetEntity: `Year ${year}`,
    });
  }, [isSuperAdmin, customYears, removedYears, showToast, logAction]);

  const handleRemoveYear = useCallback((year: string) => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Only HR Super Admins (eunice.mabasa@neu.edu.ph, c.nino.ati.da@gmail.com, h.ambrosio.ati.da@gmail.com) can manage monitoring years.', 'error');
      return;
    }
    const nextCustom = customYears.filter((y) => y !== year);
    const nextRemoved = removedYears.includes(year) ? removedYears : [...removedYears, year];

    setCustomYears(nextCustom);
    saveCustomYears(nextCustom);
    setRemovedYears(nextRemoved);
    saveRemovedYears(nextRemoved);

    saveMonitoringYearsToFirestore(nextCustom, nextRemoved).catch((e) =>
      console.warn('Sync monitoring years Firestore:', e)
    );

    // Remove all training records that belong to this year
    setRecords((prevRecords) => {
      const remainingRecords = prevRecords.filter((r) => {
        const d = r.completionDate || r.startDate || '';
        return !d.startsWith(year);
      });
      const removedRecords = prevRecords.filter((r) => {
        const d = r.completionDate || r.startDate || '';
        return d.startsWith(year);
      });

      saveTrainingRecords(remainingRecords);

      // Clean up records in Firestore
      removedRecords.forEach((rec) => {
        deleteRecordFromFirestore(rec.id).catch((e) =>
          console.warn('Failed to delete year record from Firestore:', e)
        );
      });

      return remainingRecords;
    });

    setSelectedYearForDate((curr) => (curr === year ? 'all' : curr));
    showToast(`Calendar Year ${year} and its records have been removed.`, 'info');
    logAction({
      actionType: 'manage_year',
      actionTitle: `Removed Monitoring Year ${year}`,
      actionDetails: `Removed Calendar Year ${year} and archived all associated training records.`,
      targetEntity: `Year ${year}`,
    });
  }, [isSuperAdmin, customYears, removedYears, showToast, logAction]);

  const hasSeededRecordsRef = useRef(false);
  const hasSeededCategoriesRef = useRef(false);
  const hasHandledRedirectRef = useRef(false);

  // Sync Firebase Auth session & handle Google redirect fallback on boot
  useEffect(() => {
    let active = true;

    checkGoogleRedirectResult()
      .then((redirectUser) => {
        if (!active || !redirectUser || hasHandledRedirectRef.current) return;
        hasHandledRedirectRef.current = true;
        const roleInfo = getUserRoleInfo(redirectUser.email);
        const normalizedUser: AuthUser = {
          ...redirectUser,
          role: roleInfo.roleTitle,
          isSuperAdmin: roleInfo.isSuperAdmin,
        };
        setCurrentUser(normalizedUser);
        saveAuthUser(normalizedUser);
        const { allVisitors } = recordVisitorSession(normalizedUser);
        setVisitors(allVisitors);
        showToast(`Signed in with Google as ${normalizedUser.name}.`);
        recordUserActivity(normalizedUser, {
          actionType: 'login',
          actionTitle: 'Signed In with Google Workspace',
          actionDetails: `Authorized as ${normalizedUser.name} (${normalizedUser.role}).`,
          targetEntity: normalizedUser.email,
        });
      })
      .catch((err) => {
        if (!active) return;
        const formatted = formatGoogleAuthError(err);
        showToast(formatted.message, 'error');
      });

    const unsubAuth = onAuthStateChange((firebaseUser) => {
      if (!active) return;
      if (firebaseUser) {
        setCurrentUser((prev) => {
          const sameUser =
            prev &&
            (prev.id === firebaseUser.id ||
              prev.email.toLowerCase() === firebaseUser.email.toLowerCase());
          const nextUser: AuthUser = {
            ...firebaseUser,
            department: sameUser ? prev.department : firebaseUser.department,
            phone: sameUser ? prev.phone : firebaseUser.phone,
          };
          saveAuthUser(nextUser);
          return nextUser;
        });
      } else {
        setCurrentUser(null);
        saveAuthUser(null);
      }
    });

    return () => {
      active = false;
      unsubAuth();
    };
  }, [showToast]);

  // Real-time Firestore synchronization (keeps both Admin and Viewer's Only portal live-updated)
  useEffect(() => {
    let isMounted = true;

    // Register active visitor session if user is logged in
    if (currentUser) {
      const { allVisitors } = recordVisitorSession(currentUser);
      if (isMounted) setVisitors(allVisitors);
    }

    // Synchronize visitor logs and activities from Firestore
    syncLogsWithFirestore()
      .then(({ visitors: remoteV, activities: remoteA }) => {
        if (!isMounted) return;
        setVisitors(remoteV);
        setActivities(remoteA);
      })
      .catch((e) => console.warn('Visitor sync note:', e));

    const unsubRecords = subscribeToTrainingRecords((remoteRecords, isEmpty) => {
      if (!isMounted) return;
      if (!isEmpty) {
        const sanitizedRecords = remoteRecords.map((r) => ({
          ...r,
          jobTitle: LEGACY_MOCK_POSITIONS.has(r.jobTitle?.trim() || '') ? '' : (r.jobTitle?.trim() || ''),
        }));
        setRecords(sanitizedRecords);
        saveTrainingRecords(sanitizedRecords);
        hasSeededRecordsRef.current = true;
      } else if (!hasSeededRecordsRef.current && isSuperAdmin && auth.currentUser && records.length > 0) {
        hasSeededRecordsRef.current = true;
        syncAllRecordsToFirestore(records).catch((e) =>
          console.warn('Initial Firestore seeding note:', e)
        );
      } else if (hasSeededRecordsRef.current) {
        setRecords([]);
        saveTrainingRecords([]);
      }
    });

    const unsubPersons = subscribeToPersons((remotePersons, isEmpty) => {
      if (!isMounted) return;
      if (!isEmpty) {
        const sanitizedPersons = remotePersons.map((p) => ({
          ...p,
          jobTitle: LEGACY_MOCK_POSITIONS.has(p.jobTitle?.trim() || '') ? '' : (p.jobTitle?.trim() || ''),
        }));
        setPersons(sanitizedPersons);
        savePersons(sanitizedPersons);
      }
    });

    const unsubCategories = subscribeToCategories((remoteCategories, isEmpty) => {
      if (!isMounted) return;
      if (!isEmpty) {
        setCategories(remoteCategories);
        saveCategoryItems(remoteCategories);
        hasSeededCategoriesRef.current = true;
      } else if (!hasSeededCategoriesRef.current && isSuperAdmin && auth.currentUser) {
        hasSeededCategoriesRef.current = true;
        syncAllCategoriesToFirestore(DEFAULT_COMMODITY_CATEGORIES).catch((e) =>
          console.warn('Initial Firestore category seed note:', e)
        );
      }
    });

    const unsubYears = subscribeToMonitoringYears((settings) => {
      if (!isMounted || !settings) return;
      setCustomYears(settings.customYears);
      saveCustomYears(settings.customYears);
      setRemovedYears(settings.removedYears);
      saveRemovedYears(settings.removedYears);
    });

    return () => {
      isMounted = false;
      unsubRecords();
      unsubPersons();
      unsubCategories();
      unsubYears();
    };
  }, [isSuperAdmin]);

  // Save records whenever changed
  const updateRecordsState = (newRecords: TrainingRecord[]) => {
    setRecords(newRecords);
    saveTrainingRecords(newRecords);
  };

  const updatePersonsState = (newPersons: Person[]) => {
    setPersons(newPersons);
    savePersons(newPersons);
  };

  // Person CRUD Handlers
  const handleSavePerson = (
    savedPerson: Person,
    initialRecord?: TrainingRecord,
    originalPerson?: Person
  ) => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Only HR Super Admins (eunice.mabasa@neu.edu.ph, c.nino.ati.da@gmail.com, h.ambrosio.ati.da@gmail.com) can modify personnel.', 'error');
      return;
    }
    setPersons((prev) => {
      const idx = prev.findIndex((p) => p.id === savedPerson.id || p.name === savedPerson.name);
      let next: Person[];
      if (idx >= 0) {
        next = [...prev];
        next[idx] = savedPerson;
        showToast(`Profile for "${savedPerson.name}" updated.`, 'success');
        logAction({
          actionType: 'manage_person',
          actionTitle: `Updated Profile for "${savedPerson.name}"`,
          actionDetails: `Designation: ${savedPerson.jobTitle || 'N/A'}, Division/Office: ${savedPerson.department}.`,
          targetEntity: savedPerson.name,
        });
      } else {
        next = [savedPerson, ...prev];
        showToast(`Added "${savedPerson.name}" to directory.`, 'success');
        logAction({
          actionType: 'manage_person',
          actionTitle: `Added "${savedPerson.name}" to Directory`,
          actionDetails: `Created personnel profile for ${savedPerson.name} (${savedPerson.department}).`,
          targetEntity: savedPerson.name,
        });
      }
      savePersons(next);
      return next;
    });

    savePersonToFirestore(savedPerson).catch((e) => console.warn('Save person Firestore:', e));

    // If an initial training record was submitted with the new person
    if (initialRecord) {
      handleSaveRecord(initialRecord);
    }

    // Always synchronize existing training records for this person with their new designation and office
    const targetName = originalPerson?.name || savedPerson.name;
    const targetId = originalPerson?.id || savedPerson.id;

    setRecords((prev) => {
      let changed = false;
      const updated = prev.map((r) => {
        if (
          r.employeeName === targetName ||
          r.employeeId === targetId ||
          r.employeeName === savedPerson.name ||
          r.employeeId === savedPerson.id
        ) {
          changed = true;
          return {
            ...r,
            employeeName: savedPerson.name,
            employeeEmail: savedPerson.email || r.employeeEmail,
            department: savedPerson.department || r.department,
            jobTitle: savedPerson.jobTitle !== undefined ? savedPerson.jobTitle : r.jobTitle,
          };
        }
        return r;
      });
      if (changed) {
        saveTrainingRecords(updated);
        syncAllRecordsToFirestore(updated).catch((e) => console.warn('Sync updated records:', e));
      }
      return updated;
    });
  };

  const handleDeletePerson = (personId: string, personName: string) => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Only HR Super Admins (eunice.mabasa@neu.edu.ph, c.nino.ati.da@gmail.com, h.ambrosio.ati.da@gmail.com) can delete personnel.', 'error');
      return;
    }
    // Delete person from persons list
    setPersons((prev) => {
      const next = prev.filter((p) => p.id !== personId && p.name !== personName);
      savePersons(next);
      return next;
    });
    deletePersonFromFirestore(personId).catch((e) => console.warn('Delete person Firestore:', e));

    // Delete associated training records
    setRecords((prev) => {
      const remaining = prev.filter((r) => r.employeeId !== personId && r.employeeName !== personName);
      const removed = prev.filter((r) => r.employeeId === personId || r.employeeName === personName);
      saveTrainingRecords(remaining);
      removed.forEach((rec) => {
        deleteRecordFromFirestore(rec.id).catch((e) => console.warn('Delete rec Firestore:', e));
      });
      return remaining;
    });

    showToast(`Removed "${personName}" and associated training records.`, 'info');
    logAction({
      actionType: 'manage_person',
      actionTitle: `Removed "${personName}" and Records`,
      actionDetails: `Deleted staff profile and associated training records.`,
      targetEntity: personName,
    });
  };

  const handleSaveProfile = (updatedUser: AuthUser) => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Visitors have read-only access.', 'error');
      return;
    }
    setCurrentUser(updatedUser);
    saveAuthUser(updatedUser);
    saveUserProfileToFirestore(updatedUser).catch((e) => console.warn('Save user profile Firestore:', e));
    showToast(`Profile updated successfully!`, 'success');
    logAction({
      actionType: 'update_profile',
      actionTitle: `Updated Account Profile`,
      actionDetails: `Updated display name / role profile details.`,
      targetEntity: updatedUser.name,
    });
  };

  // Record CRUD Handlers
  const handleSaveRecord = (savedRecord: TrainingRecord) => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Only HR Super Admins (eunice.mabasa@neu.edu.ph, c.nino.ati.da@gmail.com, h.ambrosio.ati.da@gmail.com) can modify training records.', 'error');
      return;
    }
    const existingIndex = records.findIndex((r) => r.id === savedRecord.id);
    let updated: TrainingRecord[];
    if (existingIndex >= 0) {
      updated = [...records];
      updated[existingIndex] = savedRecord;
      showToast(`Training record for "${savedRecord.employeeName}" updated.`);
      logAction({
        actionType: 'update_record',
        actionTitle: `Updated Record for ${savedRecord.employeeName}`,
        actionDetails: `Course: ${savedRecord.courseTitle} (${savedRecord.durationHours} hrs) - Status: ${savedRecord.status}.`,
        targetEntity: savedRecord.employeeName,
      });
    } else {
      updated = [savedRecord, ...records];
      showToast(`New training record for "${savedRecord.employeeName}" created.`);
      logAction({
        actionType: 'create_record',
        actionTitle: `Created Record for ${savedRecord.employeeName}`,
        actionDetails: `Course: ${savedRecord.courseTitle} (${savedRecord.durationHours} hrs) - Category: ${savedRecord.category}.`,
        targetEntity: savedRecord.employeeName,
      });
    }
    updateRecordsState(updated);
    saveRecordToFirestore(savedRecord).catch((e) => {
      console.warn('Save to firestore:', e);
      showToast('Saved locally, but failed to sync to cloud database. Please verify your sign-in.', 'error');
    });
  };

  const handleDeleteRecord = (recordId: string) => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Only HR Super Admins (eunice.mabasa@neu.edu.ph, c.nino.ati.da@gmail.com, h.ambrosio.ati.da@gmail.com) can delete records.', 'error');
      return;
    }
    const recToDelete = records.find((r) => r.id === recordId);
    const updated = records.filter((r) => r.id !== recordId);
    updateRecordsState(updated);
    deleteRecordFromFirestore(recordId).catch((e) => {
      console.warn('Delete from firestore:', e);
      showToast('Failed to remove record from cloud database.', 'error');
    });
    showToast('Training record removed.');
    logAction({
      actionType: 'delete_record',
      actionTitle: `Deleted Training Record`,
      actionDetails: `Deleted record for ${recToDelete?.employeeName || 'staff'} (${recToDelete?.courseTitle || recordId}).`,
      targetEntity: recToDelete?.employeeName || recordId,
    });
  };

  // Helper to sync derived personnel & categories alongside CSV imports
  const syncDerivedMetadataFromRecords = async (
    importedRecords: TrainingRecord[],
    allFinalRecords: TrainingRecord[],
    replaceExisting: boolean
  ) => {
    const derivedPersons = extractPersonsFromRecords(allFinalRecords);
    let nextPersons: Person[];
    if (replaceExisting) {
      nextPersons = derivedPersons;
      updatePersonsState(nextPersons);
      await replaceAllPersonsInFirestore(nextPersons);
    } else {
      const personMap = new Map<string, Person>(persons.map((p) => [p.name.toLowerCase(), p]));
      derivedPersons.forEach((dp) => {
        const key = dp.name.toLowerCase();
        if (!personMap.has(key)) {
          personMap.set(key, dp);
        }
      });
      nextPersons = Array.from(personMap.values()).sort((a, b) => a.name.localeCompare(b.name));
      updatePersonsState(nextPersons);
      await syncAllPersonsToFirestore(nextPersons);
    }

    // Ensure any custom categories in imported CSV are registered in categories state & Firestore
    const knownCatNames = new Set(categories.map((c) => c.name.trim().toLowerCase()));
    const newCats: CategoryItem[] = [];
    importedRecords.forEach((r) => {
      const catName = (r.category || '').trim();
      if (catName && !knownCatNames.has(catName.toLowerCase())) {
        knownCatNames.add(catName.toLowerCase());
        newCats.push({
          id: catName.replace(/[^a-zA-Z0-9_-]/g, '_'),
          name: catName,
          code: catName.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'CAT',
          description: `Imported training category: ${catName}`,
          typeOfLd: r.typeOfLd || 'Technical',
          isCustom: true,
          createdAt: new Date().toISOString(),
        });
      }
    });

    if (newCats.length > 0) {
      const nextCats = [...categories, ...newCats];
      setCategories(nextCats);
      saveCategoryItems(nextCats);
      await syncAllCategoriesToFirestore(newCats);
    }
  };

  // CSV Import (awaits Firestore write so Viewer's Only portal updates immediately)
  const handleImportCsv = async (
    importedRecords: TrainingRecord[],
    replaceExisting: boolean
  ): Promise<boolean> => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Only HR Super Admins (eunice.mabasa@neu.edu.ph, c.nino.ati.da@gmail.com, h.ambrosio.ati.da@gmail.com) can import records.', 'error');
      return false;
    }
    let finalRecords: TrainingRecord[];
    if (replaceExisting) {
      finalRecords = importedRecords;
    } else {
      const existingMap = new Map<string, TrainingRecord>(records.map((r) => [r.id, r]));
      importedRecords.forEach((r) => existingMap.set(r.id, r));
      finalRecords = Array.from(existingMap.values());
    }

    updateRecordsState(finalRecords);

    try {
      if (replaceExisting) {
        await replaceAllRecordsInFirestore(finalRecords);
      } else {
        await syncAllRecordsToFirestore(importedRecords);
      }
      await syncDerivedMetadataFromRecords(importedRecords, finalRecords, replaceExisting);
      showToast(`Saved ${importedRecords.length} CSV records to database. Viewer portal is updated!`, 'success');
      handleSelectTab('dashboard');
      logAction({
        actionType: 'import',
        actionTitle: `Saved ${importedRecords.length} Records via CSV`,
        actionDetails: `Saved ${importedRecords.length} training records (${replaceExisting ? 'Replaced existing' : 'Merged with database'}) and updated Viewer directory.`,
        targetEntity: `${importedRecords.length} CSV records`,
      });
      return true;
    } catch (e) {
      console.error('Import Firestore sync error:', e);
      showToast('Failed to save imported CSV to cloud database. Please ensure you are signed in as Super Admin.', 'error');
      return false;
    }
  };

  // Synchronization from Universal CSV Hub (Runs strictly inside the Hub panel without navigating away)
  const handleSyncRecordsFromHub = async (
    syncedRecords: TrainingRecord[],
    replaceExisting: boolean
  ): Promise<boolean> => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Only HR Super Admins (eunice.mabasa@neu.edu.ph, c.nino.ati.da@gmail.com, h.ambrosio.ati.da@gmail.com) can synchronize database records.', 'error');
      return false;
    }
    let finalRecords: TrainingRecord[];
    if (replaceExisting) {
      finalRecords = syncedRecords;
    } else {
      const existingMap = new Map<string, TrainingRecord>(records.map((r) => [r.id, r]));
      syncedRecords.forEach((r) => existingMap.set(r.id, r));
      finalRecords = Array.from(existingMap.values());
    }

    updateRecordsState(finalRecords);

    try {
      if (replaceExisting) {
        await replaceAllRecordsInFirestore(finalRecords);
      } else {
        await syncAllRecordsToFirestore(syncedRecords);
      }
      await syncDerivedMetadataFromRecords(syncedRecords, finalRecords, replaceExisting);
      showToast(`Saved ${syncedRecords.length} records to database. Viewer's Only portal updated!`, 'success');
      logAction({
        actionType: 'import',
        actionTitle: `Saved ${syncedRecords.length} Records from Universal CSV Hub`,
        actionDetails: `Saved and synchronized training records (${replaceExisting ? 'Replaced existing' : 'Merged'}) and updated Viewer directory.`,
        targetEntity: `${syncedRecords.length} records`,
      });
      return true;
    } catch (e) {
      console.error('Sync Firestore error:', e);
      showToast('Failed to save CSV changes to cloud database. Please verify Super Admin authentication.', 'error');
      return false;
    }
  };

  // CSV Export
  const handleExportAllCsv = () => {
    exportRecordsToCsv(
      records,
      `DA_ATI_Training_Records_${new Date().toISOString().split('T')[0]}.csv`
    );
    showToast(`Exported all ${records.length} records to CSV.`);
    logAction({
      actionType: 'export',
      actionTitle: `Exported All ${records.length} Records to CSV`,
      actionDetails: `Downloaded complete CSV dataset of training records.`,
      targetEntity: 'CSV Export',
    });
  };

  // Reset Data
  const handleResetData = () => {
    if (!isSuperAdmin) {
      showToast('Action restricted: Only HR Super Admins can reset datasets.', 'error');
      return;
    }
    const reset = resetTrainingRecordsToDefault();
    setRecords(reset);
    replaceAllRecordsInFirestore(reset).catch((e) => {
      console.warn('Reset Firestore sync:', e);
      showToast('Reset locally, but failed to update cloud database.', 'error');
    });
    showToast('Reset training records to default dataset.', 'info');
    logAction({
      actionType: 'reset_data',
      actionTitle: `Reset Training Records to Default Dataset`,
      actionDetails: `Restored base training records and commodity curricula.`,
      targetEntity: 'Database Reset',
    });
  };

  // Auth Handlers
  const handleSignIn = (user: AuthUser) => {
    const roleInfo = getUserRoleInfo(user.email);
    const normalizedUser: AuthUser = {
      ...user,
      role: roleInfo.roleTitle,
      isSuperAdmin: roleInfo.isSuperAdmin,
    };
    setCurrentUser(normalizedUser);
    saveAuthUser(normalizedUser);
    const { allVisitors } = recordVisitorSession(normalizedUser);
    setVisitors(allVisitors);
    showToast(`Signed in with Google as ${normalizedUser.name}.`);
    logAction({
      actionType: 'login',
      actionTitle: `Signed In with Google Workspace`,
      actionDetails: `Authorized as ${normalizedUser.name} (${normalizedUser.role}).`,
      targetEntity: normalizedUser.email,
    });
  };

  const handleSignOut = () => {
    logAction({
      actionType: 'logout',
      actionTitle: `Signed Out of Platform`,
      actionDetails: `Ended current session.`,
      targetEntity: currentUser?.email || 'User',
    });
    signOutFromFirebase().catch((e) => console.warn('Firebase signout note:', e));
    setCurrentUser(null);
    saveAuthUser(null);
    setCurrentTab('welcome');
    showToast('Signed out successfully. Returning to landing page.', 'info');
  };

  // Filter Jump Helpers
  const handleFilterByCategory = (cat: string) => {
    setFilters((prev) => ({ ...prev, category: cat, status: 'all', department: 'all' }));
    handleNavigateToCategory(cat);
  };

  const handleFilterByDepartment = (dept: string) => {
    setFilters((prev) => ({ ...prev, department: dept, status: 'all', category: 'all' }));
    setCurrentTab('office');
  };

  const handleFilterByDeliveryMode = (mode: string) => {
    setFilters((prev) => ({ ...prev, deliveryMode: mode, status: 'all' }));
  };

  const handleFilterByStatus = (status: string) => {
    setFilters((prev) => ({ ...prev, status }));
  };

  // If user is not authenticated, show professional full-screen landing & login page
  if (!currentUser) {
    return (
      <>
        <LandingLoginPage onSignInSuccess={handleSignIn} />
        {toastMessage && (
          <div
            id="toast-notification"
            className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-xl border bg-slate-900 text-white border-slate-700 flex items-center space-x-2.5 text-xs font-medium animate-in fade-in slide-in-from-bottom-5 duration-200"
          >
            {toastMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
            <button
              onClick={() => setToastMessage(null)}
              className="text-slate-400 hover:text-white ml-2 p-0.5 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </>
    );
  }

  // If user is authenticated as a Visitor (not an HR Super Admin), show basic read-only Visitor Portal
  if (!isSuperAdmin) {
    return (
      <>
        <VisitorPortalView
          currentUser={currentUser}
          records={records}
          categories={categories}
          customYears={customYears}
          removedYears={removedYears}
          onViewRecord={(r) => setViewingRecord(r)}
          onOpenExportToSheets={() => setIsExportToSheetsOpen(true)}
          onSignOut={handleSignOut}
        />

        {/* Strictly Read-Only Record Details Modal */}
        <RecordDetailModal
          record={viewingRecord}
          isSuperAdmin={false}
          onClose={() => setViewingRecord(null)}
          onEdit={() => {}}
          onDelete={() => {}}
        />

        {/* Read-Only Report Export Modal */}
        <ExportToSheetsModal
          isOpen={isExportToSheetsOpen}
          onClose={() => setIsExportToSheetsOpen(false)}
          records={records}
          activeCategory={selectedCategoryForBrowser}
          onShowToast={(msg, type) => showToast(msg, type || 'success')}
        />

        {toastMessage && (
          <div
            id="toast-notification"
            className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-xl border bg-slate-900 text-white border-slate-700 flex items-center space-x-2.5 text-xs font-medium animate-in fade-in slide-in-from-bottom-5 duration-200"
          >
            {toastMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
            <button
              onClick={() => setToastMessage(null)}
              className="text-slate-400 hover:text-white ml-2 p-0.5 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </>
    );
  }

  // Unique employees count
  const employeeCount = new Set(records.map((r) => r.employeeId)).size;

  return (
    <div className="min-h-screen agri-canvas-bg text-stone-900 flex font-sans antialiased selection:bg-[#0d281e] selection:text-[#dfb76c] relative overflow-x-hidden">
      {/* Persistent Left Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        recordCount={records.length}
        employeeCount={employeeCount}
        currentUser={currentUser}
        onOpenImportModal={() => setIsImportModalOpen(true)}
        onOpenExportToSheets={() => setIsExportToSheetsOpen(true)}
        onOpenVisitorHistory={() => setIsVisitorHistoryOpen(true)}
        onOpenAddModal={() => {
          setEditingRecord(null);
          setIsRecordFormOpen(true);
        }}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenEditProfile={() => setIsProfileModalOpen(true)}
        onSignOut={handleSignOut}
        isOpen={isSidebarOpen}
        onClose={handleCloseSidebar}
        onToggle={handleToggleSidebar}
        isMobileOpen={isSidebarOpen}
        onCloseMobile={handleCloseSidebar}
        onNavigateToYear={handleNavigateToYear}
        selectedYearForDate={selectedYearForDate}
        onNavigateToCategory={handleNavigateToCategory}
        selectedCategoryForBrowser={selectedCategoryForBrowser}
        categories={categories}
        onNavigateToTypeOfLd={handleNavigateToTypeOfLd}
        selectedTypeOfLd={selectedTypeOfLd}
        selectedCategoryForTypeOfLd={selectedCategoryForTypeOfLd}
        onOpenAddCategory={() => setIsCategoryModalOpen(true)}
        customYears={customYears}
        removedYears={removedYears}
        onOpenAddYear={() => setIsAddYearModalOpen(true)}
        onAddYear={handleAddYear}
        onNavigateToOffice={handleNavigateToOffice}
        selectedOfficeName={selectedOfficeName}
        onNavigateToProgram={handleNavigateToProgram}
        selectedProgramQuery={trainingProgramSearch}
        onOpenAddPerson={() => setIsPersonModalOpen(true)}
      />

      {/* Main Content Area (Elevated with atmospheric depth, responsive to sidebar show/hide) */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 relative z-10 ${
          isSidebarOpen ? 'lg:pl-68' : 'lg:pl-0'
        }`}
      >
        {/* Top Navbar */}
        <Navbar
          currentTab={currentTab}
          currentUser={currentUser}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={handleToggleSidebar}
          onToggleMobileSidebar={handleToggleSidebar}
          onOpenAddModal={() => {
            setEditingRecord(null);
            setIsRecordFormOpen(true);
          }}
          onOpenImportModal={() => setIsImportModalOpen(true)}
          onOpenExportToSheets={() => setIsExportToSheetsOpen(true)}
          onOpenVisitorHistory={() => setIsVisitorHistoryOpen(true)}
          lastVisitor={lastVisitor}
          onSignOut={handleSignOut}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onOpenEditProfile={() => setIsProfileModalOpen(true)}
          onResetData={handleResetData}
          globalSearch={filters.search}
          onGlobalSearchChange={(query) => setFilters((prev) => ({ ...prev, search: query }))}
          onSelectTab={handleSelectTab}
        />

        {/* Dynamic Page Views */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {currentTab === 'welcome' && (
            <WelcomeView
              currentUser={currentUser}
              records={records}
              onSelectTab={handleSelectTab}
              onOpenAddModal={() => {
                setEditingRecord(null);
                setIsRecordFormOpen(true);
              }}
              onOpenImportModal={() => setIsImportModalOpen(true)}
              onOpenExportToSheets={() => setIsExportToSheetsOpen(true)}
              onSelectCategory={handleNavigateToCategory}
            />
          )}

          {currentTab === 'dashboard' && (
            <DashboardOverview
              records={records}
              isSuperAdmin={isSuperAdmin}
              onSelectTab={handleSelectTab}
              onFilterByCategory={handleFilterByCategory}
              onFilterByDepartment={handleFilterByDepartment}
              onFilterByStatus={handleFilterByStatus}
              onViewRecord={(r) => setViewingRecord(r)}
              onNavigateToYear={handleNavigateToYear}
              onOpenExportToSheets={() => setIsExportToSheetsOpen(true)}
              customYears={customYears}
              removedYears={removedYears}
              onAddYear={handleAddYear}
              lastVisitor={lastVisitor}
              recentActivities={activities}
              onOpenVisitorHistory={() => setIsVisitorHistoryOpen(true)}
            />
          )}

          {currentTab === 'name' && (
            <NameView
              records={records}
              persons={persons}
              isSuperAdmin={isSuperAdmin}
              onViewRecord={(r) => setViewingRecord(r)}
              onOpenAddModal={() => {
                setEditingRecord(null);
                setIsRecordFormOpen(true);
              }}
              onSavePerson={handleSavePerson}
              onDeletePerson={handleDeletePerson}
              onSaveRecord={handleSaveRecord}
              onDeleteRecord={handleDeleteRecord}
              onOpenExportToSheets={() => setIsExportToSheetsOpen(true)}
            />
          )}

          {currentTab === 'position' && (
            <PositionView
              records={records}
              persons={persons}
              isSuperAdmin={isSuperAdmin}
              onSavePerson={handleSavePerson}
              onViewRecord={(r) => setViewingRecord(r)}
              onOpenAddModal={() => {
                setEditingRecord(null);
                setIsRecordFormOpen(true);
              }}
            />
          )}

          {currentTab === 'office' && (
            <OfficeView
              records={records}
              isSuperAdmin={isSuperAdmin}
              onViewRecord={(r) => setViewingRecord(r)}
              onOpenAddModal={() => {
                setEditingRecord(null);
                setIsRecordFormOpen(true);
              }}
              selectedOfficeName={selectedOfficeName}
            />
          )}

          {currentTab === 'training-programs' && (
            <TrainingProgramsView
              records={records}
              isSuperAdmin={isSuperAdmin}
              onViewRecord={(r) => setViewingRecord(r)}
              onOpenAddModal={() => {
                setEditingRecord(null);
                setIsRecordFormOpen(true);
              }}
              initialSearch={trainingProgramSearch}
            />
          )}

          {currentTab === 'date-of-training' && (
            <DateOfTrainingView
              records={records}
              isSuperAdmin={isSuperAdmin}
              onViewRecord={(r) => setViewingRecord(r)}
              selectedYear={selectedYearForDate}
              onSelectYear={setSelectedYearForDate}
              customYears={customYears}
              removedYears={removedYears}
              onAddYear={handleAddYear}
              onRemoveYear={handleRemoveYear}
              onOpenAddModal={() => {
                setEditingRecord(null);
                setIsRecordFormOpen(true);
              }}
            />
          )}

          {currentTab === 'type-of-ld' && (
            <TypeOfLdView
              records={records}
              categories={categories}
              isSuperAdmin={isSuperAdmin}
              selectedType={selectedTypeOfLd}
              selectedCategory={selectedCategoryForTypeOfLd}
              onViewRecord={(r) => setViewingRecord(r)}
              onOpenAddRecord={handleOpenAddRecordForType}
              onEditRecord={(r) => {
                setEditingRecord(r);
                setIsRecordFormOpen(true);
              }}
              onDeleteRecord={handleDeleteRecord}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
            />
          )}

          {currentTab === 'categories' && (
            <CategoryBrowser
              records={records}
              isSuperAdmin={isSuperAdmin}
              selectedCategory={selectedCategoryForBrowser}
              onSelectCategory={setSelectedCategoryForBrowser}
              onSelectTab={setCurrentTab}
              onFilterByCategory={handleFilterByCategory}
              onFilterByDepartment={handleFilterByDepartment}
              onFilterByDeliveryMode={handleFilterByDeliveryMode}
              onViewRecord={(r) => setViewingRecord(r)}
              onOpenAddModal={() => {
                setEditingRecord(null);
                setIsRecordFormOpen(true);
              }}
              onOpenExportToSheets={() => setIsExportToSheetsOpen(true)}
            />
          )}

          {currentTab === 'csv-hub' && (
            <UniversalCsvHubView
              currentRecords={records}
              isSuperAdmin={isSuperAdmin}
              onImportRecords={handleSyncRecordsFromHub}
              onSyncToDatabase={handleSyncRecordsFromHub}
              onOpenAddModal={() => {
                setEditingRecord(null);
                setIsRecordFormOpen(true);
              }}
            />
          )}
        </main>
      </div>

      {/* Modals & Dialogs */}

      {/* Standard CSV Import Modal (Import from Outside the Panel) */}
      <ImportCsvModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportCsv}
        onOpenUniversalHub={() => {
          setIsImportModalOpen(false);
          setCurrentTab('csv-hub');
        }}
      />

      {/* Export to Organized & Formulated Sheets Modal */}
      <ExportToSheetsModal
        isOpen={isExportToSheetsOpen}
        onClose={() => setIsExportToSheetsOpen(false)}
        records={records}
        activeCategory={selectedCategoryForBrowser}
        onShowToast={(msg, type) => showToast(msg, type || 'success')}
      />

      {/* Add / Edit Record Form Modal */}
      <RecordFormModal
        isOpen={isRecordFormOpen}
        onClose={() => {
          setIsRecordFormOpen(false);
          setEditingRecord(null);
          setDefaultTypeOfLdForRecord(undefined);
          setDefaultCategoryForRecord(undefined);
        }}
        onSave={handleSaveRecord}
        initialRecord={editingRecord}
        persons={persons}
        defaultTypeOfLd={defaultTypeOfLdForRecord}
        defaultCategory={defaultCategoryForRecord}
        categories={categories}
      />

      {/* Add Category Modal (Quick launch from Sidebar) */}
      <CategoryFormModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        onSaveCategory={handleSaveCategory}
        defaultTypeOfLd={selectedTypeOfLd}
      />

      {/* Add Person Modal (from Sidebar or quick launch) */}
      <PersonFormModal
        isOpen={isPersonModalOpen}
        onClose={() => setIsPersonModalOpen(false)}
        onSave={(person, initialRecord, originalPerson) => {
          handleSavePerson(person, initialRecord, originalPerson);
          setIsPersonModalOpen(false);
        }}
      />

      {/* Detailed Record Inspector Modal */}
      <RecordDetailModal
        record={viewingRecord}
        isSuperAdmin={isSuperAdmin}
        onClose={() => setViewingRecord(null)}
        onEdit={(r) => {
          setViewingRecord(null);
          setEditingRecord(r);
          setIsRecordFormOpen(true);
        }}
        onDelete={(id) => {
          setViewingRecord(null);
          handleDeleteRecord(id);
        }}
      />

      {/* User Profile Edit Modal */}
      {currentUser && (
        <UserProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          currentUser={currentUser}
          onSaveProfile={handleSaveProfile}
        />
      )}

      {/* Google Account Selector / Switcher Dialog */}
      <GoogleSignInModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        onSignIn={handleSignIn}
        onSignInSuccess={handleSignIn}
      />

      {/* Add Monitoring Year Modal */}
      <AddYearModal
        isOpen={isAddYearModalOpen}
        onClose={() => setIsAddYearModalOpen(false)}
        existingYears={Array.from(new Set(['2024', '2025', '2026', ...customYears])).filter(
          (y) => !removedYears.includes(y)
        )}
        onAddYear={handleAddYear}
      />

      {/* Visitor & Audit Activity History Modal */}
      <VisitorHistoryModal
        isOpen={isVisitorHistoryOpen}
        onClose={() => setIsVisitorHistoryOpen(false)}
        visitors={visitors}
        activities={activities}
        onRefresh={async () => {
          const res = await syncLogsWithFirestore();
          setVisitors(res.visitors);
          setActivities(res.activities);
        }}
        isSuperAdmin={isSuperAdmin}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          id="toast-notification"
          className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-xl border bg-slate-900 text-white border-slate-700 flex items-center space-x-2.5 text-xs font-medium animate-in fade-in slide-in-from-bottom-5 duration-200"
        >
          {toastMessage.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white ml-2 p-0.5 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
