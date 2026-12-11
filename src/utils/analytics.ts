import { TrainingRecord, EmployeeSummary, CategorySummary, DepartmentSummary, TypeOfLd } from '../types';

export interface OverallStats {
  totalRecords: number;
  totalHours: number;
  completedHours: number;
  uniqueEmployees: number;
  completedCount: number;
  inProgressCount: number;
  scheduledCount: number;
  overdueCount: number;
  completionRate: number;
  mandatoryComplianceRate: number;
  averageScore: number;
}

export function calculateOverallStats(records: TrainingRecord[]): OverallStats {
  const totalRecords = records.length;
  if (totalRecords === 0) {
    return {
      totalRecords: 0,
      totalHours: 0,
      completedHours: 0,
      uniqueEmployees: 0,
      completedCount: 0,
      inProgressCount: 0,
      scheduledCount: 0,
      overdueCount: 0,
      completionRate: 0,
      mandatoryComplianceRate: 0,
      averageScore: 0,
    };
  }

  let totalHours = 0;
  let completedHours = 0;
  let completedCount = 0;
  let inProgressCount = 0;
  let scheduledCount = 0;
  let overdueCount = 0;

  let mandatoryTotal = 0;
  let mandatoryCompleted = 0;

  const employeeIds = new Set<string>();

  records.forEach((r) => {
    totalHours += r.durationHours || 0;
    if (r.employeeId) employeeIds.add(r.employeeId);

    if (r.status === 'Completed') {
      completedCount++;
      completedHours += r.durationHours || 0;
    } else if (r.status === 'In Progress') {
      inProgressCount++;
    } else if (r.status === 'Scheduled') {
      scheduledCount++;
    } else if (r.status === 'Overdue') {
      overdueCount++;
    }

    if (r.isMandatory) {
      mandatoryTotal++;
      if (r.status === 'Completed') {
        mandatoryCompleted++;
      }
    }
  });

  const completionRate = totalRecords > 0 ? Math.round((completedCount / totalRecords) * 100) : 0;
  const mandatoryComplianceRate = mandatoryTotal > 0 ? Math.round((mandatoryCompleted / mandatoryTotal) * 100) : 100;

  return {
    totalRecords,
    totalHours: Math.round(totalHours * 10) / 10,
    completedHours: Math.round(completedHours * 10) / 10,
    uniqueEmployees: employeeIds.size,
    completedCount,
    inProgressCount,
    scheduledCount,
    overdueCount,
    completionRate,
    mandatoryComplianceRate,
    averageScore: 0,
  };
}

export function getEmployeeSummaries(records: TrainingRecord[]): EmployeeSummary[] {
  const map = new Map<string, {
    employeeId: string;
    name: string;
    email: string;
    department: string;
    jobTitle: string;
    records: TrainingRecord[];
  }>();

  records.forEach((r) => {
    const key = r.employeeId || r.employeeName;
    if (!map.has(key)) {
      map.set(key, {
        employeeId: r.employeeId,
        name: r.employeeName,
        email: r.employeeEmail,
        department: r.department,
        jobTitle: r.jobTitle,
        records: [],
      });
    }
    map.get(key)!.records.push(r);
  });

  const summaries: EmployeeSummary[] = [];

  map.forEach((item) => {
    let totalHours = 0;
    let completedCount = 0;
    let inProgressCount = 0;
    let scheduledCount = 0;
    let overdueCount = 0;
    let hasMandatoryPending = false;

    item.records.forEach((rec) => {
      if (rec.status === 'Completed') {
        totalHours += rec.durationHours;
        completedCount++;
      } else if (rec.status === 'In Progress') {
        inProgressCount++;
      } else if (rec.status === 'Scheduled') {
        scheduledCount++;
      } else if (rec.status === 'Overdue') {
        overdueCount++;
      }

      if (rec.isMandatory && rec.status !== 'Completed') {
        hasMandatoryPending = true;
      }
    });

    summaries.push({
      employeeId: item.employeeId,
      name: item.name,
      email: item.email,
      department: item.department,
      jobTitle: item.jobTitle,
      totalHours: Math.round(totalHours * 10) / 10,
      annualTargetHours: 40.0, // Standard 40 hrs corporate target
      completedCount,
      inProgressCount,
      scheduledCount,
      overdueCount,
      mandatoryCompliant: !hasMandatoryPending,
      records: item.records,
    });
  });

  return summaries.sort((a, b) => b.totalHours - a.totalHours);
}

export function getDepartmentSummaries(records: TrainingRecord[]): DepartmentSummary[] {
  const map = new Map<string, {
    employees: Set<string>;
    totalHours: number;
    completedRecords: number;
    totalRecords: number;
    mandatoryTotal: number;
    mandatoryCompleted: number;
  }>();

  records.forEach((r) => {
    const dept = r.department || 'Unassigned';
    if (!map.has(dept)) {
      map.set(dept, {
        employees: new Set(),
        totalHours: 0,
        completedRecords: 0,
        totalRecords: 0,
        mandatoryTotal: 0,
        mandatoryCompleted: 0,
      });
    }

    const data = map.get(dept)!;
    if (r.employeeId) data.employees.add(r.employeeId);
    data.totalRecords++;
    if (r.status === 'Completed') {
      data.completedRecords++;
      data.totalHours += r.durationHours;
    }
    if (r.isMandatory) {
      data.mandatoryTotal++;
      if (r.status === 'Completed') data.mandatoryCompleted++;
    }
  });

  const summaries: DepartmentSummary[] = [];

  map.forEach((val, department) => {
    const totalEmployees = Math.max(1, val.employees.size);
    const uniqueParticipants = val.employees.size;
    const completedHours = Math.round(val.totalHours * 10) / 10;
    const totalHours = completedHours;
    const averageHoursPerEmployee = Math.round((completedHours / totalEmployees) * 10) / 10;
    const completionRate = val.totalRecords > 0 ? Math.round((val.completedRecords / val.totalRecords) * 100) : 0;
    const mandatoryComplianceRate =
      val.mandatoryTotal > 0 ? Math.round((val.mandatoryCompleted / val.mandatoryTotal) * 100) : 100;

    summaries.push({
      department,
      totalEmployees,
      uniqueParticipants,
      totalHours,
      completedHours,
      totalRecords: val.totalRecords,
      completedRecords: val.completedRecords,
      averageHoursPerEmployee,
      completionRate,
      mandatoryComplianceRate,
    });
  });

  return summaries.sort((a, b) => b.totalHours - a.totalHours);
}

export function getCategorySummaries(records: TrainingRecord[]): CategorySummary[] {
  const map = new Map<string, {
    courses: Set<string>;
    totalHours: number;
    participants: Set<string>;
    completed: number;
    total: number;
  }>();

  records.forEach((r) => {
    const cat = r.category || 'General';
    if (!map.has(cat)) {
      map.set(cat, {
        courses: new Set(),
        totalHours: 0,
        participants: new Set(),
        completed: 0,
        total: 0,
      });
    }
    const data = map.get(cat)!;
    data.courses.add(r.courseTitle);
    if (r.employeeId) data.participants.add(r.employeeId);
    data.total++;
    if (r.status === 'Completed') {
      data.completed++;
      data.totalHours += r.durationHours;
    }
  });

  const summaries: CategorySummary[] = [];
  map.forEach((val, category) => {
    summaries.push({
      category,
      totalCourses: val.courses.size,
      totalHours: Math.round(val.totalHours * 10) / 10,
      totalParticipants: val.participants.size,
      completionRate: val.total > 0 ? Math.round((val.completed / val.total) * 100) : 0,
    });
  });

  return summaries.sort((a, b) => b.totalHours - a.totalHours);
}

/**
 * Normalize any input string strictly into one of the 3 official L&D Types:
 * - Foundational
 * - Technical
 * - Leadership
 */
export function normalizeTypeOfLd(raw?: string | null): TypeOfLd {
  if (!raw) return 'Technical';
  const s = raw.trim().toLowerCase();

  // 1. Leadership
  if (
    s.includes('lead') ||
    s.includes('manager') ||
    s.includes('supervis') ||
    s.includes('exec') ||
    s.includes('statesman')
  ) {
    return 'Leadership';
  }

  // 2. Foundational
  if (
    s.includes('foundat') ||
    s.includes('value') ||
    s.includes('induct') ||
    s.includes('conduct') ||
    s.includes('ethic') ||
    s.includes('soft') ||
    s.includes('mental') ||
    s.includes('anger') ||
    s.includes('stress') ||
    s.includes('accountab') ||
    s.includes('customer') ||
    s.includes('safe spaces') ||
    s.includes('gender') ||
    s.includes('gad')
  ) {
    return 'Foundational';
  }

  // 3. Technical (default for specialized agricultural pillars, AFE, PPME, ISO, procurement, etc.)
  return 'Technical';
}

export function getTypeOfLd(record: TrainingRecord): TypeOfLd {
  if (record.typeOfLd && record.typeOfLd.trim() !== '') {
    return normalizeTypeOfLd(record.typeOfLd);
  }

  const title = (record.courseTitle || '').toLowerCase();
  const cat = (record.category || '').toLowerCase();

  // 1. Leadership
  if (
    title.includes('leadership') ||
    title.includes('managerial') ||
    title.includes('supervisory') ||
    title.includes('statesmanship') ||
    title.includes('summit') ||
    title.includes('executive') ||
    title.includes('strategic performance') ||
    title.includes('spms') ||
    cat.includes('leadership') ||
    cat.includes('management')
  ) {
    return 'Leadership';
  }

  // 2. Foundational
  if (
    title.includes('values') ||
    title.includes('induction') ||
    title.includes('customer') ||
    title.includes('accountability') ||
    title.includes('code of conduct') ||
    title.includes('ra 6713') ||
    title.includes('mental health') ||
    title.includes('anger') ||
    title.includes('stress') ||
    title.includes('rraccs') ||
    title.includes('safe spaces') ||
    title.includes('gender') ||
    title.includes('gad') ||
    cat.includes('soft skills') ||
    cat.includes('diversity') ||
    cat.includes('health & safety')
  ) {
    return 'Foundational';
  }

  // 3. Technical (Agriculture, Extension, ICT, Engineering, Standards, etc.)
  return 'Technical';
}
