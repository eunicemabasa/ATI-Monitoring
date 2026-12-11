import { TrainingRecord, TrainingStatus, DeliveryMode, TrainingCategory, TypeOfLd } from '../types';
import { normalizeTypeOfLd } from './analytics';

export const CSV_HEADERS = [
  'Record ID',
  'Employee Name',
  'Employee Email',
  'Department',
  'Job Title',
  'Course Title',
  'Category',
  'Provider',
  'Delivery Mode',
  'Duration Hours',
  'Start Date',
  'Completion Date',
  'Status',
  'Mandatory (Yes/No)',
  'Type of L&D',
  'Notes',
];

export interface AdaptiveCsvParseResult {
  success: boolean;
  records: TrainingRecord[];
  errors: string[];
  warnings: string[];
  totalParsed: number;
  detectedFormat: string;
  detectedDelimiter: string;
  headerRowIndex: number;
  headers: string[];
  rawRows: string[][];
  columnMapping: Record<string, number>;
  unmappedColumns: string[];
}

function escapeCsvField(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRecordsToCsv(records: TrainingRecord[], customFilename?: string): void {
  // Sort records logically: Alphabetically by Employee Name (A-Z), then chronologically by Start Date
  const sorted = [...records].sort((a, b) => {
    const nameDiff = (a.employeeName || '').localeCompare(b.employeeName || '');
    if (nameDiff !== 0) return nameDiff;
    return (a.startDate || '').localeCompare(b.startDate || '');
  });

  const headers = [
    'No.',
    'Employee Name',
    'Position / Designation',
    'Office / Division / Station',
    'Training Program / Course Title',
    'Agricultural Pillar / Category',
    'Type of L&D',
    'Duration (Hours)',
    'Start Date',
    'Completion Date',
    'Delivery Mode',
    'Training Provider',
    'Status',
    'Mandatory (Yes/No)',
    'Remarks / Notes',
    'Employee Email',
    'Record ID',
  ];

  const headerLine = headers.map(escapeCsvField).join(',');

  const rows = sorted.map((r, idx) =>
    [
      idx + 1,
      escapeCsvField(r.employeeName),
      escapeCsvField(r.jobTitle),
      escapeCsvField(r.department),
      escapeCsvField(r.courseTitle),
      escapeCsvField(r.category),
      escapeCsvField(r.typeOfLd || ''),
      escapeCsvField(r.durationHours),
      escapeCsvField(r.startDate),
      escapeCsvField(r.completionDate || ''),
      escapeCsvField(r.deliveryMode),
      escapeCsvField(r.provider),
      escapeCsvField(r.status),
      escapeCsvField(r.isMandatory ? 'Yes' : 'No'),
      escapeCsvField(r.notes || ''),
      escapeCsvField(r.employeeEmail),
      escapeCsvField(r.id),
    ].join(',')
  );

  // Prepend UTF-8 BOM (\uFEFF) so Excel, Google Sheets, and LibreOffice render Philippine names & accents perfectly
  const csvContent = '\uFEFF' + [headerLine, ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const timestamp = new Date().toISOString().split('T')[0];
  const filename = customFilename
    ? (customFilename.endsWith('.csv') ? customFilename : `${customFilename}_${timestamp}.csv`)
    : `DA_ATI_Organized_Training_Records_${timestamp}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Universal CSV Exporter for ANY arbitrary sheet or tabular data.
 * Exports all columns and rows with UTF-8 BOM, sanitized cells, trimmed whitespace,
 * empty row removal, and organized formatting.
 */
export function exportUniversalSheetCsv(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  // Clean headers (trim whitespace, sanitize empty values)
  const cleanHeaders = headers.map((h, i) =>
    h !== null && h !== undefined && String(h).trim().length > 0
      ? String(h).trim()
      : `Column ${i + 1}`
  );

  // Clean data rows: filter out completely empty rows, trim whitespace
  const cleanRows = rows
    .filter((r) => r && r.some((c) => c !== null && c !== undefined && String(c).trim().length > 0))
    .map((r) =>
      cleanHeaders.map((_, i) => {
        const val = r[i];
        if (val === null || val === undefined) return '';
        if (typeof val === 'number') return val;
        return String(val).trim();
      })
    );

  const headerLine = cleanHeaders.map(escapeCsvField).join(',');
  const rowLines = cleanRows.map((r) => r.map(escapeCsvField).join(','));

  const csvContent = '\uFEFF' + [headerLine, ...rowLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const cleanBase = filename.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('download', `DA_ATI_Organized_${cleanBase}_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}


/**
 * Export records in the official DA-ATI Multi-Year Matrix layout (2024, 2025, 2026 columns)
 */
export function exportMultiYearMatrixCsv(records: TrainingRecord[], customFilename?: string): void {
  const map = new Map<
    string,
    {
      name: string;
      position: string;
      office: string;
      y2024: string[];
      y2025: string[];
      y2026: string[];
      totalHours: number;
    }
  >();

  records.forEach((r) => {
    const key = (r.employeeName || '').toLowerCase().trim();
    if (!key) return;
    if (!map.has(key)) {
      map.set(key, {
        name: r.employeeName,
        position: r.jobTitle,
        office: r.department,
        y2024: [],
        y2025: [],
        y2026: [],
        totalHours: 0,
      });
    }
    const emp = map.get(key)!;
    emp.totalHours += r.durationHours;
    const year = (r.startDate || '').slice(0, 4);
    const courseEntry = `${r.courseTitle} (${r.durationHours}h - ${r.category})`;
    if (year === '2024') emp.y2024.push(courseEntry);
    else if (year === '2025') emp.y2025.push(courseEntry);
    else if (year === '2026') emp.y2026.push(courseEntry);
    else emp.y2024.push(courseEntry);
  });

  const sortedEmployees = Array.from(map.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  const headers = [
    'No.',
    'Employee Name',
    'Position / Designation',
    'Office / Division / Station',
    '2024 Trainings Undertaken',
    '2025 Trainings Undertaken',
    '2026 Trainings Undertaken',
    'Total Completed Hours',
  ];

  const headerLine = headers.map(escapeCsvField).join(',');

  const rows = sortedEmployees.map((emp, idx) =>
    [
      idx + 1,
      escapeCsvField(emp.name),
      escapeCsvField(emp.position),
      escapeCsvField(emp.office),
      escapeCsvField(emp.y2024.join('; ') || '—'),
      escapeCsvField(emp.y2025.join('; ') || '—'),
      escapeCsvField(emp.y2026.join('; ') || '—'),
      escapeCsvField(emp.totalHours),
    ].join(',')
  );

  const csvContent = '\uFEFF' + [headerLine, ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const timestamp = new Date().toISOString().split('T')[0];
  const filename = customFilename
    ? (customFilename.endsWith('.csv') ? customFilename : `${customFilename}_${timestamp}.csv`)
    : `DA_ATI_MultiYear_Training_Matrix_${timestamp}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Detect delimiter by counting occurrences across sample lines
 */
export function detectDelimiter(text: string): string {
  const sample = text.slice(0, 8000);
  const commas = (sample.match(/,/g) || []).length;
  const semicolons = (sample.match(/;/g) || []).length;
  const tabs = (sample.match(/\t/g) || []).length;
  const pipes = (sample.match(/\|/g) || []).length;

  if (tabs > commas && tabs > semicolons && tabs > pipes) return '\t';
  if (semicolons > commas && semicolons > tabs && semicolons > pipes) return ';';
  if (pipes > commas && pipes > semicolons && pipes > tabs) return '|';
  return ',';
}

/**
 * Split CSV text into lines, handling multi-line quoted fields
 */
export function splitCsvLines(text: string): string[] {
  const lines: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      current += '"';
      if (inQuotes && nextChar === '"') {
        current += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((char === '\r' && nextChar === '\n') || char === '\n') {
      if (inQuotes) {
        current += '\n';
      } else {
        lines.push(current);
        current = '';
        if (char === '\r') i++; // skip \n
      }
    } else {
      current += char;
    }
  }

  if (current.trim()) {
    lines.push(current);
  }

  return lines;
}

/**
 * Parse a single CSV row into cells respecting quoted values and chosen delimiter
 */
export function parseCsvRow(rowStr: string, delimiter: string = ','): string[] {
  const cells: string[] = [];
  let cell = '';
  let inQuote = false;

  for (let i = 0; i < rowStr.length; i++) {
    const c = rowStr[i];
    const nc = rowStr[i + 1];

    if (c === '"') {
      if (inQuote && nc === '"') {
        cell += '"';
        i++; // Skip escaped double quote
      } else {
        inQuote = !inQuote;
      }
    } else if (c === delimiter && !inQuote) {
      cells.push(cell.trim());
      cell = '';
    } else {
      cell += c;
    }
  }
  cells.push(cell.trim());
  return cells;
}

const MONTH_MAP: Record<string, string> = {
  january: '01', jan: '01',
  february: '02', feb: '02',
  march: '03', mar: '03',
  april: '04', apr: '04',
  may: '05',
  june: '06', jun: '06',
  july: '07', jul: '07',
  august: '08', aug: '08',
  september: '09', sep: '09', sept: '09',
  october: '10', oct: '10',
  november: '11', nov: '11',
  december: '12', dec: '12',
};

/**
 * Robust date parser handling various Philippine public sector / ATI date string patterns:
 * - "September 27, 2023"
 * - "April 04 to 05, 2024"
 * - "August 06 to 08, 2024"
 * - "2024-04-15"
 * - "04/15/2024"
 */
export function parseDateRange(rawDate: string, defaultYear: number = 2024): { startDate: string; completionDate: string } {
  if (!rawDate || !rawDate.trim()) {
    const padYear = defaultYear || 2024;
    return { startDate: `${padYear}-06-01`, completionDate: `${padYear}-06-01` };
  }

  const cleaned = rawDate.replace(/\r/g, '').replace(/\./g, ',').trim();
  const sublines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);

  if (sublines.length > 1) {
    const firstPart = parseDateRange(sublines[0], defaultYear);
    const lastPart = parseDateRange(sublines[sublines.length - 1], defaultYear);
    return {
      startDate: firstPart.startDate,
      completionDate: lastPart.completionDate,
    };
  }

  const targetStr = sublines[0];

  // Excel serial date number pattern: e.g. 45230, 44927
  if (/^\d{4,5}$/.test(targetStr)) {
    const serial = parseInt(targetStr, 10);
    if (serial > 30000 && serial < 70000) {
      const utcDays = Math.floor(serial - 25569);
      const utcValue = utcDays * 86400 * 1000;
      const dateInfo = new Date(utcValue);
      const y = dateInfo.getUTCFullYear();
      const m = String(dateInfo.getUTCMonth() + 1).padStart(2, '0');
      const d = String(dateInfo.getUTCDate()).padStart(2, '0');
      return { startDate: `${y}-${m}-${d}`, completionDate: `${y}-${m}-${d}` };
    }
  }

  // ISO pattern: YYYY-MM-DD
  const isoMatch = targetStr.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const y = isoMatch[1];
    const m = isoMatch[2].padStart(2, '0');
    const d = isoMatch[3].padStart(2, '0');
    return { startDate: `${y}-${m}-${d}`, completionDate: `${y}-${m}-${d}` };
  }

  // Slash pattern: MM/DD/YYYY or DD/MM/YYYY
  const slashMatch = targetStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (slashMatch) {
    let y = slashMatch[3];
    if (y.length === 2) y = '20' + y;
    const m = slashMatch[1].padStart(2, '0');
    const d = slashMatch[2].padStart(2, '0');
    return { startDate: `${y}-${m}-${d}`, completionDate: `${y}-${m}-${d}` };
  }

  const yearMatch = targetStr.match(/\b(20\d\d)\b/);
  const year = yearMatch ? yearMatch[1] : String(defaultYear || 2024);

  // Pattern: "Month D1 to D2, YYYY"
  const singleMonthRange = targetStr.match(/([a-zA-Z]+)\s+(\d{1,2})\s*(?:to|-)\s*(\d{1,2})(?:,?\s*(\d{4}))?/i);
  if (singleMonthRange) {
    const mName = singleMonthRange[1].toLowerCase();
    const mNum = MONTH_MAP[mName] || '06';
    const d1 = singleMonthRange[2].padStart(2, '0');
    const d2 = singleMonthRange[3].padStart(2, '0');
    const y = singleMonthRange[4] || year;
    return {
      startDate: `${y}-${mNum}-${d1}`,
      completionDate: `${y}-${mNum}-${d2}`,
    };
  }

  // Pattern: "Month1 D1 to Month2 D2, YYYY"
  const multiMonthRange = targetStr.match(/([a-zA-Z]+)\s+(\d{1,2})\s*(?:to|-)\s*([a-zA-Z]+)\s+(\d{1,2})(?:,?\s*(\d{4}))?/i);
  if (multiMonthRange) {
    const m1 = MONTH_MAP[multiMonthRange[1].toLowerCase()] || '06';
    const d1 = multiMonthRange[2].padStart(2, '0');
    const m2 = MONTH_MAP[multiMonthRange[3].toLowerCase()] || '06';
    const d2 = multiMonthRange[4].padStart(2, '0');
    const y = multiMonthRange[5] || year;
    return {
      startDate: `${y}-${m1}-${d1}`,
      completionDate: `${y}-${m2}-${d2}`,
    };
  }

  // Pattern: Single date "Month D, YYYY"
  const singleDate = targetStr.match(/([a-zA-Z]+)\s+(\d{1,2})(?:,?\s*(\d{4}))?/i);
  if (singleDate) {
    const mName = singleDate[1].toLowerCase();
    const mNum = MONTH_MAP[mName] || '06';
    const d = singleDate[2].padStart(2, '0');
    const y = singleDate[3] || year;
    return {
      startDate: `${y}-${mNum}-${d}`,
      completionDate: `${y}-${mNum}-${d}`,
    };
  }

  return { startDate: `${year}-06-01`, completionDate: `${year}-06-01` };
}

/**
 * Infer the Agricultural Commodity Program or Pillar based on training title and type
 */
export function inferCategoryFromTitle(title: string, typeOfLd?: string): TrainingCategory {
  const t = title.toLowerCase();
  const ld = (typeOfLd || '').toLowerCase();

  // 1. Agriculture Commodity Pillars
  if (t.includes('rice') || t.includes('palay') || t.includes('inbred') || t.includes('rcef') || t.includes('palaycheck')) {
    return 'Rice';
  }
  if (t.includes('corn') || t.includes('cassava') || t.includes('maize') || t.includes('sorghum') || t.includes('soybean')) {
    return 'Corn and Cassava';
  }
  if (
    t.includes('livestock') ||
    t.includes('poultry') ||
    t.includes('animal') ||
    t.includes('swine') ||
    t.includes('pig') ||
    t.includes('rabbitry') ||
    t.includes('dairy') ||
    t.includes('meat') ||
    t.includes('artificial insemination') ||
    t.includes('african swine') ||
    t.includes('asf') ||
    t.includes('waste management')
  ) {
    return 'Livestock and Poultry';
  }
  if (
    t.includes('cacao') ||
    t.includes('coffee') ||
    t.includes('horticulture') ||
    t.includes('fruit') ||
    t.includes('vegetable') ||
    t.includes('mango') ||
    t.includes('coconut') ||
    t.includes('philgap') ||
    t.includes('gap') ||
    t.includes('high-value') ||
    t.includes('hvcdp')
  ) {
    return 'High-Value Crops (HVCDP)';
  }
  if (
    t.includes('organic') ||
    t.includes('pgs') ||
    t.includes('participatory guarantee') ||
    t.includes('soilless') ||
    t.includes('natural farming') ||
    t.includes('vermi') ||
    t.includes('concoction')
  ) {
    return 'Organic Agriculture';
  }
  if (t.includes('urban') || t.includes('peri-urban') || t.includes('hydroponic') || t.includes('greenhouse')) {
    return 'Urban and Peri-Urban Agriculture';
  }

  // 2. Compliance & Government Regulations
  if (
    t.includes('procurement') ||
    t.includes('philgeps') ||
    t.includes('audit') ||
    t.includes('iso 900') ||
    t.includes('documented information') ||
    t.includes('ra 9184') ||
    t.includes('ra 6713') ||
    t.includes('rraccs') ||
    t.includes('property and supply') ||
    t.includes('saln') ||
    t.includes('civil service')
  ) {
    return 'Compliance & Regulatory';
  }

  // 3. Leadership & Executive Supervision
  if (
    t.includes('leadership') ||
    t.includes('managerial') ||
    t.includes('supervisory') ||
    t.includes('statesmanship') ||
    t.includes('executive') ||
    t.includes('strategic performance') ||
    ld.includes('managerial') ||
    ld.includes('supervisory') ||
    ld.includes('leadership')
  ) {
    return 'Leadership & Management';
  }

  // 4. Occupational Safety and Health
  if (t.includes('safety') || t.includes('bosh') || t.includes('health') || t.includes('mental health') || t.includes('anger')) {
    return 'Health & Safety';
  }

  // 5. Values & Soft Skills
  if (t.includes('values') || t.includes('induction') || t.includes('customer') || t.includes('facilitation') || t.includes('communication') || ld.includes('foundational')) {
    return 'Soft Skills & Communication';
  }

  // 6. GAD
  if (t.includes('gad') || t.includes('gender') || t.includes('safe spaces')) {
    return 'Diversity, Equity & Inclusion';
  }

  return 'Technical & Engineering';
}

/**
 * Infer Operating Center / Department from text clues
 */
export function inferDepartmentFromText(text: string): string {
  const s = text.toLowerCase();
  if (s.includes('mimaropa')) return 'ATI-RTC MIMAROPA';
  if (s.includes('caraga')) return 'ATI-RTC Caraga';
  if (s.includes('rtc xii') || s.includes('rtc 12')) return 'ATI-RTC XII';
  if (s.includes('rtc xi') || s.includes('rtc 11')) return 'ATI-RTC XI';
  if (s.includes('rtc x') || s.includes('rtc 10')) return 'ATI-RTC X';
  if (s.includes('rtc ix') || s.includes('rtc 9')) return 'ATI-RTC IX';
  if (s.includes('rtc viii') || s.includes('rtc 8')) return 'ATI-RTC VIII';
  if (s.includes('rtc vii') || s.includes('rtc 7')) return 'ATI-RTC VII';
  if (s.includes('rtc vi') || s.includes('rtc 6')) return 'ATI-RTC VI';
  if (s.includes('rtc v') || s.includes('rtc 5')) return 'ATI-RTC V';
  if (s.includes('rtc iv-a') || s.includes('rtc iva') || s.includes('calabarzon')) return 'ATI-RTC CALABARZON';
  if (s.includes('rtc iii') || s.includes('rtc 3')) return 'ATI-RTC III';
  if (s.includes('rtc ii') || s.includes('rtc 2')) return 'ATI-RTC II';
  if (s.includes('rtc i') || s.includes('rtc 1')) return 'ATI-RTC I';
  if (s.includes('car') || s.includes('cordillera')) return 'ATI-RTC CAR';
  if (s.includes('central office') || s.includes('co staff')) return 'ATI Central Office';
  return 'ATI Central Office';
}

/**
 * Infer Delivery Mode
 */
export function inferDeliveryMode(title: string): DeliveryMode {
  const t = title.toLowerCase();
  if (t.includes('virtual') || t.includes('online') || t.includes('webinar') || t.includes('zoom') || t.includes('portal')) {
    return 'Virtual Classroom';
  }
  if (t.includes('e-learning') || t.includes('e-extension') || t.includes('moodle') || t.includes('lms')) {
    return 'E-Learning';
  }
  if (t.includes('hybrid')) {
    return 'Hybrid';
  }
  return 'In-Person Workshop';
}

/**
 * Infer Training Provider
 */
export function inferProvider(title: string): string {
  const t = title.toLowerCase();
  if (t.includes('csc') || t.includes('civil service')) return 'Civil Service Commission (CSC)';
  if (t.includes('philgeps') || t.includes('ps-philgeps') || t.includes('cebu pacific') || t.includes('philippine airlines')) {
    return 'PS-PhilGEPS / Official Airline Partner';
  }
  if (t.includes('iso 900') || t.includes('documented information') || t.includes('iqa')) {
    return 'ATI Quality Management Unit';
  }
  if (t.includes('koica') || t.includes('korean')) return 'KOICA Philippines';
  if (t.includes('values restoration') || t.includes('vro')) return 'Council for the Restoration of Filipino Values (CRFV)';
  if (t.includes('dost') || t.includes('pagasa')) return 'DOST-PAGASA';
  if (t.includes('asean') || t.includes('aclp')) return 'ASEAN Secretariat / ACLP';
  return 'Agricultural Training Institute (ATI)';
}

/**
 * Parses Multi-Year Matrix CSV (horizontal yearly columns)
 */
function parseMatrixCsv(
  lines: string[],
  delimiter: string
): AdaptiveCsvParseResult | null {
  let yearRowIdx = -1;
  let subRowIdx = -1;

  for (let i = 0; i < Math.min(lines.length, 25); i++) {
    const r = parseCsvRow(lines[i], delimiter);
    const hasYear = r.some((c) => /^20\d\d$/.test(c.trim()));
    const hasNameCol = r.some((c) => {
      const u = c.toUpperCase().trim();
      return u === 'NAME' || u === 'FIRST NAME';
    });

    if ((hasYear || hasNameCol) && yearRowIdx === -1) {
      yearRowIdx = i;
    }

    const hasTitle = r.some((c) => {
      const u = c.toUpperCase();
      return u.includes('TITLE OF THE TRAINING') || u.includes('TITLE OF TRAINING') || u.includes('TRAINING TITLE');
    });

    if (hasTitle && subRowIdx === -1) {
      subRowIdx = i;
    }
  }

  if (yearRowIdx === -1 || subRowIdx === -1) {
    return null;
  }

  const yearRow = parseCsvRow(lines[yearRowIdx], delimiter);
  const subRow = parseCsvRow(lines[subRowIdx], delimiter);

  let nameCol = -1;
  let firstCol = -1;
  let lastCol = -1;
  let middleCol = -1;
  let suffixCol = -1;
  let posCol = -1;
  let officeCol = -1;

  yearRow.forEach((c, idx) => {
    const norm = c.toUpperCase().trim();
    if (norm === 'NAME' || norm === 'FULL NAME' || norm === 'EMPLOYEE NAME' || norm === 'PERSONNEL') nameCol = idx;
    else if (norm === 'FIRST NAME') firstCol = idx;
    else if (norm === 'MIDDLE NAME' || norm === 'M.I.' || norm === 'MI') middleCol = idx;
    else if (norm === 'LAST NAME' || norm === 'SURNAME') lastCol = idx;
    else if (norm.includes('SUFFIX') || norm.includes('EXT')) suffixCol = idx;
    else if (norm.includes('POSITION') || norm.includes('DESIGNATION') || norm.includes('JOB')) posCol = idx;
    else if (norm.includes('OFFICE') || norm.includes('DIVISION') || norm.includes('STATION') || norm.includes('RTC')) officeCol = idx;
  });

  subRow.forEach((c, idx) => {
    const norm = c.toUpperCase().trim();
    if (posCol === -1 && (norm.includes('POSITION') || norm.includes('DESIGNATION') || norm.includes('JOB'))) posCol = idx;
    if (officeCol === -1 && (norm.includes('OFFICE') || norm.includes('DIVISION') || norm.includes('STATION') || norm.includes('RTC'))) officeCol = idx;
    if (nameCol === -1 && (norm === 'NAME' || norm === 'FULL NAME' || norm === 'EMPLOYEE NAME')) nameCol = idx;
  });

  interface YearBlock {
    year: number;
    titleCol: number;
    dateCol: number;
    typeCol: number;
    hoursCol: number;
  }

  const yearBlocks: YearBlock[] = [];
  for (let col = 0; col < subRow.length; col++) {
    const sub = subRow[col].toUpperCase();
    if (sub.includes('TITLE OF THE TRAINING') || sub.includes('TITLE OF TRAINING') || sub.includes('TRAINING TITLE')) {
      let year = 2024;
      for (let yc = col; yc >= 0; yc--) {
        const match = (yearRow[yc] || '').trim().match(/^(20\d\d)$/);
        if (match) {
          year = parseInt(match[1], 10);
          break;
        }
      }
      yearBlocks.push({
        year,
        titleCol: col,
        dateCol: col + 1,
        typeCol: col + 2,
        hoursCol: col + 3,
      });
    }
  }

  if (yearBlocks.length === 0) return null;

  const batchTag = Date.now().toString(36).slice(-4).toUpperCase();
  const records: TrainingRecord[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  let activeEmployee: { name: string; email: string; id: string; dept: string; jobTitle?: string } | null = null;
  let empCounter = 1;
  let recordCounter = 1;

  const rawRows: string[][] = [];

  for (let rIdx = subRowIdx + 1; rIdx < lines.length; rIdx++) {
    const rawLine = lines[rIdx].trim();
    if (!rawLine) continue;

    const row = parseCsvRow(lines[rIdx], delimiter);
    rawRows.push(row);
    if (!row || row.every((c) => !c.trim())) continue;

    const rowName = nameCol >= 0 ? (row[nameCol] || '').trim() : '';
    const rowFirst = firstCol >= 0 ? (row[firstCol] || '').trim() : '';
    const rowLast = lastCol >= 0 ? (row[lastCol] || '').trim() : '';
    const rowMiddle = middleCol >= 0 ? (row[middleCol] || '').trim() : '';
    const rowSuffix = suffixCol >= 0 ? (row[suffixCol] || '').trim() : '';

    if (rowName || rowFirst || rowLast) {
      let dispName = rowName;
      if (!dispName) {
        if (rowLast && rowFirst) {
          dispName = `${rowLast}, ${rowFirst}${rowMiddle ? ' ' + rowMiddle : ''}${rowSuffix ? ' ' + rowSuffix : ''}`.trim();
        } else {
          dispName = rowFirst || rowLast;
        }
      }

      const cleanSlug = dispName
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '.')
        .replace(/\.+/g, '.')
        .replace(/^\.|\.$/g, '');

      const rowPos = posCol >= 0 ? (row[posCol] || '').trim() : '';
      const rowOffice = officeCol >= 0 ? (row[officeCol] || '').trim() : '';

      activeEmployee = {
        name: dispName,
        email: `${cleanSlug || `staff.${empCounter}`}@ati.da.gov.ph`,
        id: `EMP-ATI-${batchTag}-${1000 + empCounter++}`,
        dept: rowOffice || 'ATI Central Office',
        jobTitle: rowPos || '',
      };
    }

    const rowPos = posCol >= 0 ? (row[posCol] || '').trim() : '';
    const rowOffice = officeCol >= 0 ? (row[officeCol] || '').trim() : '';
    if (activeEmployee) {
      if (rowPos && !activeEmployee.jobTitle) activeEmployee.jobTitle = rowPos;
      if (rowOffice && activeEmployee.dept === 'ATI Central Office') activeEmployee.dept = rowOffice;
    }

    if (!activeEmployee && row[0] && row[0].includes(',')) {
      const col0Name = row[0].trim();
      activeEmployee = {
        name: col0Name,
        email: `${col0Name.toLowerCase().replace(/[^a-z0-9]/g, '.')}.ati@da.gov.ph`,
        id: `EMP-ATI-${batchTag}-${1000 + empCounter++}`,
        dept: 'ATI Central Office',
      };
    }

    if (!activeEmployee) continue;

    for (const b of yearBlocks) {
      const rawTitle = (row[b.titleCol] || '').trim();
      if (!rawTitle) continue;

      const rawDate = (row[b.dateCol] || '').trim();
      const rawType = (row[b.typeCol] || '').trim();
      const rawHours = (row[b.hoursCol] || '').trim();

      const parsedHours = parseFloat(rawHours.replace(/[^0-9.]/g, ''));
      const durationHours = !isNaN(parsedHours) && parsedHours > 0 ? parsedHours : 8.0;

      let typeOfLd: TypeOfLd;
      if (rawType) {
        typeOfLd = normalizeTypeOfLd(rawType);
      } else {
        const lowerTitle = rawTitle.toLowerCase();
        if (lowerTitle.includes('leadership') || lowerTitle.includes('managerial') || lowerTitle.includes('supervisory')) {
          typeOfLd = 'Leadership';
        } else if (lowerTitle.includes('values') || lowerTitle.includes('conduct') || lowerTitle.includes('mental health')) {
          typeOfLd = 'Foundational';
        } else {
          typeOfLd = 'Technical';
        }
      }

      const { startDate, completionDate } = parseDateRange(rawDate, b.year);
      const nowStr = new Date().toISOString().split('T')[0];
      let status: TrainingStatus = 'Completed';
      if (b.year > 2025 || startDate > nowStr) {
        status = 'Scheduled';
      }

      const category = inferCategoryFromTitle(rawTitle, typeOfLd);
      const deliveryMode = inferDeliveryMode(rawTitle);
      const provider = inferProvider(rawTitle);
      const dept = inferDepartmentFromText(rawTitle) || activeEmployee.dept;

      records.push({
        id: `TRN-ATI-${b.year}-${batchTag}-${String(recordCounter++).padStart(4, '0')}`,
        employeeId: activeEmployee.id,
        employeeName: activeEmployee.name,
        employeeEmail: activeEmployee.email,
        department: dept,
        jobTitle: activeEmployee.jobTitle || '',
        courseTitle: rawTitle,
        category,
        provider,
        deliveryMode,
        durationHours,
        startDate,
        completionDate: status === 'Completed' ? completionDate : undefined,
        status,
        score: status === 'Completed' ? 90 : null,
        isMandatory: true,
        typeOfLd,
        notes: rawDate ? `Batch Date: ${rawDate}` : undefined,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return {
    success: records.length > 0,
    records,
    errors,
    warnings,
    totalParsed: records.length,
    detectedFormat: 'DA-ATI Multi-Year Training Matrix (Horizontal)',
    detectedDelimiter: delimiter,
    headerRowIndex: subRowIdx,
    headers: subRow,
    rawRows,
    columnMapping: { name: nameCol, ...yearBlocks.reduce((acc, yb, idx) => ({ ...acc, [`year_${yb.year}_title`]: yb.titleCol }), {}) },
    unmappedColumns: [],
  };
}

/**
 * Universal Adaptive Parser:
 * Intelligently recognizes ANY tabular CSV structure regardless of column order,
 * header names, case, presence of top title rows, or delimiters.
 */
export function parseAdaptiveCsv(
  text: string,
  customColumnMapping?: Record<string, number>,
  customHeaderRowIndex?: number
): AdaptiveCsvParseResult {
  const lines = splitCsvLines(text).filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return {
      success: false,
      records: [],
      errors: ['The uploaded CSV file is empty.'],
      warnings: [],
      totalParsed: 0,
      detectedFormat: 'Empty File',
      detectedDelimiter: ',',
      headerRowIndex: -1,
      headers: [],
      rawRows: [],
      columnMapping: {},
      unmappedColumns: [],
    };
  }

  const delimiter = detectDelimiter(text);

  // First, test for multi-year matrix format if no manual override
  if (!customColumnMapping && customHeaderRowIndex === undefined) {
    const matrixResult = parseMatrixCsv(lines, delimiter);
    if (matrixResult && matrixResult.records.length > 0) {
      return matrixResult;
    }
  }

  // --- Header Row Auto-Detection ---
  let headerRowIndex = customHeaderRowIndex !== undefined ? customHeaderRowIndex : 0;

  if (customHeaderRowIndex === undefined) {
    let bestScore = -1;
    let bestRowIdx = 0;

    const keywords = [
      'name', 'employee', 'personnel', 'staff', 'participant', 'attendee', 'pangalan',
      'course', 'training', 'title', 'program', 'activity', 'seminar', 'workshop', 'topic',
      'hour', 'hours', 'duration', 'hrs', 'time',
      'office', 'department', 'division', 'unit', 'station', 'rtc', 'center',
      'position', 'job', 'designation', 'role',
      'date', 'start', 'completion', 'schedule', 'when',
      'category', 'commodity', 'pillar', 'sector',
      'status', 'mode', 'provider', 'type',
    ];

    for (let i = 0; i < Math.min(lines.length, 25); i++) {
      const row = parseCsvRow(lines[i], delimiter);
      if (row.length < 2) continue;

      let score = 0;
      row.forEach((cell) => {
        const clean = cell.toLowerCase().trim();
        keywords.forEach((k) => {
          if (clean.includes(k)) score += 2;
        });
      });

      if (score > bestScore) {
        bestScore = score;
        bestRowIdx = i;
      }
    }

    if (bestScore > 0) {
      headerRowIndex = bestRowIdx;
    }
  }

  const rawHeaders = parseCsvRow(lines[headerRowIndex], delimiter);
  const normalizedHeaders = rawHeaders.map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, '')
  );

  // --- Adaptive Fuzzy Column Mapping ---
  const colMap: Record<string, number> = { ...customColumnMapping };

  if (!customColumnMapping) {
    normalizedHeaders.forEach((h, idx) => {
      // 1. Employee Name
      if (
        h.includes('employeename') ||
        h.includes('fullname') ||
        h.includes('personnelname') ||
        h.includes('staffname') ||
        h.includes('participantname') ||
        h.includes('pangalan') ||
        (h.includes('name') && !h.includes('course') && !h.includes('training') && !h.includes('office') && !h.includes('unit') && !h.includes('first') && !h.includes('last') && !h.includes('middle') && !h.includes('program'))
      ) {
        if (colMap['employeeName'] === undefined) colMap['employeeName'] = idx;
      }
      else if (h.includes('firstname') || h === 'first') {
        if (colMap['firstName'] === undefined) colMap['firstName'] = idx;
      }
      else if (h.includes('lastname') || h === 'last' || h.includes('surname')) {
        if (colMap['lastName'] === undefined) colMap['lastName'] = idx;
      }
      else if (h.includes('middlename') || h === 'middle' || h === 'mi') {
        if (colMap['middleName'] === undefined) colMap['middleName'] = idx;
      }

      // 2. Training Course Title
      else if (
        h.includes('coursetitle') ||
        h.includes('trainingtitle') ||
        h.includes('titleofthetraining') ||
        h.includes('titleoftraining') ||
        h.includes('trainingprogram') ||
        h.includes('course') ||
        h.includes('training') ||
        h.includes('seminar') ||
        h.includes('workshop') ||
        h.includes('topic') ||
        h.includes('subject') ||
        h.includes('intervention') ||
        (h.includes('title') && !h.includes('job') && !h.includes('position'))
      ) {
        if (colMap['courseTitle'] === undefined) colMap['courseTitle'] = idx;
      }

      // 3. Training Duration / Hours
      else if (
        h.includes('durationhour') ||
        h.includes('durationin') ||
        h.includes('noofhour') ||
        h.includes('numberofhour') ||
        h.includes('traininghour') ||
        h.includes('totalhour') ||
        h.includes('duration') ||
        h.includes('hour') ||
        h.includes('hrs') ||
        h.includes('credithour') ||
        h.includes('units') ||
        h.includes('oras')
      ) {
        if (colMap['durationHours'] === undefined) colMap['durationHours'] = idx;
      }

      // 4. Department / Office / Division
      else if (
        h.includes('department') ||
        h.includes('division') ||
        h.includes('office') ||
        h.includes('operatingunit') ||
        h.includes('station') ||
        h.includes('rtc') ||
        h.includes('center') ||
        h.includes('bureau') ||
        h.includes('branch') ||
        h.includes('unit') ||
        h.includes('location')
      ) {
        if (colMap['department'] === undefined) colMap['department'] = idx;
      }

      // 5. Position / Job Title
      else if (
        h.includes('position') ||
        h.includes('jobtitle') ||
        h.includes('job') ||
        h.includes('designation') ||
        h.includes('role') ||
        h.includes('rank') ||
        h.includes('occupation')
      ) {
        if (colMap['jobTitle'] === undefined) colMap['jobTitle'] = idx;
      }

      // 6. Commodity Category
      else if (
        h.includes('commodity') ||
        h.includes('category') ||
        h.includes('pillar') ||
        h.includes('sector') ||
        h.includes('field') ||
        h.includes('domain') ||
        h.includes('classification')
      ) {
        if (colMap['category'] === undefined) colMap['category'] = idx;
      }

      // 7. Dates
      else if (h.includes('startdate') || h.includes('datefrom') || h.includes('trainingdate') || h.includes('dateoftraining') || (h.includes('date') && !h.includes('end') && !h.includes('completion'))) {
        if (colMap['startDate'] === undefined) colMap['startDate'] = idx;
      }
      else if (h.includes('completiondate') || h.includes('enddate') || h.includes('dateto') || h.includes('finished') || h.includes('completion')) {
        if (colMap['completionDate'] === undefined) colMap['completionDate'] = idx;
      }

      // 8. Status & Delivery Mode
      else if (h.includes('status') || h.includes('remarks') || h.includes('state')) {
        if (colMap['status'] === undefined) colMap['status'] = idx;
      }
      else if (h.includes('mode') || h.includes('delivery') || h.includes('modality') || h.includes('method')) {
        if (colMap['deliveryMode'] === undefined) colMap['deliveryMode'] = idx;
      }

      // 9. Provider & Type of L&D
      else if (h.includes('provider') || h.includes('organizer') || h.includes('sponsor') || h.includes('conducted')) {
        if (colMap['provider'] === undefined) colMap['provider'] = idx;
      }
      else if (h.includes('type') && (h.includes('ld') || h.includes('learning') || h.includes('competency'))) {
        if (colMap['typeOfLd'] === undefined) colMap['typeOfLd'] = idx;
      }
      else if (h.includes('email') || h.includes('mail')) {
        if (colMap['employeeEmail'] === undefined) colMap['employeeEmail'] = idx;
      }
    });

    // Fallbacks if specific headers were missed
    if (colMap['employeeName'] === undefined && colMap['firstName'] === undefined) {
      colMap['employeeName'] = 0; // Default to first column
    }
    if (colMap['courseTitle'] === undefined) {
      // Find the second column or next available column
      for (let i = 0; i < rawHeaders.length; i++) {
        if (i !== colMap['employeeName']) {
          colMap['courseTitle'] = i;
          break;
        }
      }
    }
  }

  // Identify unmapped columns
  const mappedIndices = new Set(Object.values(colMap));
  const unmappedColumns = rawHeaders.filter((_, idx) => !mappedIndices.has(idx));

  const records: TrainingRecord[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  const rawRows: string[][] = [];

  let lastKnownEmployee = {
    name: '',
    email: '',
    department: 'ATI Central Office',
    jobTitle: '',
  };

  let rowCounter = 1;

  for (let rowIndex = headerRowIndex + 1; rowIndex < lines.length; rowIndex++) {
    const rawLine = lines[rowIndex].trim();
    if (!rawLine) continue;

    const row = parseCsvRow(rawLine, delimiter);
    rawRows.push(row);
    if (!row || row.every((c) => !c.trim())) continue;

    const lineNum = rowIndex + 1;

    const getVal = (field: string): string => {
      const idx = colMap[field];
      return idx !== undefined && row[idx] !== undefined ? row[idx].trim() : '';
    };

    // Construct Name (either direct or firstName + lastName)
    let empName = getVal('employeeName');
    if (!empName) {
      const fn = getVal('firstName');
      const ln = getVal('lastName');
      const mn = getVal('middleName');
      if (fn || ln) {
        empName = ln && fn ? `${ln}, ${fn}${mn ? ' ' + mn : ''}` : fn || ln;
      }
    }

    // Support grouped personnel carry-over (empty name on line 2, 3...)
    if (!empName && lastKnownEmployee.name) {
      empName = lastKnownEmployee.name;
    }

    let courseTitle = getVal('courseTitle');
    // If course title is empty, search row for the longest text entry as fallback
    if (!courseTitle) {
      const candidateStrings = row
        .map((cell, idx) => ({ text: cell.trim(), idx }))
        .filter((c) => c.text.length > 5 && c.idx !== colMap['employeeName']);
      if (candidateStrings.length > 0) {
        candidateStrings.sort((a, b) => b.text.length - a.text.length);
        courseTitle = candidateStrings[0].text;
      }
    }

    if (!empName && !courseTitle) {
      continue; // Skip noise/blank row
    }

    if (!empName) {
      empName = `Staff Participant ${rowCounter}`;
      warnings.push(`Row ${lineNum}: Missing name — defaulted to "${empName}".`);
    }

    if (!courseTitle) {
      courseTitle = 'General Learning & Development Intervention';
      warnings.push(`Row ${lineNum}: Missing course title for ${empName} — defaulted.`);
    }

    // Update last known employee for consecutive rows
    lastKnownEmployee = {
      name: empName,
      email: getVal('employeeEmail') || lastKnownEmployee.email,
      department: getVal('department') || lastKnownEmployee.department,
      jobTitle: getVal('jobTitle') || lastKnownEmployee.jobTitle,
    };

    // Duration Hours (safely extract numbers from "16 hrs", "8.0", "40 hours")
    const durationRaw = getVal('durationHours').replace(/[^0-9.]/g, '');
    let durationHours = parseFloat(durationRaw);
    if (isNaN(durationHours) || durationHours <= 0) {
      durationHours = 8.0; // Standard 1-day intervention
    }

    // Status
    const statusRaw = getVal('status').toLowerCase();
    let status: TrainingStatus = 'Completed';
    if (statusRaw.includes('progress') || statusRaw.includes('ongoing')) status = 'In Progress';
    else if (statusRaw.includes('sched') || statusRaw.includes('upcoming')) status = 'Scheduled';
    else if (statusRaw.includes('overdue') || statusRaw.includes('late')) status = 'Overdue';

    // Dates
    const rawStartDate = getVal('startDate');
    const rawEndDate = getVal('completionDate');
    const { startDate, completionDate } = parseDateRange(rawStartDate || rawEndDate, 2024);

    // Type of L&D
    const rawType = getVal('typeOfLd');
    const typeOfLd: TypeOfLd = normalizeTypeOfLd(rawType || courseTitle);

    // Category
    const rawCat = getVal('category');
    const category: TrainingCategory = rawCat
      ? (rawCat as TrainingCategory)
      : inferCategoryFromTitle(courseTitle, typeOfLd);

    // Department & Position
    const dept = getVal('department') || inferDepartmentFromText(courseTitle) || lastKnownEmployee.department;
    const jobTitle = getVal('jobTitle') || lastKnownEmployee.jobTitle || '';

    // Provider & Delivery Mode
    const provider = getVal('provider') || inferProvider(courseTitle);
    const rawMode = getVal('deliveryMode');
    const deliveryMode: DeliveryMode = rawMode
      ? (rawMode as DeliveryMode)
      : inferDeliveryMode(courseTitle);

    const emailSlug = empName.toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.');
    const employeeEmail = getVal('employeeEmail') || `${emailSlug}@ati.da.gov.ph`;
    const employeeId = `EMP-ATI-${1000 + rowCounter}`;

    records.push({
      id: `TRN-IMP-${Date.now().toString().slice(-4)}-${rowCounter++}`,
      employeeId,
      employeeName: empName,
      employeeEmail,
      department: dept,
      jobTitle,
      courseTitle,
      category,
      provider,
      deliveryMode,
      durationHours,
      startDate,
      completionDate: status === 'Completed' ? (rawEndDate ? parseDateRange(rawEndDate).completionDate : completionDate) : undefined,
      status,
      score: status === 'Completed' ? 90 : null,
      isMandatory: false,
      typeOfLd,
      notes: (() => {
        const supplementalPieces: string[] = [];
        const directNotes = getVal('notes');
        if (directNotes) supplementalPieces.push(directNotes);
        unmappedColumns.forEach((colName) => {
          const colIdx = rawHeaders.indexOf(colName);
          if (colIdx !== -1 && row[colIdx] && row[colIdx].trim()) {
            supplementalPieces.push(`${colName}: ${row[colIdx].trim()}`);
          }
        });
        return supplementalPieces.length > 0 ? supplementalPieces.join(' • ') : undefined;
      })(),
      updatedAt: new Date().toISOString(),
    });
  }

  return {
    success: records.length > 0,
    records,
    errors,
    warnings,
    totalParsed: records.length,
    detectedFormat:
      delimiter === '\t'
        ? 'Tab-Separated TSV / Clipboard Roster'
        : delimiter === ';'
        ? 'Semicolon-Delimited European CSV'
        : customHeaderRowIndex !== undefined || Object.keys(colMap).length > 4
        ? 'Custom Rearranged Tabular CSV'
        : 'Auto-Adapted Tabular CSV',
    detectedDelimiter: delimiter,
    headerRowIndex,
    headers: rawHeaders,
    rawRows,
    columnMapping: colMap,
    unmappedColumns,
  };
}

/**
 * Universal CSV Parser: Primary entry point adapting ANY uploaded CSV format
 */
export function parseCsvContent(text: string): {
  success: boolean;
  records: TrainingRecord[];
  errors: string[];
  totalParsed: number;
} {
  const result = parseAdaptiveCsv(text);
  return {
    success: result.success,
    records: result.records,
    errors: [...result.errors, ...result.warnings],
    totalParsed: result.totalParsed,
  };
}

// --- Sample Templates for Quick User Testing of Varied Formats ---

export function generateSampleCsvTemplate(): string {
  const sampleRows = [
    [
      'TRN-ATI-2024-001',
      'RECOTER, REMELYN Retorico',
      'remelyn.recoter@ati.da.gov.ph',
      'ATI Central Office',
      '',
      'Foundations of Agriculture and Fisheries Extension (AFE) Governance',
      'Rice',
      'ATI Capacity Development Division',
      'In-Person Workshop',
      '32',
      '2024-04-15',
      '2024-04-19',
      'Completed',
      'Yes',
      'Technical',
      'Core capacity training for ATI leads',
    ],
    [
      'TRN-ATI-2024-002',
      'TOLERO, JONALYN Trinidad',
      'jonalyn.tolero@ati.da.gov.ph',
      'ATI-RTC CALABARZON',
      '',
      'Skills Enhancement Training Workshop on ISO 9001:2015 Documented Information Control',
      'Compliance & Regulatory',
      'ATI Quality Management Unit',
      'In-Person Workshop',
      '16',
      '2024-04-04',
      '2024-04-05',
      'Completed',
      'Yes',
      'Technical',
      'Quality management system compliance',
    ],
    [
      'TRN-ATI-2025-003',
      'RAGUA, MARY ANNE Gabriel',
      'maryanne.ragua@ati.da.gov.ph',
      'ATI Central Office',
      '',
      'Orientation on Updated 2017 Rules on Administrative Cases in Civil Service',
      'Compliance & Regulatory',
      'Civil Service Commission (CSC)',
      'Virtual Classroom',
      '8',
      '2025-08-27',
      '2025-08-27',
      'Completed',
      'Yes',
      'Foundational',
      'Civil service rules compliance',
    ],
  ];

  return [CSV_HEADERS.join(','), ...sampleRows.map((r) => r.map(escapeCsvField).join(','))].join('\r\n');
}

export function generateDaAtiMatrixCsvTemplate(): string {
  const lineYear = `,,,,NAME ,FIRST NAME,MIDDLE NAME,LAST NAME,SUFFIX/EXTENSION NAME,M.I.,2024,,,,2025,,,,2026,,,`;
  const lineSub = `,,,,,,,,,,TITLE OF THE TRAINING,DATE OF TRAINING,TYPE OF L&D,NO. OF HOURS,TITLE OF THE TRAINING,DATE OF TRAINING,TYPE OF L&D,NO. OF HOURS,TITLE OF THE TRAINING,DATE OF TRAINING,TYPE OF L&D,NO. OF HOURS`;

  const rows = [
    lineYear,
    lineSub,
    `"RECOTER, REMELYN Retorico",,,,RECOTER, REMELYN,Retorico,RECOTER,,R.,,,,,,,,,,,,`,
    `"RAGUA, MARY ANNE Gabriel",,,,RAGUA, MARY ANNE,Gabriel,RAGUA,,G.,Skills Enhancement Training Workshop on ISO 9001:2015 Documented Information Control,"April 04 to 05, 2024",Technical,16,Orientation on the Updated 2017 Revised Rules on Administrative Cases in the Civil Service,"August 27, 2025",Foundational,8,,,`,
    `,,,,,,,,,,GFA Online Cebu Pacific Portal Training and Product Update PS-Client Learning Engagement,"July 17, 2024",Technical,8,,,,,,,,`,
    `"NILO, ARLENE GEMINIANA Siapno",,,,NILO, ARLENE GEMINIANA,Siapno,NILO,,S.,Foundations of Agriculture and Fisheries Extension (AFE) Governance: Policy, Planning, Monitoring and Evaluation,"April 15 to 19, 2024",Technical,32,Training on Statesmanship Summit V: Gathering of Nobles,"April 23 to 25, 2025",Leadership,20,,,`,
    `,,,,,,,,,,Internal Control System for Property and Supply Management (Appraisal & Disposal),"September 11 to 13, 2024",Technical,24,Anger Management,"June 18, 2025",Foundational,4,,,`,
    `,,,,,,,,,,,,,,Mental Health - Its Importance and Management,"May 07, 2025",Foundational,4,,,`,
    `"TOLERO, JONALYN Trinidad",,,,TOLERO, JONALYN,Trinidad,TOLERO,,T.,Skill Enhancement Training Workshop on ISO 9001:2015 Documented Information Control,"April 04 to 05, 2024",Technical,16,Values Restoration Officers Training of Trainers - Phase 2,"April 08 to 11, 2025",Foundational,32,,,`,
    `,,,,,,,,,,Strategic Performance Management System and Other HR Policies,"May 07 to 08, 2024",Technical,16,Basic Customer Tools,"March 19, 2025",Foundational,4,,,`,
    `,,,,,,,,,,Public Induction Seminar,"June 26 to 27, 2024",Foundational,16,RA 6713 Code of Conduct & Ethical Standards,"September 18, 2025",Foundational,8,,,`,
  ];

  return rows.join('\r\n');
}

export function generateRearrangedColumnsCsvTemplate(): string {
  const headers = [
    'Participant Full Name',
    'Division / Operating Office',
    'Designation / Rank',
    'Title of Course / Workshop',
    'Commodity Pillar',
    'Training Duration in Hours',
    'Date Started',
    'Date Finished',
    'Remarks / Status',
  ];

  const rows = [
    [
      'Carlos M. Dizon',
      'ATI-RTC III Central Luzon',
      '',
      'Integrated Inbred Rice Seed Production and PalayCheck System',
      'Rice',
      '40 hrs',
      '2024-03-11',
      '2024-03-15',
      'Completed',
    ],
    [
      'Maria Cristina Santos',
      'ATI-RTC CALABARZON',
      '',
      'Swine Biosecurity, Waste Management & ASF Prevention Workshop',
      'Livestock and Poultry',
      '24',
      '2024-05-20',
      '2024-05-22',
      'Completed',
    ],
    [
      'Rodrigo T. Mendoza',
      'ATI-RTC CAR Cordillera',
      '',
      'Specialty Arabica Coffee Cupping & High-Value Horticultural Management',
      'High-Value Crops (HVCDP)',
      '32.0',
      '2024-06-18',
      '2024-06-21',
      'Completed',
    ],
    [
      'Leila P. Bautista',
      'ATI Central Office',
      '',
      'Participatory Guarantee System (PGS) Peer Reviewer and Organic Certification',
      'Organic Agriculture',
      '40',
      '2024-07-08',
      '2024-07-12',
      'Completed',
    ],
  ];

  return [headers.join(','), ...rows.map((r) => r.map(escapeCsvField).join(','))].join('\r\n');
}

export function generateMinimalRosterCsvTemplate(): string {
  const headers = ['Staff Member', 'Training Course', 'No. of Hours', 'Center Location'];
  const rows = [
    ['Elena V. Ramos', 'Hydroponics & Urban Mushroom Cultivation System', '16 hrs', 'ATI-RTC NCR'],
    ['Danilo S. Cruz', 'Cassava Quality Flour Processing & Corn Seed Quality Management', '24 hrs', 'ATI-RTC II Cagayan Valley'],
    ['Grace A. Fernandez', 'Hybrid Rice Production & Palayamanan Farm System', '40 hrs', 'ATI-RTC VI Western Visayas'],
  ];

  return [headers.join(','), ...rows.map((r) => r.map(escapeCsvField).join(','))].join('\r\n');
}
