import XLSX from 'xlsx-js-style';
import { TrainingRecord } from '../types';
import { COMMODITY_CATEGORIES } from '../data/mockRecords';

export type ExportArrangement = 'crosstab' | 'grouped' | 'tabular';

export const CATEGORY_SHEET_NAMES: Record<string, string> = {
  'Rice': 'Rice Program',
  'Corn and Cassava': 'Corn & Cassava',
  'Livestock and Poultry': 'Livestock & Poultry',
  'High-Value Crops (HVCDP)': 'High-Value Crops',
  'Organic Agriculture': 'Organic Agriculture',
  'Urban and Peri-Urban Agriculture': 'Urban Agriculture',
};

// --- Shared Color Palette & Styles for Clean, Well-Organized Sheets ---
const COLOR_DARK_GREEN = '0D281E'; // DA-ATI primary executive green
const COLOR_WHITE = 'FFFFFF';
const COLOR_GOLD_ACCENT = 'C5A059'; // DA-ATI harvest gold
const COLOR_SOFT_GOLD = 'F7F3E8'; // Warm ivory highlight
const COLOR_BANNER_BG = 'EAEFE7'; // Soft sage banner
const COLOR_BORDER = 'D8D8D8';

const STYLE_MAIN_TITLE = {
  font: { name: 'Calibri', sz: 14, bold: true, color: { rgb: '071710' } },
  alignment: { vertical: 'center', horizontal: 'left' },
};

const STYLE_SUB_TITLE = {
  font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '3D4F45' } },
  alignment: { vertical: 'center', horizontal: 'left' },
};

const STYLE_META = {
  font: { name: 'Calibri', sz: 9, italic: true, color: { rgb: '666666' } },
  alignment: { vertical: 'center', horizontal: 'left' },
};

const STYLE_SECTION_HEADER = {
  font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: COLOR_DARK_GREEN } },
  fill: { fgColor: { rgb: COLOR_BANNER_BG } },
  alignment: { vertical: 'center', horizontal: 'left' },
  border: {
    top: { style: 'thin', color: { rgb: COLOR_GOLD_ACCENT } },
    bottom: { style: 'thin', color: { rgb: COLOR_GOLD_ACCENT } },
  },
};

const STYLE_TABLE_HEADER = {
  font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: COLOR_WHITE } },
  fill: { fgColor: { rgb: COLOR_DARK_GREEN } },
  alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  border: {
    top: { style: 'medium', color: { rgb: '071710' } },
    bottom: { style: 'medium', color: { rgb: '071710' } },
    left: { style: 'thin', color: { rgb: '1E4232' } },
    right: { style: 'thin', color: { rgb: '1E4232' } },
  },
};

const STYLE_DATA_TEXT = {
  font: { name: 'Calibri', sz: 10 },
  alignment: { vertical: 'center', horizontal: 'left' },
  border: {
    bottom: { style: 'thin', color: { rgb: COLOR_BORDER } },
    left: { style: 'thin', color: { rgb: 'F0F0F0' } },
    right: { style: 'thin', color: { rgb: 'F0F0F0' } },
  },
};

const STYLE_DATA_NAME = {
  font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0A1F17' } },
  alignment: { vertical: 'center', horizontal: 'left' },
  border: {
    bottom: { style: 'thin', color: { rgb: COLOR_BORDER } },
    left: { style: 'thin', color: { rgb: 'F0F0F0' } },
    right: { style: 'thin', color: { rgb: 'F0F0F0' } },
  },
};

const STYLE_DATA_CENTER = {
  font: { name: 'Calibri', sz: 10 },
  alignment: { horizontal: 'center', vertical: 'center' },
  border: {
    bottom: { style: 'thin', color: { rgb: COLOR_BORDER } },
    left: { style: 'thin', color: { rgb: 'F0F0F0' } },
    right: { style: 'thin', color: { rgb: 'F0F0F0' } },
  },
};

// Middle-aligned hour cell formatting per user instruction
const STYLE_HOUR_CELL = {
  font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: COLOR_DARK_GREEN } },
  alignment: { horizontal: 'center', vertical: 'center' },
  border: {
    bottom: { style: 'thin', color: { rgb: COLOR_BORDER } },
    left: { style: 'thin', color: { rgb: 'F0F0F0' } },
    right: { style: 'thin', color: { rgb: 'F0F0F0' } },
  },
  numFmt: '#,##0.0',
};

const STYLE_COMPLIANT_BADGE = {
  font: { name: 'Calibri', sz: 9, bold: true, color: { rgb: '0E5A36' } },
  fill: { fgColor: { rgb: 'E2F4EB' } },
  alignment: { horizontal: 'center', vertical: 'center' },
  border: {
    bottom: { style: 'thin', color: { rgb: COLOR_BORDER } },
  },
};

const STYLE_PENDING_BADGE = {
  font: { name: 'Calibri', sz: 9, bold: true, color: { rgb: '8B5E0D' } },
  fill: { fgColor: { rgb: 'FDF4E1' } },
  alignment: { horizontal: 'center', vertical: 'center' },
  border: {
    bottom: { style: 'thin', color: { rgb: COLOR_BORDER } },
  },
};

const STYLE_TOTAL_ROW = {
  font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '071710' } },
  fill: { fgColor: { rgb: COLOR_SOFT_GOLD } },
  alignment: { vertical: 'center', horizontal: 'left' },
  border: {
    top: { style: 'thin', color: { rgb: COLOR_GOLD_ACCENT } },
    bottom: { style: 'double', color: { rgb: COLOR_DARK_GREEN } },
  },
};

const STYLE_TOTAL_HOUR_CELL = {
  font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: COLOR_DARK_GREEN } },
  fill: { fgColor: { rgb: COLOR_SOFT_GOLD } },
  alignment: { horizontal: 'center', vertical: 'center' },
  border: {
    top: { style: 'thin', color: { rgb: COLOR_GOLD_ACCENT } },
    bottom: { style: 'double', color: { rgb: COLOR_DARK_GREEN } },
  },
  numFmt: '#,##0.0',
};

/**
 * Creates a dedicated individual sheet for a single Commodity Category.
 * Bold titles, middle-aligned hours, distinct tracking format.
 */
export function buildIndividualCategorySheet(categoryName: string, records: TrainingRecord[]): XLSX.WorkSheet {
  const catRecords = records
    .filter((r) => r.category === categoryName)
    .sort((a, b) => a.employeeName.localeCompare(b.employeeName) || a.courseTitle.localeCompare(b.courseTitle));

  const totalCount = catRecords.length;
  const totalHours = catRecords.reduce((sum, r) => sum + r.durationHours, 0);
  const uniquePersonnel = new Set(catRecords.map((r) => r.employeeName)).size;
  const now = new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });

  const headers = [
    'No.',
    'Personnel Full Name',
    'Division / Office',
    'Position Title',
    'Training Course Title',
    'Delivery Mode',
    'Training Hours',
    'Start Date',
    'Completion Date',
    'Training Status',
    'Training Provider',
  ];

  const rows: (string | number | XLSX.CellObject)[][] = catRecords.map((r, idx) => [
    idx + 1,
    r.employeeName,
    r.department,
    r.jobTitle,
    r.courseTitle,
    r.deliveryMode,
    r.durationHours,
    r.startDate,
    r.completionDate || '',
    r.status,
    r.provider,
  ]);

  const hasData = totalCount > 0;
  const lastRow = hasData ? 4 + totalCount : 5;

  const totalRow: (string | number | XLSX.CellObject)[] = [
    { t: 'n', f: hasData ? `COUNTA(A5:A${lastRow})` : '0', v: totalCount },
    `TOTAL ${categoryName.toUpperCase()} PARTICIPANTS`,
    '',
    '',
    '',
    'TOTAL PROGRAM HOURS:',
    { t: 'n', f: hasData ? `SUM(G5:G${lastRow})` : '0', v: totalHours },
    '',
    '',
    {
      t: 's',
      f: hasData ? `COUNTIF(J5:J${lastRow}, "Completed")&" Completed"` : '"0 Completed"',
      v: `${catRecords.filter((r) => r.status === 'Completed').length} Completed`,
    },
    '',
  ];

  const sheetData: (string | number | XLSX.CellObject)[][] = [
    [`AGRICULTURAL TRAINING INSTITUTE - ${categoryName.toUpperCase()} PROGRAM`],
    [`OFFICIAL COMMODITY ROSTER, COURSE INTERVENTIONS & TRACKING`],
    [`Generated: ${now} | Enrolled: ${uniquePersonnel} Personnel | Total Hours Delivered: ${totalHours} hrs`],
    [],
    headers,
    ...(hasData
      ? rows
      : [[1, 'No training records logged yet for this category', '', '', '', '', 0, '', '', '', '']]),
    [],
    totalRow,
  ];

  const ws = XLSX.utils.aoa_to_sheet(sheetData);

  // Main titles
  ws['A1'].s = STYLE_MAIN_TITLE;
  ws['A2'].s = STYLE_SUB_TITLE;
  ws['A3'].s = STYLE_META;

  // Header row (Row 5 -> index 4)
  for (let c = 0; c < headers.length; c++) {
    const addr = XLSX.utils.encode_cell({ r: 4, c });
    if (ws[addr]) ws[addr].s = STYLE_TABLE_HEADER;
  }

  // Data rows (Row 5 to lastRow)
  for (let r = 5; r <= lastRow; r++) {
    const rowIdx = r - 1;
    const addrNo = XLSX.utils.encode_cell({ r: rowIdx, c: 0 });
    if (ws[addrNo]) ws[addrNo].s = STYLE_DATA_CENTER;

    const addrName = XLSX.utils.encode_cell({ r: rowIdx, c: 1 });
    if (ws[addrName]) ws[addrName].s = STYLE_DATA_NAME;

    for (let c = 2; c <= 4; c++) {
      const addr = XLSX.utils.encode_cell({ r: rowIdx, c });
      if (ws[addr]) ws[addr].s = STYLE_DATA_TEXT;
    }

    const addrMode = XLSX.utils.encode_cell({ r: rowIdx, c: 5 });
    if (ws[addrMode]) ws[addrMode].s = STYLE_DATA_CENTER;

    // Col 6: Training Hours -> Middle aligned!
    const addrHour = XLSX.utils.encode_cell({ r: rowIdx, c: 6 });
    if (ws[addrHour]) ws[addrHour].s = STYLE_HOUR_CELL;

    const addrStart = XLSX.utils.encode_cell({ r: rowIdx, c: 7 });
    if (ws[addrStart]) ws[addrStart].s = STYLE_DATA_CENTER;

    const addrEnd = XLSX.utils.encode_cell({ r: rowIdx, c: 8 });
    if (ws[addrEnd]) ws[addrEnd].s = STYLE_DATA_CENTER;

    const addrStatus = XLSX.utils.encode_cell({ r: rowIdx, c: 9 });
    if (ws[addrStatus]) ws[addrStatus].s = STYLE_DATA_CENTER;

    const addrProv = XLSX.utils.encode_cell({ r: rowIdx, c: 10 });
    if (ws[addrProv]) ws[addrProv].s = STYLE_DATA_TEXT;
  }

  // Total row (at lastRow + 2)
  const totalRowIdx = lastRow + 1;
  for (let c = 0; c < headers.length; c++) {
    const addr = XLSX.utils.encode_cell({ r: totalRowIdx, c });
    if (ws[addr]) {
      if (c === 6) {
        ws[addr].s = STYLE_TOTAL_HOUR_CELL; // Middle-aligned total hour!
      } else {
        ws[addr].s = STYLE_TOTAL_ROW;
      }
    }
  }

  ws['!cols'] = [
    { wch: 6 },
    { wch: 32 },
    { wch: 28 },
    { wch: 28 },
    { wch: 44 },
    { wch: 20 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 16 },
    { wch: 28 },
  ];

  return ws;
}

/**
 * Creates the Cross-Tabulation Matrix (Rows: Names × Columns: Categories)
 * Bold headers, middle-aligned hours, organized summary row with formulas.
 */
export function buildCrossTabSheet(records: TrainingRecord[]): XLSX.WorkSheet {
  const employeeMap = new Map<
    string,
    {
      name: string;
      email: string;
      department: string;
      position: string;
      categoryHours: Record<string, number>;
      totalHours: number;
    }
  >();

  records.forEach((r) => {
    const key = r.employeeName;
    const existing = employeeMap.get(key) || {
      name: r.employeeName,
      email: r.employeeEmail || '',
      department: r.department,
      position: r.jobTitle,
      categoryHours: {
        Rice: 0,
        'Corn and Cassava': 0,
        'Livestock and Poultry': 0,
        'High-Value Crops (HVCDP)': 0,
        'Organic Agriculture': 0,
        'Urban and Peri-Urban Agriculture': 0,
      },
      totalHours: 0,
    };

    if (existing.categoryHours[r.category] !== undefined) {
      existing.categoryHours[r.category] += r.durationHours;
    } else {
      existing.categoryHours[r.category] = (existing.categoryHours[r.category] || 0) + r.durationHours;
    }
    existing.totalHours += r.durationHours;
    employeeMap.set(key, existing);
  });

  const employees = Array.from(employeeMap.values()).sort(
    (a, b) => b.totalHours - a.totalHours || a.name.localeCompare(b.name)
  );

  const headers = [
    'No.',
    'Personnel Full Name',
    'Division / Office',
    'Position Title',
    'Rice (hrs)',
    'Corn & Cassava (hrs)',
    'Livestock & Poultry (hrs)',
    'High-Value Crops (hrs)',
    'Organic Agri (hrs)',
    'Urban Agri (hrs)',
    'Total Hours',
    'CSC 40-Hr Compliance',
  ];

  const now = new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });

  const rows: (string | number | XLSX.CellObject)[][] = employees.map((emp, idx) => {
    const rowNum = 5 + idx; // Data starts at Row 5
    const rice = emp.categoryHours['Rice'] || 0;
    const corn = emp.categoryHours['Corn and Cassava'] || 0;
    const livestock = emp.categoryHours['Livestock and Poultry'] || 0;
    const hvcdp = emp.categoryHours['High-Value Crops (HVCDP)'] || 0;
    const organic = emp.categoryHours['Organic Agriculture'] || 0;
    const urban = emp.categoryHours['Urban and Peri-Urban Agriculture'] || 0;

    return [
      idx + 1,
      emp.name,
      emp.department,
      emp.position,
      rice > 0 ? rice : 0,
      corn > 0 ? corn : 0,
      livestock > 0 ? livestock : 0,
      hvcdp > 0 ? hvcdp : 0,
      organic > 0 ? organic : 0,
      urban > 0 ? urban : 0,
      {
        t: 'n',
        f: `SUM(E${rowNum}:J${rowNum})`,
        v: emp.totalHours,
      },
      {
        t: 's',
        f: `IF(K${rowNum}>=40, "COMPLIANT", "PENDING")`,
        v: emp.totalHours >= 40 ? 'COMPLIANT' : 'PENDING',
      },
    ];
  });

  const lastDataRow = 4 + employees.length;
  const totalRow: (string | number | XLSX.CellObject)[] = [
    { t: 'n', f: `COUNTA(A5:A${lastDataRow})`, v: employees.length },
    'TOTAL ACTIVE PERSONNEL',
    'DA-ATI RTCs',
    'TOTAL HOURS BY CATEGORY:',
    { t: 'n', f: `SUM(E5:E${lastDataRow})`, v: records.filter((r) => r.category === 'Rice').reduce((s, r) => s + r.durationHours, 0) },
    { t: 'n', f: `SUM(F5:F${lastDataRow})`, v: records.filter((r) => r.category === 'Corn and Cassava').reduce((s, r) => s + r.durationHours, 0) },
    { t: 'n', f: `SUM(G5:G${lastDataRow})`, v: records.filter((r) => r.category === 'Livestock and Poultry').reduce((s, r) => s + r.durationHours, 0) },
    { t: 'n', f: `SUM(H5:H${lastDataRow})`, v: records.filter((r) => r.category === 'High-Value Crops (HVCDP)').reduce((s, r) => s + r.durationHours, 0) },
    { t: 'n', f: `SUM(I5:I${lastDataRow})`, v: records.filter((r) => r.category === 'Organic Agriculture').reduce((s, r) => s + r.durationHours, 0) },
    { t: 'n', f: `SUM(J5:J${lastDataRow})`, v: records.filter((r) => r.category === 'Urban and Peri-Urban Agriculture').reduce((s, r) => s + r.durationHours, 0) },
    { t: 'n', f: `SUM(K5:K${lastDataRow})`, v: records.reduce((s, r) => s + r.durationHours, 0) },
    {
      t: 's',
      f: `COUNTIF(L5:L${lastDataRow}, "*COMPLIANT*")&" Compliant Staff"`,
      v: `${employees.filter((e) => e.totalHours >= 40).length} Compliant Staff`,
    },
  ];

  const ws = XLSX.utils.aoa_to_sheet([
    ['AGRICULTURAL TRAINING INSTITUTE - NAMES & CATEGORIES MATRIX'],
    ['CROSS-TABULATION OF PERSONNEL TRAINING HOURS ACROSS 6 COMMODITY PROGRAMS'],
    [`Generated: ${now} | Scope: ${employees.length} Personnel across 6 Agricultural Pillars`],
    [],
    headers,
    ...rows,
    [],
    totalRow,
  ]);

  // Apply explicit styling to cells
  ws['A1'].s = STYLE_MAIN_TITLE;
  ws['A2'].s = STYLE_SUB_TITLE;
  ws['A3'].s = STYLE_META;

  // Header row (Row 5 -> index 4)
  for (let c = 0; c < headers.length; c++) {
    const addr = XLSX.utils.encode_cell({ r: 4, c });
    if (ws[addr]) {
      ws[addr].s = STYLE_TABLE_HEADER;
    }
  }

  // Data rows (Row 5 to lastDataRow)
  for (let r = 5; r <= lastDataRow; r++) {
    const rowIdx = r - 1;
    const addrNo = XLSX.utils.encode_cell({ r: rowIdx, c: 0 });
    if (ws[addrNo]) ws[addrNo].s = STYLE_DATA_CENTER;

    const addrName = XLSX.utils.encode_cell({ r: rowIdx, c: 1 });
    if (ws[addrName]) ws[addrName].s = STYLE_DATA_NAME;

    for (let c = 2; c <= 3; c++) {
      const addr = XLSX.utils.encode_cell({ r: rowIdx, c });
      if (ws[addr]) ws[addr].s = STYLE_DATA_TEXT;
    }

    // Col 4 to 10: Hours (middle aligned!)
    for (let c = 4; c <= 10; c++) {
      const addr = XLSX.utils.encode_cell({ r: rowIdx, c });
      if (ws[addr]) ws[addr].s = STYLE_HOUR_CELL;
    }

    const addrComp = XLSX.utils.encode_cell({ r: rowIdx, c: 11 });
    if (ws[addrComp]) {
      const isComp = String(ws[addrComp].v).includes('COMPLIANT');
      ws[addrComp].s = isComp ? STYLE_COMPLIANT_BADGE : STYLE_PENDING_BADGE;
    }
  }

  // Total Row (at lastDataRow + 2)
  const totalRowIdx = lastDataRow + 1;
  for (let c = 0; c < headers.length; c++) {
    const addr = XLSX.utils.encode_cell({ r: totalRowIdx, c });
    if (ws[addr]) {
      if (c >= 4 && c <= 10) {
        ws[addr].s = STYLE_TOTAL_HOUR_CELL;
      } else {
        ws[addr].s = STYLE_TOTAL_ROW;
      }
    }
  }

  ws['!cols'] = [
    { wch: 6 },
    { wch: 32 },
    { wch: 28 },
    { wch: 28 },
    { wch: 14 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 24 },
  ];

  return ws;
}

/**
 * Creates the Category-Grouped Sheet (Rows: Categories as headers, Names listed underneath)
 * Bold category titles, middle-aligned hours, clean subtotals.
 */
export function buildCategoryGroupedSheet(records: TrainingRecord[]): XLSX.WorkSheet {
  const rows: (string | number | XLSX.CellObject)[][] = [
    ['AGRICULTURAL TRAINING INSTITUTE - TRAINING RECORDS BY CATEGORY'],
    ['ORGANIZED BY COMMODITY PROGRAM WITH PARTICIPATING PERSONNEL & SUB-TOTALS'],
    [`Generated: ${new Date().toLocaleString('en-PH')}`],
    [],
  ];

  let currentRow = 5;
  const sectionHeaderRows: number[] = [];
  const tableHeaderRows: number[] = [];
  const subtotalRows: number[] = [];
  const dataRows: number[] = [];

  COMMODITY_CATEGORIES.forEach((cat) => {
    const catRecords = records.filter((r) => r.category === cat);
    const catHours = catRecords.reduce((sum, r) => sum + r.durationHours, 0);

    rows.push([
      `COMMODITY PROGRAM: ${cat.toUpperCase()}`,
      `Total Interventions: ${catRecords.length}`,
      `Total Hours: ${catHours} hrs`,
    ]);
    sectionHeaderRows.push(currentRow - 1);
    currentRow++;

    rows.push([
      'No.',
      'Personnel Name',
      'Division / Office',
      'Position Title',
      'Training Course Title',
      'Delivery Mode',
      'Training Hours',
      'Status',
    ]);
    tableHeaderRows.push(currentRow - 1);
    currentRow++;

    const startDataRow = currentRow;

    if (catRecords.length === 0) {
      rows.push(['No training records logged for this commodity program.']);
      currentRow++;
    } else {
      catRecords.forEach((r, idx) => {
        rows.push([
          idx + 1,
          r.employeeName,
          r.department,
          r.jobTitle,
          r.courseTitle,
          r.deliveryMode,
          r.durationHours,
          r.status,
        ]);
        dataRows.push(currentRow - 1);
        currentRow++;
      });

      const endDataRow = currentRow - 1;
      rows.push([
        { t: 'n', f: `COUNTA(A${startDataRow}:A${endDataRow})`, v: catRecords.length },
        `SUBTOTAL FOR ${cat.toUpperCase()}`,
        '',
        '',
        '',
        'SUBTOTAL HOURS:',
        { t: 'n', f: `SUM(G${startDataRow}:G${endDataRow})`, v: catHours },
        { t: 's', f: `COUNTIF(H${startDataRow}:H${endDataRow}, "Completed")&" Completed"`, v: `${catRecords.filter((r) => r.status === 'Completed').length} Completed` },
      ]);
      subtotalRows.push(currentRow - 1);
      currentRow++;
    }

    rows.push([]);
    currentRow++;
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);

  ws['A1'].s = STYLE_MAIN_TITLE;
  ws['A2'].s = STYLE_SUB_TITLE;
  ws['A3'].s = STYLE_META;

  sectionHeaderRows.forEach((rIdx) => {
    for (let c = 0; c < 8; c++) {
      const addr = XLSX.utils.encode_cell({ r: rIdx, c });
      if (ws[addr]) ws[addr].s = STYLE_SECTION_HEADER;
    }
  });

  tableHeaderRows.forEach((rIdx) => {
    for (let c = 0; c < 8; c++) {
      const addr = XLSX.utils.encode_cell({ r: rIdx, c });
      if (ws[addr]) ws[addr].s = STYLE_TABLE_HEADER;
    }
  });

  dataRows.forEach((rIdx) => {
    const addrNo = XLSX.utils.encode_cell({ r: rIdx, c: 0 });
    if (ws[addrNo]) ws[addrNo].s = STYLE_DATA_CENTER;

    const addrName = XLSX.utils.encode_cell({ r: rIdx, c: 1 });
    if (ws[addrName]) ws[addrName].s = STYLE_DATA_NAME;

    for (let c = 2; c <= 4; c++) {
      const addr = XLSX.utils.encode_cell({ r: rIdx, c });
      if (ws[addr]) ws[addr].s = STYLE_DATA_TEXT;
    }

    const addrMode = XLSX.utils.encode_cell({ r: rIdx, c: 5 });
    if (ws[addrMode]) ws[addrMode].s = STYLE_DATA_CENTER;

    const addrHour = XLSX.utils.encode_cell({ r: rIdx, c: 6 });
    if (ws[addrHour]) ws[addrHour].s = STYLE_HOUR_CELL;

    const addrStatus = XLSX.utils.encode_cell({ r: rIdx, c: 7 });
    if (ws[addrStatus]) ws[addrStatus].s = STYLE_DATA_CENTER;
  });

  subtotalRows.forEach((rIdx) => {
    for (let c = 0; c < 8; c++) {
      const addr = XLSX.utils.encode_cell({ r: rIdx, c });
      if (ws[addr]) {
        if (c === 6) {
          ws[addr].s = STYLE_TOTAL_HOUR_CELL;
        } else {
          ws[addr].s = STYLE_TOTAL_ROW;
        }
      }
    }
  });

  ws['!cols'] = [
    { wch: 6 },
    { wch: 32 },
    { wch: 28 },
    { wch: 28 },
    { wch: 44 },
    { wch: 20 },
    { wch: 16 },
    { wch: 18 },
  ];

  return ws;
}

/**
 * Creates the Name-Grouped Sheet (Rows: Employee Names as headers, Categories & courses underneath)
 * Bold employee titles, middle-aligned hours, clean subtotals.
 */
export function buildNameGroupedSheet(records: TrainingRecord[]): XLSX.WorkSheet {
  const employeeNames = Array.from(new Set(records.map((r) => r.employeeName))).sort();

  const rows: (string | number | XLSX.CellObject)[][] = [
    ['AGRICULTURAL TRAINING INSTITUTE - TRAINING RECORDS BY PERSONNEL NAME'],
    ['ORGANIZED BY EMPLOYEE WITH ENROLLED CATEGORIES, ACCOMPLISHMENTS & FORMULAS'],
    [`Generated: ${new Date().toLocaleString('en-PH')}`],
    [],
  ];

  let currentRow = 5;
  const sectionHeaderRows: number[] = [];
  const tableHeaderRows: number[] = [];
  const subtotalRows: number[] = [];
  const dataRows: number[] = [];

  employeeNames.forEach((name) => {
    const empRecords = records.filter((r) => r.employeeName === name);
    const empHours = empRecords.reduce((sum, r) => sum + r.durationHours, 0);
    const sample = empRecords[0];

    rows.push([
      `PERSONNEL: ${name.toUpperCase()}`,
      `Office: ${sample?.department || 'ATI'}`,
      `Position: ${sample?.jobTitle || 'Unassigned'}`,
      `Total Interventions: ${empRecords.length}`,
      `Accumulated: ${empHours} hrs`,
    ]);
    sectionHeaderRows.push(currentRow - 1);
    currentRow++;

    rows.push([
      'No.',
      'Commodity Program / Category',
      'Training Course Title',
      'Start Date',
      'Completion Date',
      'Training Hours',
      'Status',
    ]);
    tableHeaderRows.push(currentRow - 1);
    currentRow++;

    const startDataRow = currentRow;

    empRecords.forEach((r, idx) => {
      rows.push([
        idx + 1,
        r.category,
        r.courseTitle,
        r.startDate,
        r.completionDate || 'Ongoing',
        r.durationHours,
        r.status,
      ]);
      dataRows.push(currentRow - 1);
      currentRow++;
    });

    const endDataRow = currentRow - 1;
    rows.push([
      { t: 'n', f: `COUNTA(A${startDataRow}:A${endDataRow})`, v: empRecords.length },
      `TOTAL FOR ${name.toUpperCase()}`,
      '',
      '',
      'TOTAL HOURS:',
      { t: 'n', f: `SUM(F${startDataRow}:F${endDataRow})`, v: empHours },
      {
        t: 's',
        f: `IF(F${currentRow}>=40, "COMPLIANT", "PENDING")`,
        v: empHours >= 40 ? 'COMPLIANT' : 'PENDING',
      },
    ]);
    subtotalRows.push(currentRow - 1);
    currentRow++;

    rows.push([]);
    currentRow++;
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);

  ws['A1'].s = STYLE_MAIN_TITLE;
  ws['A2'].s = STYLE_SUB_TITLE;
  ws['A3'].s = STYLE_META;

  sectionHeaderRows.forEach((rIdx) => {
    for (let c = 0; c < 7; c++) {
      const addr = XLSX.utils.encode_cell({ r: rIdx, c });
      if (ws[addr]) ws[addr].s = STYLE_SECTION_HEADER;
    }
  });

  tableHeaderRows.forEach((rIdx) => {
    for (let c = 0; c < 7; c++) {
      const addr = XLSX.utils.encode_cell({ r: rIdx, c });
      if (ws[addr]) ws[addr].s = STYLE_TABLE_HEADER;
    }
  });

  dataRows.forEach((rIdx) => {
    const addrNo = XLSX.utils.encode_cell({ r: rIdx, c: 0 });
    if (ws[addrNo]) ws[addrNo].s = STYLE_DATA_CENTER;

    const addrCat = XLSX.utils.encode_cell({ r: rIdx, c: 1 });
    if (ws[addrCat]) ws[addrCat].s = STYLE_DATA_NAME;

    const addrTitle = XLSX.utils.encode_cell({ r: rIdx, c: 2 });
    if (ws[addrTitle]) ws[addrTitle].s = STYLE_DATA_TEXT;

    const addrStart = XLSX.utils.encode_cell({ r: rIdx, c: 3 });
    if (ws[addrStart]) ws[addrStart].s = STYLE_DATA_CENTER;

    const addrEnd = XLSX.utils.encode_cell({ r: rIdx, c: 4 });
    if (ws[addrEnd]) ws[addrEnd].s = STYLE_DATA_CENTER;

    const addrHour = XLSX.utils.encode_cell({ r: rIdx, c: 5 });
    if (ws[addrHour]) ws[addrHour].s = STYLE_HOUR_CELL;

    const addrStatus = XLSX.utils.encode_cell({ r: rIdx, c: 6 });
    if (ws[addrStatus]) ws[addrStatus].s = STYLE_DATA_CENTER;
  });

  subtotalRows.forEach((rIdx) => {
    for (let c = 0; c < 7; c++) {
      const addr = XLSX.utils.encode_cell({ r: rIdx, c });
      if (ws[addr]) {
        if (c === 5) {
          ws[addr].s = STYLE_TOTAL_HOUR_CELL;
        } else if (c === 6) {
          const isComp = String(ws[addr].v).includes('COMPLIANT');
          ws[addr].s = isComp ? STYLE_COMPLIANT_BADGE : STYLE_PENDING_BADGE;
        } else {
          ws[addr].s = STYLE_TOTAL_ROW;
        }
      }
    }
  });

  ws['!cols'] = [
    { wch: 6 },
    { wch: 32 },
    { wch: 44 },
    { wch: 14 },
    { wch: 16 },
    { wch: 16 },
    { wch: 24 },
  ];

  return ws;
}

/**
 * Creates a Clean Tabular Sheet (Columns: Category, Name, Title, Office, Hours, Status...)
 * Bold headers, middle-aligned hours, clean summary row.
 */
export function buildTabularSheet(records: TrainingRecord[], sortBy: 'category' | 'name' = 'category'): XLSX.WorkSheet {
  const sorted = [...records].sort((a, b) => {
    if (sortBy === 'category') {
      return a.category.localeCompare(b.category) || a.employeeName.localeCompare(b.employeeName);
    }
    return a.employeeName.localeCompare(b.employeeName) || a.category.localeCompare(b.category);
  });

  const totalCount = sorted.length;
  const totalHours = sorted.reduce((sum, r) => sum + r.durationHours, 0);

  const headers = [
    'No.',
    'Commodity Category',
    'Personnel Name',
    'Division / Office',
    'Position Title',
    'Training Course Title',
    'Duration (Hours)',
    'Start Date',
    'Completion Date',
    'Status',
    'Provider',
  ];

  const rows: (string | number | XLSX.CellObject)[][] = sorted.map((r, idx) => [
    idx + 1,
    r.category,
    r.employeeName,
    r.department,
    r.jobTitle,
    r.courseTitle,
    r.durationHours,
    r.startDate,
    r.completionDate || '',
    r.status,
    r.provider,
  ]);

  const lastRow = 4 + totalCount; // 1-based index
  const totalRow: (string | number | XLSX.CellObject)[] = [
    { t: 'n', f: `COUNTA(A5:A${lastRow})`, v: totalCount },
    'TOTAL RECORDS',
    '',
    '',
    '',
    'TOTAL TRAINING HOURS:',
    { t: 'n', f: `SUM(G5:G${lastRow})`, v: totalHours },
    '',
    '',
    { t: 's', f: `COUNTIF(J5:J${lastRow}, "Completed")&" Completed"`, v: `${sorted.filter((r) => r.status === 'Completed').length} Completed` },
    '',
  ];

  const ws = XLSX.utils.aoa_to_sheet([
    ['AGRICULTURAL TRAINING INSTITUTE - TRAINING RECORDS ROSTER'],
    [`Generated: ${new Date().toLocaleString('en-PH')}`],
    [],
    headers,
    ...rows,
    [],
    totalRow,
  ]);

  // Main titles
  ws['A1'].s = STYLE_MAIN_TITLE;
  ws['A2'].s = STYLE_META;

  // Header row (Row 4 -> index 3)
  for (let c = 0; c < headers.length; c++) {
    const addr = XLSX.utils.encode_cell({ r: 3, c });
    if (ws[addr]) ws[addr].s = STYLE_TABLE_HEADER;
  }

  // Data rows (Row 5 to lastRow)
  for (let r = 5; r <= lastRow; r++) {
    const rowIdx = r - 1;
    const addrNo = XLSX.utils.encode_cell({ r: rowIdx, c: 0 });
    if (ws[addrNo]) ws[addrNo].s = STYLE_DATA_CENTER;

    const addrCat = XLSX.utils.encode_cell({ r: rowIdx, c: 1 });
    if (ws[addrCat]) ws[addrCat].s = STYLE_DATA_NAME;

    const addrName = XLSX.utils.encode_cell({ r: rowIdx, c: 2 });
    if (ws[addrName]) ws[addrName].s = STYLE_DATA_NAME;

    for (let c = 3; c <= 5; c++) {
      const addr = XLSX.utils.encode_cell({ r: rowIdx, c });
      if (ws[addr]) ws[addr].s = STYLE_DATA_TEXT;
    }

    const addrHour = XLSX.utils.encode_cell({ r: rowIdx, c: 6 });
    if (ws[addrHour]) ws[addrHour].s = STYLE_HOUR_CELL;

    const addrStart = XLSX.utils.encode_cell({ r: rowIdx, c: 7 });
    if (ws[addrStart]) ws[addrStart].s = STYLE_DATA_CENTER;

    const addrEnd = XLSX.utils.encode_cell({ r: rowIdx, c: 8 });
    if (ws[addrEnd]) ws[addrEnd].s = STYLE_DATA_CENTER;

    const addrStatus = XLSX.utils.encode_cell({ r: rowIdx, c: 9 });
    if (ws[addrStatus]) ws[addrStatus].s = STYLE_DATA_CENTER;

    const addrProv = XLSX.utils.encode_cell({ r: rowIdx, c: 10 });
    if (ws[addrProv]) ws[addrProv].s = STYLE_DATA_TEXT;
  }

  // Total row (at lastRow + 2)
  const totalRowIdx = lastRow + 1;
  for (let c = 0; c < headers.length; c++) {
    const addr = XLSX.utils.encode_cell({ r: totalRowIdx, c });
    if (ws[addr]) {
      if (c === 6) {
        ws[addr].s = STYLE_TOTAL_HOUR_CELL;
      } else {
        ws[addr].s = STYLE_TOTAL_ROW;
      }
    }
  }

  ws['!cols'] = [
    { wch: 6 },
    { wch: 30 },
    { wch: 30 },
    { wch: 28 },
    { wch: 28 },
    { wch: 44 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 16 },
    { wch: 28 },
  ];

  return ws;
}

/**
 * EXPORT FOR CATEGORIES:
 * When exporting all categories, EACH CATEGORY HAS ITS OWN SEPARATE SHEET!
 * Users can easily click between Rice, Corn, Livestock, HVCDP, Organic, and Urban tabs.
 */
export function exportCategoriesSpreadsheet(
  records: TrainingRecord[],
  options?: {
    specificCategory?: string;
    arrangement?: ExportArrangement;
  }
): void {
  const wb = XLSX.utils.book_new();
  const specificCategory = options?.specificCategory;
  const targetRecords = specificCategory
    ? records.filter((r) => r.category === specificCategory)
    : records;

  if (specificCategory) {
    // Single category: dedicated category tracking sheet + personnel breakdown
    const sheetName = CATEGORY_SHEET_NAMES[specificCategory] || specificCategory.slice(0, 28);
    const wsCategory = buildIndividualCategorySheet(specificCategory, targetRecords);
    XLSX.utils.book_append_sheet(wb, wsCategory, sheetName);

    const wsGrouped = buildNameGroupedSheet(targetRecords);
    XLSX.utils.book_append_sheet(wb, wsGrouped, 'By Personnel');
  } else {
    // ALL CATEGORIES:
    // Tab 1: Overview Matrix (All personnel x 6 categories with formulas)
    const wsMatrix = buildCrossTabSheet(targetRecords);
    XLSX.utils.book_append_sheet(wb, wsMatrix, 'Categories Overview');

    // Tabs 2 to 7: Each category has its own separate sheet for tracking!
    COMMODITY_CATEGORIES.forEach((cat) => {
      const sheetName = CATEGORY_SHEET_NAMES[cat] || cat.slice(0, 28);
      const wsCat = buildIndividualCategorySheet(cat, targetRecords);
      XLSX.utils.book_append_sheet(wb, wsCat, sheetName);
    });

    // Tab 8: Combined Category Roster
    const wsGrouped = buildCategoryGroupedSheet(targetRecords);
    XLSX.utils.book_append_sheet(wb, wsGrouped, 'All Categories Roster');
  }

  const prefix = specificCategory
    ? `DA_ATI_${specificCategory.replace(/\s+/g, '_')}`
    : `DA_ATI_All_Commodity_Categories_Workbook`;
  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${prefix}_${dateStr}.xlsx`);
}

/**
 * EXPORT FOR NAMES:
 * Dedicated export for Personnel Names with selectable arrangement.
 */
export function exportNamesSpreadsheet(
  records: TrainingRecord[],
  options?: {
    arrangement?: ExportArrangement;
  }
): void {
  const wb = XLSX.utils.book_new();
  const arrangement = options?.arrangement || 'crosstab';

  if (arrangement === 'crosstab') {
    const wsMatrix = buildCrossTabSheet(records);
    XLSX.utils.book_append_sheet(wb, wsMatrix, 'Names Matrix');
    const wsGrouped = buildNameGroupedSheet(records);
    XLSX.utils.book_append_sheet(wb, wsGrouped, 'By Name Grouped');
  } else if (arrangement === 'grouped') {
    const wsGrouped = buildNameGroupedSheet(records);
    XLSX.utils.book_append_sheet(wb, wsGrouped, 'By Personnel Name');
    const wsMatrix = buildCrossTabSheet(records);
    XLSX.utils.book_append_sheet(wb, wsMatrix, 'Names Matrix');
  } else {
    const wsTabular = buildTabularSheet(records, 'name');
    XLSX.utils.book_append_sheet(wb, wsTabular, 'Names Tabular');
    const wsMatrix = buildCrossTabSheet(records);
    XLSX.utils.book_append_sheet(wb, wsMatrix, 'Names Matrix');
  }

  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `DA_ATI_Names_Export_${arrangement}_${dateStr}.xlsx`);
}

/**
 * Builds the comprehensive combined workbook with both Categories & Names.
 * Every commodity category has its own dedicated sheet for clear tracking!
 */
export function generateOrganizedWorkbook(records: TrainingRecord[]): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  // Tab 1: Names × Categories Cross-Tabulation Matrix
  const wsMatrix = buildCrossTabSheet(records);
  XLSX.utils.book_append_sheet(wb, wsMatrix, 'Categories Overview');

  // Tabs 2 to 7: Each category has its own separate sheet!
  COMMODITY_CATEGORIES.forEach((cat) => {
    const sheetName = CATEGORY_SHEET_NAMES[cat] || cat.slice(0, 28);
    const wsCat = buildIndividualCategorySheet(cat, records);
    XLSX.utils.book_append_sheet(wb, wsCat, sheetName);
  });

  // Tab 8: Grouped by Personnel Name
  const wsNameGrouped = buildNameGroupedSheet(records);
  XLSX.utils.book_append_sheet(wb, wsNameGrouped, 'By Personnel Name');

  // Tab 9: Complete Master Data Roster
  const wsTabular = buildTabularSheet(records, 'category');
  XLSX.utils.book_append_sheet(wb, wsTabular, 'Complete Data Roster');

  return wb;
}

export function exportOrganizedSpreadsheet(
  records: TrainingRecord[],
  filenamePrefix = 'DA_ATI_Categories_and_Names_Spreadsheet'
): void {
  const wb = generateOrganizedWorkbook(records);
  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `${filenamePrefix}_${dateStr}.xlsx`;
  XLSX.writeFile(wb, filename);
}

export function exportFilteredSpreadsheet(
  records: TrainingRecord[],
  title: string,
  filenamePrefix: string
): void {
  const wb = XLSX.utils.book_new();
  const ws = buildTabularSheet(records, 'category');
  XLSX.utils.book_append_sheet(wb, ws, 'Roster');
  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${filenamePrefix}_${dateStr}.xlsx`);
}

export interface UniversalSheetExportData {
  sheetName: string;
  headers: string[];
  rows: (string | number | boolean | null | undefined)[][];
}

/**
 * Builds an impeccably organized, stylized worksheet for ANY arbitrary tabular sheet
 * with DA-ATI brand headers, auto-filter, auto-widths, formatted numbers and zebra striping.
 */
/**
 * Builds an impeccably organized, stylized worksheet for ANY arbitrary tabular sheet
 * with DA-ATI executive brand headers, merged title banner, auto-filter, auto-widths,
 * formatted numbers, zebra striping, and accounting totals row.
 */
export function buildOrganizedGenericSheet(
  sheetData: UniversalSheetExportData,
  sourceFilename: string
): XLSX.WorkSheet {
  const ws: XLSX.WorkSheet = {};
  const { sheetName, headers, rows } = sheetData;
  const colCount = Math.max(headers.length, 1);
  const nowStr = new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });
  const mergeEndCol = Math.max(colCount - 1, 3);

  // Row 1: Executive Title Banner
  ws['A1'] = {
    v: 'AGRICULTURAL TRAINING INSTITUTE • DEPARTMENT OF AGRICULTURE',
    t: 's',
    s: {
      font: { name: 'Calibri', sz: 13, bold: true, color: { rgb: COLOR_DARK_GREEN } },
      fill: { fgColor: { rgb: 'EAEFE7' } },
      alignment: { vertical: 'center', horizontal: 'left' },
    },
  };

  // Row 2: Subtitle / Source info
  ws['A2'] = {
    v: `Universal Data Export • ${sheetName} | Source File: ${sourceFilename}`,
    t: 's',
    s: {
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '2B3F34' } },
      fill: { fgColor: { rgb: 'EAEFE7' } },
      alignment: { vertical: 'center', horizontal: 'left' },
    },
  };

  // Row 3: Meta & Summary Metrics
  ws['A3'] = {
    v: `Export Date: ${nowStr} | Total Records: ${rows.length} | Columns: ${headers.length}`,
    t: 's',
    s: {
      font: { name: 'Calibri', sz: 9, italic: true, color: { rgb: '55665D' } },
      fill: { fgColor: { rgb: 'EAEFE7' } },
      alignment: { vertical: 'center', horizontal: 'left' },
    },
  };

  // Fill in the rest of merged cells in rows 1-3 with background color so the banner is seamless
  for (let r = 0; r <= 2; r++) {
    for (let c = 1; c <= mergeEndCol; c++) {
      const cRef = XLSX.utils.encode_cell({ r, c });
      ws[cRef] = {
        v: '',
        t: 's',
        s: { fill: { fgColor: { rgb: 'EAEFE7' } } },
      };
    }
  }

  // Row 5: Table Headers (0-indexed => Row 4)
  const headerRowIdx = 4;
  headers.forEach((h, cIdx) => {
    const cellRef = XLSX.utils.encode_cell({ r: headerRowIdx, c: cIdx });
    ws[cellRef] = {
      v: h || `Column ${cIdx + 1}`,
      t: 's',
      s: {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: COLOR_WHITE } },
        fill: { fgColor: { rgb: COLOR_DARK_GREEN } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: {
          top: { style: 'medium', color: { rgb: '071710' } },
          bottom: { style: 'medium', color: { rgb: COLOR_GOLD_ACCENT } },
          left: { style: 'thin', color: { rgb: '1E4232' } },
          right: { style: 'thin', color: { rgb: '1E4232' } },
        },
      },
    };
  });

  // Track max characters for auto column widths
  const colWidths: number[] = headers.map((h) => Math.max(String(h || '').length, 12));
  // Track numeric columns and their sums for summary totals
  const numericSums: Record<number, number> = {};
  const isColNumeric: Record<number, boolean> = {};

  headers.forEach((_, cIdx) => {
    let numCount = 0;
    let valCount = 0;
    rows.forEach((r) => {
      const val = r[cIdx];
      if (val !== null && val !== undefined && String(val).trim() !== '') {
        valCount++;
        const str = String(val).trim();
        const num = typeof val === 'number' ? val : parseFloat(str.replace(/,/g, ''));
        if (typeof val === 'number' || (!isNaN(num) && /^-?\d+(\.\d+)?$/.test(str.replace(/,/g, '')))) {
          numCount++;
        }
      }
    });
    if (valCount > 0 && numCount / valCount > 0.6) {
      isColNumeric[cIdx] = true;
      numericSums[cIdx] = 0;
    }
  });

  // Rows 6+: Clean, formatted data rows
  rows.forEach((row, rIdx) => {
    const sheetRowIdx = 5 + rIdx; // 0-indexed => Row 6+
    const isEven = rIdx % 2 === 0;
    const rowBg = isEven ? COLOR_WHITE : 'FAF8F3';

    headers.forEach((_, cIdx) => {
      const cellRef = XLSX.utils.encode_cell({ r: sheetRowIdx, c: cIdx });
      const rawVal = row[cIdx];
      const valStr = rawVal !== null && rawVal !== undefined ? String(rawVal).trim() : '';

      // Update column width estimate
      if (valStr.length > colWidths[cIdx]) {
        colWidths[cIdx] = Math.min(valStr.length, 52);
      }

      const isNumCol = isColNumeric[cIdx];
      const numVal = typeof rawVal === 'number' ? rawVal : parseFloat(valStr.replace(/,/g, ''));
      const isNumber =
        isNumCol &&
        (typeof rawVal === 'number' ||
          (!isNaN(numVal) &&
            valStr.length > 0 &&
            /^-?\d+(\.\d+)?$/.test(valStr.replace(/,/g, '')) &&
            !valStr.startsWith('0') &&
            valStr.length < 15));

      const isDate = /^\d{4}-\d{2}-\d{2}$/.test(valStr) || /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(valStr);

      if (isNumber) {
        numericSums[cIdx] = (numericSums[cIdx] || 0) + numVal;
        ws[cellRef] = {
          v: numVal,
          t: 'n',
          s: {
            font: { name: 'Calibri', sz: 10 },
            fill: { fgColor: { rgb: rowBg } },
            alignment: { horizontal: 'right', vertical: 'center' },
            border: {
              bottom: { style: 'thin', color: { rgb: COLOR_BORDER } },
              left: { style: 'thin', color: { rgb: 'EBEBEB' } },
              right: { style: 'thin', color: { rgb: 'EBEBEB' } },
            },
            numFmt: Number.isInteger(numVal) ? '#,##0' : '#,##0.00',
          },
        };
      } else if (isDate) {
        ws[cellRef] = {
          v: valStr,
          t: 's',
          s: {
            font: { name: 'Calibri', sz: 10 },
            fill: { fgColor: { rgb: rowBg } },
            alignment: { horizontal: 'center', vertical: 'center' },
            border: {
              bottom: { style: 'thin', color: { rgb: COLOR_BORDER } },
              left: { style: 'thin', color: { rgb: 'EBEBEB' } },
              right: { style: 'thin', color: { rgb: 'EBEBEB' } },
            },
          },
        };
      } else {
        ws[cellRef] = {
          v: valStr,
          t: 's',
          s: {
            font: { name: 'Calibri', sz: 10 },
            fill: { fgColor: { rgb: rowBg } },
            alignment: { horizontal: 'left', vertical: 'center' },
            border: {
              bottom: { style: 'thin', color: { rgb: COLOR_BORDER } },
              left: { style: 'thin', color: { rgb: 'EBEBEB' } },
              right: { style: 'thin', color: { rgb: 'EBEBEB' } },
            },
          },
        };
      }
    });
  });

  // Append Accounting Totals Row if any numeric columns exist
  const hasNumericTotals = Object.keys(numericSums).length > 0;
  let finalRowIndex = 5 + rows.length;

  if (hasNumericTotals && rows.length > 0) {
    // Add empty spacer row before totals for clean separation
    finalRowIndex++;
    const totalRowIdx = finalRowIndex;
    finalRowIndex++;

    headers.forEach((_, cIdx) => {
      const cellRef = XLSX.utils.encode_cell({ r: totalRowIdx, c: cIdx });
      if (cIdx === 0) {
        ws[cellRef] = {
          v: `TOTAL (${rows.length} Records)`,
          t: 's',
          s: {
            font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: COLOR_DARK_GREEN } },
            fill: { fgColor: { rgb: COLOR_SOFT_GOLD } },
            alignment: { horizontal: 'left', vertical: 'center' },
            border: {
              top: { style: 'thin', color: { rgb: COLOR_GOLD_ACCENT } },
              bottom: { style: 'double', color: { rgb: COLOR_DARK_GREEN } },
            },
          },
        };
      } else if (isColNumeric[cIdx] && numericSums[cIdx] !== undefined) {
        const sum = numericSums[cIdx];
        ws[cellRef] = {
          v: sum,
          t: 'n',
          s: {
            font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: COLOR_DARK_GREEN } },
            fill: { fgColor: { rgb: COLOR_SOFT_GOLD } },
            alignment: { horizontal: 'right', vertical: 'center' },
            border: {
              top: { style: 'thin', color: { rgb: COLOR_GOLD_ACCENT } },
              bottom: { style: 'double', color: { rgb: COLOR_DARK_GREEN } },
            },
            numFmt: Number.isInteger(sum) ? '#,##0' : '#,##0.00',
          },
        };
      } else {
        ws[cellRef] = {
          v: '',
          t: 's',
          s: {
            fill: { fgColor: { rgb: COLOR_SOFT_GOLD } },
            border: {
              top: { style: 'thin', color: { rgb: COLOR_GOLD_ACCENT } },
              bottom: { style: 'double', color: { rgb: COLOR_DARK_GREEN } },
            },
          },
        };
      }
    });
  }

  // Row heights specification with generous executive spacing
  const rowHeights: { hpt: number }[] = [
    { hpt: 30 }, // Row 1: Executive Title Banner
    { hpt: 20 }, // Row 2: Subtitle
    { hpt: 18 }, // Row 3: Meta & Summary Metrics
    { hpt: 12 }, // Row 4: Clean visual spacer before table headers
    { hpt: 28 }, // Row 5: Table Headers (centered, padded)
  ];
  for (let i = 0; i < rows.length; i++) {
    rowHeights.push({ hpt: 22 }); // Data rows: comfortable executive height
  }
  if (hasNumericTotals && rows.length > 0) {
    rowHeights.push({ hpt: 12 }); // Clean spacer row before total
    rowHeights.push({ hpt: 26 }); // TOTAL row with double underline
  }
  rowHeights.push({ hpt: 16 }); // Bottom margin breathing space
  ws['!rows'] = rowHeights;

  // Merges for top banner
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: mergeEndCol } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: mergeEndCol } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: mergeEndCol } },
  ];

  // Set total worksheet range
  ws['!ref'] = XLSX.utils.encode_range({
    s: { r: 0, c: 0 },
    e: { r: finalRowIndex - 1, c: Math.max(colCount - 1, 0) },
  });

  // Auto column widths with generous padding and space for AutoFilter dropdown icons
  ws['!cols'] = colWidths.map((w, cIdx) => {
    const isNum = isColNumeric[cIdx];
    const headerLen = String(headers[cIdx] || '').length;
    // AutoFilter button takes ~3.5 chars in Excel, plus cell padding
    const minForHeader = headerLen + 5;
    const minW = isNum ? 16 : 14;
    const calculatedWidth = Math.max(w + 5, minForHeader, minW);
    return { wch: Math.min(calculatedWidth, 60) };
  });

  // Margins and Gridlines
  ws['!margins'] = { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0.3, footer: 0.3 };
  ws['!views'] = [{ showGridLines: true }];

  // Auto-filter on the table header row
  ws['!autofilter'] = {
    ref: XLSX.utils.encode_range({
      s: { r: headerRowIdx, c: 0 },
      e: { r: finalRowIndex - 1, c: Math.max(colCount - 1, 0) },
    }),
  };

  return ws;
}

/**
 * Builds a dedicated Overview & Summary sheet for a multi-sheet export
 */
export function buildUniversalExportSummarySheet(
  sheets: UniversalSheetExportData[],
  sourceFilename: string
): XLSX.WorkSheet {
  const ws: XLSX.WorkSheet = {};
  const totalRows = sheets.reduce((acc, s) => acc + s.rows.length, 0);
  const nowStr = new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });

  ws['A1'] = {
    v: 'AGRICULTURAL TRAINING INSTITUTE • UNIVERSAL WORKBOOK AUDIT & SUMMARY',
    t: 's',
    s: {
      font: { name: 'Calibri', sz: 13, bold: true, color: { rgb: COLOR_DARK_GREEN } },
      fill: { fgColor: { rgb: 'EAEFE7' } },
      alignment: { vertical: 'center', horizontal: 'left' },
    },
  };

  ws['A2'] = {
    v: `Source File: ${sourceFilename} | Export Date: ${nowStr}`,
    t: 's',
    s: {
      font: { name: 'Calibri', sz: 9, italic: true, color: { rgb: '55665D' } },
      fill: { fgColor: { rgb: 'EAEFE7' } },
      alignment: { vertical: 'center', horizontal: 'left' },
    },
  };

  ws['A3'] = {
    v: `Total Sheets: ${sheets.length} | Grand Total Records: ${totalRows}`,
    t: 's',
    s: {
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '143A2C' } },
      fill: { fgColor: { rgb: 'EAEFE7' } },
      alignment: { vertical: 'center', horizontal: 'left' },
    },
  };

  for (let r = 0; r <= 2; r++) {
    for (let c = 1; c <= 4; c++) {
      ws[XLSX.utils.encode_cell({ r, c })] = {
        v: '',
        t: 's',
        s: { fill: { fgColor: { rgb: 'EAEFE7' } } },
      };
    }
  }

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 4 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 4 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 4 } },
  ];

  const headers = ['Sheet #', 'Sheet Name', 'Data Rows', 'Columns', 'Detected Headers / Columns'];
  const headerRowIdx = 4;

  headers.forEach((h, cIdx) => {
    const cellRef = XLSX.utils.encode_cell({ r: headerRowIdx, c: cIdx });
    ws[cellRef] = {
      v: h,
      t: 's',
      s: {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: COLOR_WHITE } },
        fill: { fgColor: { rgb: COLOR_DARK_GREEN } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: {
          top: { style: 'medium', color: { rgb: '071710' } },
          bottom: { style: 'medium', color: { rgb: COLOR_GOLD_ACCENT } },
        },
      },
    };
  });

  sheets.forEach((s, idx) => {
    const rowIdx = 5 + idx;
    const isEven = idx % 2 === 0;
    const bg = isEven ? COLOR_WHITE : 'FAF8F3';

    const values = [
      idx + 1,
      s.sheetName,
      s.rows.length,
      s.headers.length,
      s.headers.slice(0, 10).join(', ') + (s.headers.length > 10 ? `... (+${s.headers.length - 10} more)` : ''),
    ];

    values.forEach((v, cIdx) => {
      const cellRef = XLSX.utils.encode_cell({ r: rowIdx, c: cIdx });
      ws[cellRef] = {
        v,
        t: typeof v === 'number' ? 'n' : 's',
        s: {
          font: { name: 'Calibri', sz: 10, bold: cIdx === 1 },
          fill: { fgColor: { rgb: bg } },
          alignment: {
            horizontal: cIdx === 0 || cIdx === 2 || cIdx === 3 ? 'center' : 'left',
            vertical: 'center',
          },
          border: {
            bottom: { style: 'thin', color: { rgb: COLOR_BORDER } },
          },
        },
      };
    });
  });

  ws['!rows'] = [
    { hpt: 30 }, // Row 1 Title
    { hpt: 20 }, // Row 2 Subtitle
    { hpt: 18 }, // Row 3 Meta
    { hpt: 12 }, // Row 4 Spacer
    { hpt: 28 }, // Row 5 Table Headers
    ...sheets.map(() => ({ hpt: 22 })),
    { hpt: 16 }, // Bottom spacer
  ];

  ws['!ref'] = XLSX.utils.encode_range({
    s: { r: 0, c: 0 },
    e: { r: 5 + sheets.length, c: headers.length - 1 },
  });

  ws['!cols'] = [
    { wch: 12 }, // Sheet #
    { wch: 32 }, // Sheet Name
    { wch: 16 }, // Data Rows
    { wch: 14 }, // Columns
    { wch: 70 }, // Detected Headers / Columns
  ];

  ws['!margins'] = { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0.3, footer: 0.3 };
  ws['!views'] = [{ showGridLines: true }];

  return ws;
}

/**
 * Universal Export for ANY sheet or multi-sheet Excel / CSV ingested via Universal CSV Hub.
 * Produces an organized, formatted spreadsheet where every column and row is preserved,
 * styled with DA-ATI branding, auto-fitted, and organized.
 */
export function exportUniversalSheetOrganized(options: {
  filename: string;
  sheets: UniversalSheetExportData[];
}): void {
  const wb = XLSX.utils.book_new();

  // If multi-sheet, include an Overview & Summary sheet
  if (options.sheets.length > 1) {
    const wsSummary = buildUniversalExportSummarySheet(options.sheets, options.filename);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Workbook Summary');
  }

  // Sanitize sheet names for Excel (max 31 chars, no special chars : \ / ? * [ ])
  const usedNames = new Set<string>();
  options.sheets.forEach((s, idx) => {
    let cleanName = s.sheetName.replace(/[:\\/?*\[\]]/g, ' ').trim().slice(0, 28);
    if (!cleanName) cleanName = `Sheet ${idx + 1}`;
    let uniqueName = cleanName;
    let counter = 1;
    while (usedNames.has(uniqueName.toLowerCase())) {
      uniqueName = `${cleanName.slice(0, 25)}_${counter++}`;
    }
    usedNames.add(uniqueName.toLowerCase());

    const ws = buildOrganizedGenericSheet(s, options.filename);
    XLSX.utils.book_append_sheet(wb, ws, uniqueName);
  });

  const cleanFileBase = options.filename.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `DA_ATI_Organized_${cleanFileBase}_${dateStr}.xlsx`);
}


