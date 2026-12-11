import { AuthUser, VisitorLog, ActivityLog, ActivityActionType } from '../types';
import {
  saveVisitorLogToFirestore,
  fetchVisitorLogsFromFirestore,
  saveActivityLogToFirestore,
  fetchActivityLogsFromFirestore,
} from '../lib/firebase';

const STORAGE_KEY_VISITORS = 'ld_visitor_logs_v1';
const STORAGE_KEY_ACTIVITIES = 'ld_activity_logs_v1';
const STORAGE_KEY_ACTIVE_SESSION = 'ld_active_session_id_v1';

// Seed default history so the user immediately has clear, realistic visitor data and action history
export const INITIAL_VISITOR_LOGS: VisitorLog[] = [
  {
    id: 'vis-seed-001',
    userId: 'usr-google-8921',
    userName: 'Eunice Mabasa',
    userEmail: 'eunice.mabasa@neu.edu.ph',
    userRole: 'Super Admin (HR Only)',
    avatarUrl: '',
    visitedAt: new Date(Date.now() - 28 * 60 * 1000).toISOString(), // 28 minutes ago
    lastActiveAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    deviceInfo: 'Chrome 122.0 • Windows 11 Desktop',
    actionsCount: 7,
  },
  {
    id: 'vis-seed-002',
    userId: 'usr-google-nino',
    userName: 'Christian Nino',
    userEmail: 'c.nino.ati.da@gmail.com',
    userRole: 'Super Admin (HR Only)',
    avatarUrl: '',
    visitedAt: new Date(Date.now() - 3.5 * 3600 * 1000).toISOString(), // 3.5 hours ago
    lastActiveAt: new Date(Date.now() - 3.1 * 3600 * 1000).toISOString(),
    deviceInfo: 'Safari 17.3 • macOS Sonoma',
    actionsCount: 5,
  },
  {
    id: 'vis-seed-003',
    userId: 'usr-google-viewer-1',
    userName: 'L&D Field Specialist',
    userEmail: 'field.specialist.da@gmail.com',
    userRole: 'User (Viewing Only)',
    avatarUrl: '',
    visitedAt: new Date(Date.now() - 19 * 3600 * 1000).toISOString(), // 19 hours ago
    lastActiveAt: new Date(Date.now() - 18.5 * 3600 * 1000).toISOString(),
    deviceInfo: 'Chrome Mobile 121 • Android 14',
    actionsCount: 4,
  },
];

export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: 'act-seed-001',
    visitorId: 'vis-seed-001',
    userId: 'usr-google-8921',
    userName: 'Eunice Mabasa',
    userEmail: 'eunice.mabasa@neu.edu.ph',
    userRole: 'Super Admin (HR Only)',
    actionType: 'export',
    actionTitle: 'Exported Categories & Names to Google Sheets',
    actionDetails: 'Generated organized multi-sheet Excel spreadsheet (.xlsx) of all L&D participants and commodity categories.',
    targetEntity: 'Google Sheets / Excel (.xlsx)',
    timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  },
  {
    id: 'act-seed-002',
    visitorId: 'vis-seed-001',
    userId: 'usr-google-8921',
    userName: 'Eunice Mabasa',
    userEmail: 'eunice.mabasa@neu.edu.ph',
    userRole: 'Super Admin (HR Only)',
    actionType: 'navigation',
    actionTitle: 'Navigated to Type of L&D (Technical)',
    actionDetails: 'Filtered curriculum to Rice Program commodity courses and reviewed enrolled participants.',
    targetEntity: 'Type of L&D • Technical (Rice)',
    timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
  },
  {
    id: 'act-seed-003',
    visitorId: 'vis-seed-001',
    userId: 'usr-google-8921',
    userName: 'Eunice Mabasa',
    userEmail: 'eunice.mabasa@neu.edu.ph',
    userRole: 'Super Admin (HR Only)',
    actionType: 'update_record',
    actionTitle: 'Updated Training Record for Maria Lourdes Santos',
    actionDetails: 'Verified 40 hours completion for Inbred Rice Seed Production and updated status to Completed.',
    targetEntity: 'Maria Lourdes Santos (Rice Program)',
    timestamp: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
  },
  {
    id: 'act-seed-004',
    visitorId: 'vis-seed-001',
    userId: 'usr-google-8921',
    userName: 'Eunice Mabasa',
    userEmail: 'eunice.mabasa@neu.edu.ph',
    userRole: 'Super Admin (HR Only)',
    actionType: 'manage_person',
    actionTitle: 'Updated Personnel Designation',
    actionDetails: 'Assigned official designation for Engr. Roberto D. Cruz under Information Services Division.',
    targetEntity: 'Engr. Roberto D. Cruz',
    timestamp: new Date(Date.now() - 21 * 60 * 1000).toISOString(),
  },
  {
    id: 'act-seed-005',
    visitorId: 'vis-seed-001',
    userId: 'usr-google-8921',
    userName: 'Eunice Mabasa',
    userEmail: 'eunice.mabasa@neu.edu.ph',
    userRole: 'Super Admin (HR Only)',
    actionType: 'navigation',
    actionTitle: 'Opened Universal CSV Hub',
    actionDetails: 'Inspected file ingestion formats, verified auto-mapping templates for DA-ATI rosters.',
    targetEntity: 'Universal CSV Hub',
    timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'act-seed-006',
    visitorId: 'vis-seed-001',
    userId: 'usr-google-8921',
    userName: 'Eunice Mabasa',
    userEmail: 'eunice.mabasa@neu.edu.ph',
    userRole: 'Super Admin (HR Only)',
    actionType: 'login',
    actionTitle: 'Signed In with Google Workspace',
    actionDetails: 'Authorized as HR Super Admin with full administrative read/write privileges.',
    targetEntity: 'eunice.mabasa@neu.edu.ph',
    timestamp: new Date(Date.now() - 28 * 60 * 1000).toISOString(),
  },
  {
    id: 'act-seed-007',
    visitorId: 'vis-seed-002',
    userId: 'usr-google-nino',
    userName: 'Christian Nino',
    userEmail: 'c.nino.ati.da@gmail.com',
    userRole: 'Super Admin (HR Only)',
    actionType: 'manage_category',
    actionTitle: 'Reviewed Commodity Categories',
    actionDetails: 'Checked commodity category list for Urban and Peri-Urban Agriculture and Organic Agriculture.',
    targetEntity: 'Category Management',
    timestamp: new Date(Date.now() - 3.2 * 3600 * 1000).toISOString(),
  },
  {
    id: 'act-seed-008',
    visitorId: 'vis-seed-002',
    userId: 'usr-google-nino',
    userName: 'Christian Nino',
    userEmail: 'c.nino.ati.da@gmail.com',
    userRole: 'Super Admin (HR Only)',
    actionType: 'navigation',
    actionTitle: 'Reviewed Names Directory',
    actionDetails: 'Inspected complete staff roster and confirmed employee profile counts.',
    targetEntity: 'Names Directory',
    timestamp: new Date(Date.now() - 3.4 * 3600 * 1000).toISOString(),
  },
  {
    id: 'act-seed-009',
    visitorId: 'vis-seed-002',
    userId: 'usr-google-nino',
    userName: 'Christian Nino',
    userEmail: 'c.nino.ati.da@gmail.com',
    userRole: 'Super Admin (HR Only)',
    actionType: 'login',
    actionTitle: 'Signed In with Google',
    actionDetails: 'Authorized as HR Super Admin from macOS workstation.',
    targetEntity: 'c.nino.ati.da@gmail.com',
    timestamp: new Date(Date.now() - 3.5 * 3600 * 1000).toISOString(),
  },
  {
    id: 'act-seed-010',
    visitorId: 'vis-seed-003',
    userId: 'usr-google-viewer-1',
    userName: 'L&D Field Specialist',
    userEmail: 'field.specialist.da@gmail.com',
    userRole: 'User (Viewing Only)',
    actionType: 'search_filter',
    actionTitle: 'Filtered Training Programs',
    actionDetails: 'Searched for Livestock and Poultry courses and reviewed upcoming session dates.',
    targetEntity: 'Training Programs',
    timestamp: new Date(Date.now() - 18.7 * 3600 * 1000).toISOString(),
  },
  {
    id: 'act-seed-011',
    visitorId: 'vis-seed-003',
    userId: 'usr-google-viewer-1',
    userName: 'L&D Field Specialist',
    userEmail: 'field.specialist.da@gmail.com',
    userRole: 'User (Viewing Only)',
    actionType: 'navigation',
    actionTitle: 'Viewed Office & Operating Units',
    actionDetails: 'Examined participation rate of Information Services Division and Partnership Development.',
    targetEntity: 'Office View',
    timestamp: new Date(Date.now() - 18.9 * 3600 * 1000).toISOString(),
  },
  {
    id: 'act-seed-012',
    visitorId: 'vis-seed-003',
    userId: 'usr-google-viewer-1',
    userName: 'L&D Field Specialist',
    userEmail: 'field.specialist.da@gmail.com',
    userRole: 'User (Viewing Only)',
    actionType: 'login',
    actionTitle: 'Signed In as Authorized Viewer',
    actionDetails: 'Authenticated in read-only mode to monitor field training statistics.',
    targetEntity: 'field.specialist.da@gmail.com',
    timestamp: new Date(Date.now() - 19 * 3600 * 1000).toISOString(),
  },
];

/**
 * Load visitor sessions from localStorage with defaults fallback
 */
export function loadVisitorLogs(): VisitorLog[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VISITORS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_VISITORS, JSON.stringify(INITIAL_VISITOR_LOGS));
      return INITIAL_VISITOR_LOGS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    localStorage.setItem(STORAGE_KEY_VISITORS, JSON.stringify(INITIAL_VISITOR_LOGS));
    return INITIAL_VISITOR_LOGS;
  } catch (err) {
    console.error('Failed to load visitor logs:', err);
    return INITIAL_VISITOR_LOGS;
  }
}

/**
 * Save visitor sessions to localStorage
 */
export function saveVisitorLogs(logs: VisitorLog[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_VISITORS, JSON.stringify(logs));
  } catch (err) {
    console.error('Failed to save visitor logs:', err);
  }
}

/**
 * Load activity logs from localStorage with defaults fallback
 */
export function loadActivityLogs(): ActivityLog[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ACTIVITIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_ACTIVITIES, JSON.stringify(INITIAL_ACTIVITY_LOGS));
      return INITIAL_ACTIVITY_LOGS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    localStorage.setItem(STORAGE_KEY_ACTIVITIES, JSON.stringify(INITIAL_ACTIVITY_LOGS));
    return INITIAL_ACTIVITY_LOGS;
  } catch (err) {
    console.error('Failed to load activity logs:', err);
    return INITIAL_ACTIVITY_LOGS;
  }
}

/**
 * Save activity logs to localStorage
 */
export function saveActivityLogs(logs: ActivityLog[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVITIES, JSON.stringify(logs));
  } catch (err) {
    console.error('Failed to save activity logs:', err);
  }
}

/**
 * Detect client browser and platform for session logging
 */
export function detectDeviceInfo(): string {
  if (typeof navigator === 'undefined') return 'Web Client';
  const ua = navigator.userAgent;
  let browser = 'Browser';
  if (ua.includes('Chrome') && !ua.includes('Edg')) browser = 'Chrome';
  else if (ua.includes('Edg')) browser = 'Edge';
  else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
  else if (ua.includes('Firefox')) browser = 'Firefox';

  let os = 'Desktop';
  if (ua.includes('Win')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

  return `${browser} • ${os}`;
}

/**
 * Register or resume active visitor session
 */
export function recordVisitorSession(user: AuthUser): {
  currentSession: VisitorLog;
  allVisitors: VisitorLog[];
} {
  const visitors = loadVisitorLogs();
  const now = new Date().toISOString();
  const deviceInfo = detectDeviceInfo();

  // Look for an existing session for this user within the last 45 minutes
  const recentThreshold = Date.now() - 45 * 60 * 1000;
  const existingIdx = visitors.findIndex(
    (v) => v.userId === user.id && new Date(v.lastActiveAt).getTime() > recentThreshold
  );

  let session: VisitorLog;
  let updatedList: VisitorLog[];

  if (existingIdx >= 0) {
    // Resume session
    session = {
      ...visitors[existingIdx],
      lastActiveAt: now,
      deviceInfo,
      userName: user.name,
      userRole: user.role,
      avatarUrl: user.avatarUrl || visitors[existingIdx].avatarUrl,
      isCurrentSession: true,
    };
    updatedList = [...visitors];
    updatedList[existingIdx] = session;
  } else {
    // Create new visitor session entry
    session = {
      id: `vis-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      avatarUrl: user.avatarUrl || '',
      visitedAt: now,
      lastActiveAt: now,
      deviceInfo,
      actionsCount: 1,
      isCurrentSession: true,
    };
    updatedList = [session, ...visitors];
  }

  try {
    sessionStorage.setItem(STORAGE_KEY_ACTIVE_SESSION, session.id);
  } catch {}

  saveVisitorLogs(updatedList);
  saveVisitorLogToFirestore(session).catch((err) =>
    console.warn('Sync visitor session to Firestore:', err)
  );

  return { currentSession: session, allVisitors: updatedList };
}

/**
 * Get active session ID
 */
export function getActiveSessionId(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY_ACTIVE_SESSION);
  } catch {
    return null;
  }
}

/**
 * Record an activity performed by the user
 */
export function recordUserActivity(
  user: AuthUser | null,
  action: {
    actionType: ActivityActionType;
    actionTitle: string;
    actionDetails: string;
    targetEntity?: string;
  }
): ActivityLog {
  const activities = loadActivityLogs();
  const visitors = loadVisitorLogs();
  const now = new Date().toISOString();
  const activeSessionId = getActiveSessionId();

  const newActivity: ActivityLog = {
    id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    visitorId: activeSessionId || undefined,
    userId: user?.id || 'guest',
    userName: user?.name || 'Visitor',
    userEmail: user?.email || 'visitor@ati.da.gov.ph',
    userRole: user?.role || 'User (Viewing Only)',
    actionType: action.actionType,
    actionTitle: action.actionTitle,
    actionDetails: action.actionDetails,
    targetEntity: action.targetEntity,
    timestamp: now,
  };

  const updatedActivities = [newActivity, ...activities];
  saveActivityLogs(updatedActivities);
  saveActivityLogToFirestore(newActivity).catch((err) =>
    console.warn('Sync activity to Firestore:', err)
  );

  // Increment action count and update lastActiveAt on active visitor session
  if (activeSessionId) {
    const visIdx = visitors.findIndex((v) => v.id === activeSessionId);
    if (visIdx >= 0) {
      const updatedVis = {
        ...visitors[visIdx],
        lastActiveAt: now,
        actionsCount: (visitors[visIdx].actionsCount || 0) + 1,
      };
      const updatedVisitors = [...visitors];
      updatedVisitors[visIdx] = updatedVis;
      saveVisitorLogs(updatedVisitors);
      saveVisitorLogToFirestore(updatedVis).catch(() => {});
    }
  }

  return newActivity;
}

/**
 * Get the Last / Most Recent Visitor
 * Returns the most recent visitor session.
 * If includePrior is true and there are multiple, returns the previous visitor before the current active one.
 */
export function getLastVisitor(excludeCurrentSessionId?: string | null): VisitorLog | null {
  const visitors = loadVisitorLogs();
  if (visitors.length === 0) return null;

  if (excludeCurrentSessionId) {
    const prior = visitors.find((v) => v.id !== excludeCurrentSessionId);
    if (prior) return prior;
  }

  return visitors[0];
}

/**
 * Format relative time (e.g., 'Just now', '4m ago', '2h ago', 'Yesterday at 3:15 PM')
 */
export function formatRelativeTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSec < 45) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) {
      return `Yesterday at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  } catch {
    return 'Recently';
  }
}

/**
 * Format timestamp into clean date & time string
 */
export function formatFullTimestamp(isoString: string): string {
  try {
    const date = new Date(isoString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return isoString;
  }
}

/**
 * Synchronize visitor & activity logs with Firestore
 */
export async function syncLogsWithFirestore(): Promise<{
  visitors: VisitorLog[];
  activities: ActivityLog[];
}> {
  try {
    const [remoteVisitors, remoteActivities] = await Promise.all([
      fetchVisitorLogsFromFirestore(),
      fetchActivityLogsFromFirestore(),
    ]);

    let finalVisitors = loadVisitorLogs();
    if (remoteVisitors && remoteVisitors.length > 0) {
      const mergedMap = new Map<string, VisitorLog>();
      // Put remote first, then local override if newer
      remoteVisitors.forEach((v) => mergedMap.set(v.id, v));
      finalVisitors.forEach((v) => mergedMap.set(v.id, v));
      finalVisitors = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.visitedAt).getTime() - new Date(a.visitedAt).getTime()
      );
      saveVisitorLogs(finalVisitors);
    }

    let finalActivities = loadActivityLogs();
    if (remoteActivities && remoteActivities.length > 0) {
      const mergedMap = new Map<string, ActivityLog>();
      remoteActivities.forEach((a) => mergedMap.set(a.id, a));
      finalActivities.forEach((a) => mergedMap.set(a.id, a));
      finalActivities = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      saveActivityLogs(finalActivities);
    }

    return { visitors: finalVisitors, activities: finalActivities };
  } catch (err) {
    console.warn('Sync with Firestore error, using local:', err);
    return { visitors: loadVisitorLogs(), activities: loadActivityLogs() };
  }
}

/**
 * Export activities to a downloadable CSV
 */
export function exportActivityLogsToCsv(activities: ActivityLog[]): void {
  const headers = [
    'Timestamp',
    'Visitor / User',
    'Email',
    'Role',
    'Action Type',
    'Action Title',
    'Details',
    'Target Entity',
  ];

  const rows = activities.map((act) => [
    formatFullTimestamp(act.timestamp),
    `"${act.userName.replace(/"/g, '""')}"`,
    `"${act.userEmail.replace(/"/g, '""')}"`,
    `"${act.userRole.replace(/"/g, '""')}"`,
    `"${act.actionType}"`,
    `"${act.actionTitle.replace(/"/g, '""')}"`,
    `"${act.actionDetails.replace(/"/g, '""')}"`,
    `"${(act.targetEntity || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `DA_ATI_Visitor_Activity_Audit_Log_${new Date().toISOString().split('T')[0]}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
