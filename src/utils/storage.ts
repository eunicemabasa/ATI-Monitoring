import { TrainingRecord, AuthUser, Person, CategoryItem } from '../types';
import { INITIAL_TRAINING_RECORDS } from '../data/mockRecords';
import { getUserRoleInfo } from './auth';

const STORAGE_KEY_RECORDS = 'ld_training_records_v3';
const STORAGE_KEY_PERSONS = 'ld_persons_v3';
const STORAGE_KEY_USER = 'ld_auth_user_v1';
const STORAGE_KEY_CUSTOM_YEARS = 'ld_custom_years_v1';
const STORAGE_KEY_REMOVED_YEARS = 'ld_removed_years_v2';
const STORAGE_KEY_CATEGORIES = 'ld_categories_v1';

export const DEFAULT_COMMODITY_CATEGORIES: CategoryItem[] = [
  {
    id: 'Rice',
    name: 'Rice',
    code: 'RICE',
    description: 'Palay production, inbred/hybrid seed certification, and farm mechanization.',
    typeOfLd: 'Technical',
    isCustom: false,
  },
  {
    id: 'Corn and Cassava',
    name: 'Corn and Cassava',
    code: 'CORN',
    description: 'Corn, cassava quality flour, maize production, and feed grains.',
    typeOfLd: 'Technical',
    isCustom: false,
  },
  {
    id: 'Livestock and Poultry',
    name: 'Livestock and Poultry',
    code: 'LIVE',
    description: 'Swine biosecurity, poultry production, dairy cattle, and animal disease control.',
    typeOfLd: 'Technical',
    isCustom: false,
  },
  {
    id: 'High-Value Crops (HVCDP)',
    name: 'High-Value Crops (HVCDP)',
    code: 'HVCDP',
    description: 'Coffee, cacao, mango, fruits, vegetables, and PhilGAP compliance.',
    typeOfLd: 'Technical',
    isCustom: false,
  },
  {
    id: 'Organic Agriculture',
    name: 'Organic Agriculture',
    code: 'OA',
    description: 'Participatory Guarantee System (PGS), organic inputs, and bio-fertilizers.',
    typeOfLd: 'Technical',
    isCustom: false,
  },
  {
    id: 'Urban and Peri-Urban Agriculture',
    name: 'Urban and Peri-Urban Agriculture',
    code: 'URBAN',
    description: 'Hydroponics, vertical farming, community gardens, and rooftop plots.',
    typeOfLd: 'Technical',
    isCustom: false,
  },
];

export function loadCategoryItems(): CategoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CATEGORIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(DEFAULT_COMMODITY_CATEGORIES));
      return DEFAULT_COMMODITY_CATEGORIES;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(DEFAULT_COMMODITY_CATEGORIES));
    return DEFAULT_COMMODITY_CATEGORIES;
  } catch {
    return DEFAULT_COMMODITY_CATEGORIES;
  }
}

export function saveCategoryItems(items: CategoryItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(items));
  } catch (err) {
    console.error('Failed to save category items to localStorage:', err);
  }
}

export function loadRemovedYears(): string[] {
  try {
    // Purge legacy v1 removed key to restore 2026 immediately
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('ld_removed_years_v1');
    }
    const raw = localStorage.getItem(STORAGE_KEY_REMOVED_YEARS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      // 2024, 2025, and 2026 are required baseline years and cannot be removed
      return parsed.filter(
        (y) => typeof y === 'string' && /^\d{4}$/.test(y) && !['2024', '2025', '2026'].includes(y)
      );
    }
    return [];
  } catch {
    return [];
  }
}

export function saveRemovedYears(years: string[]): void {
  try {
    const cleaned = years.filter(
      (y) => typeof y === 'string' && /^\d{4}$/.test(y) && !['2024', '2025', '2026'].includes(y)
    );
    localStorage.setItem(STORAGE_KEY_REMOVED_YEARS, JSON.stringify(cleaned));
  } catch (err) {
    console.error('Failed to save removed years:', err);
  }
}

export function loadCustomYears(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CUSTOM_YEARS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = parsed.filter(
        (y) => typeof y === 'string' && /^\d{4}$/.test(y)
      );
      if (cleaned.length !== parsed.length) {
        localStorage.setItem(STORAGE_KEY_CUSTOM_YEARS, JSON.stringify(cleaned));
      }
      return cleaned;
    }
    return [];
  } catch {
    return [];
  }
}

export function saveCustomYears(years: string[]): void {
  try {
    const cleaned = years.filter((y) => typeof y === 'string' && /^\d{4}$/.test(y));
    localStorage.setItem(STORAGE_KEY_CUSTOM_YEARS, JSON.stringify(cleaned));
  } catch (err) {
    console.error('Failed to save custom years:', err);
  }
}

export const DEFAULT_USER: AuthUser = {
  id: 'usr-google-8921',
  name: 'Eunice Mabasa',
  email: 'eunice.mabasa@neu.edu.ph',
  avatarUrl: '',
  role: 'Super Admin (HR Only)',
  isSuperAdmin: true,
  authProvider: 'google',
  signedInAt: new Date().toISOString(),
};

export const DEFAULT_VIEWER_USER: AuthUser = {
  id: 'usr-google-viewer',
  name: 'Authorized Viewer',
  email: 'viewer.staff@gmail.com',
  avatarUrl: '',
  role: 'User (Viewing Only)',
  isSuperAdmin: false,
  authProvider: 'google',
  signedInAt: new Date().toISOString(),
};

// Set of legacy mock positions to clear out so position/designation is empty for user input
export const LEGACY_MOCK_POSITIONS = new Set([
  'Developer',
  'Analyst',
  'Manager',
  'Designer',
  'Support Specialist',
  'Senior Frontend Engineer',
  'Talent Acquisition Manager',
  'Lead Product Designer',
  'Senior Financial Analyst',
  'Cloud DevOps Architect',
  'Enterprise Account Executive',
  'Logistics Operations Supervisor',
  'Senior Technical Support Lead',
  'Agricultural Engineer',
  'Information Officer II',
  'Project Development Officer',
  'Senior Agriculturist',
  'Planning Officer III',
  'Training Specialist II',
  'Accountant III',
  'Executive Director',
  'Specialist',
  'Staff',
]);

export function extractPersonsFromRecords(records: TrainingRecord[]): Person[] {
  const map = new Map<string, Person>();
  records.forEach((r) => {
    const key = r.employeeId || r.employeeName;
    if (!map.has(key)) {
      const pos = LEGACY_MOCK_POSITIONS.has(r.jobTitle?.trim() || '') ? '' : (r.jobTitle?.trim() || '');
      map.set(key, {
        id: r.employeeId || `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
        name: r.employeeName,
        email: r.employeeEmail || `${r.employeeName.toLowerCase().replace(/\s+/g, '.')}@ati.da.gov.ph`,
        department: r.department || 'Information Services Division',
        jobTitle: pos,
        createdAt: r.startDate || new Date().toISOString(),
      });
    }
  });
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export function loadPersons(fallbackRecords?: TrainingRecord[]): Person[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PERSONS);
    if (!raw) {
      const initial = extractPersonsFromRecords(fallbackRecords || INITIAL_TRAINING_RECORDS).map((p) => ({
        ...p,
        jobTitle: LEGACY_MOCK_POSITIONS.has(p.jobTitle?.trim() || '') ? '' : (p.jobTitle?.trim() || ''),
      }));
      localStorage.setItem(STORAGE_KEY_PERSONS, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const cleaned = parsed.map((p: Person) => ({
        ...p,
        jobTitle: LEGACY_MOCK_POSITIONS.has(p.jobTitle?.trim() || '') ? '' : (p.jobTitle?.trim() || ''),
      }));
      localStorage.setItem(STORAGE_KEY_PERSONS, JSON.stringify(cleaned));
      return cleaned;
    }
    const initial = extractPersonsFromRecords(fallbackRecords || INITIAL_TRAINING_RECORDS).map((p) => ({
      ...p,
      jobTitle: '',
    }));
    localStorage.setItem(STORAGE_KEY_PERSONS, JSON.stringify(initial));
    return initial;
  } catch (err) {
    console.error('Failed to load persons from localStorage:', err);
    return extractPersonsFromRecords(fallbackRecords || INITIAL_TRAINING_RECORDS);
  }
}

export function savePersons(persons: Person[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_PERSONS, JSON.stringify(persons));
  } catch (err) {
    console.error('Failed to save persons to localStorage:', err);
  }
}

export function loadTrainingRecords(): TrainingRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECORDS);
    if (!raw) {
      const initial = INITIAL_TRAINING_RECORDS.map((r) => ({ ...r, jobTitle: '' }));
      localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = parsed.map((r: TrainingRecord) => ({
        ...r,
        jobTitle: LEGACY_MOCK_POSITIONS.has(r.jobTitle?.trim() || '') ? '' : (r.jobTitle || ''),
      }));
      localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(cleaned));
      return cleaned;
    }
    const initial = INITIAL_TRAINING_RECORDS.map((r) => ({ ...r, jobTitle: '' }));
    localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(initial));
    return initial;
  } catch (err) {
    console.error('Failed to read from localStorage:', err);
    return INITIAL_TRAINING_RECORDS.map((r) => ({ ...r, jobTitle: '' }));
  }
}

export function saveTrainingRecords(records: TrainingRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(records));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

export function resetTrainingRecordsToDefault(): TrainingRecord[] {
  localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(INITIAL_TRAINING_RECORDS));
  return INITIAL_TRAINING_RECORDS;
}

export function loadAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USER);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.email === 'string') {
      const roleInfo = getUserRoleInfo(parsed.email);
      const normalized: AuthUser = {
        ...parsed,
        role: roleInfo.roleTitle,
        isSuperAdmin: roleInfo.isSuperAdmin,
      };
      return normalized;
    }
    return parsed;
  } catch (err) {
    console.error('Failed to load auth user:', err);
    return null;
  }
}

export function saveAuthUser(user: AuthUser | null): void {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY_USER);
    }
  } catch (err) {
    console.error('Failed to save auth user:', err);
  }
}
