import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  orderBy,
  limit,
  onSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';
import { VisitorSession, VisitorActivity, VisitorAuditSnapshot, VisitorActionType } from '../types/visitor';
import { AuthUser } from '../types';

const COLLECTION_SESSIONS = 'visitor_sessions';
const COLLECTION_ACTIVITIES = 'visitor_activities';
const LOCAL_STORAGE_VISITOR_ID = 'ati_ld_visitor_id';
const LOCAL_STORAGE_SESSION_ID = 'ati_ld_current_session_id';
const LOCAL_STORAGE_SESSIONS_BACKUP = 'ati_ld_sessions_backup';
const LOCAL_STORAGE_ACTIVITIES_BACKUP = 'ati_ld_activities_backup';

// Initial realistic historical data so the user can see rich history right away
const INITIAL_DEMO_SESSIONS: VisitorSession[] = [
  {
    id: 'session_demo_prev_01',
    visitorId: 'vis_officer_da_4182',
    visitorName: 'Engr. Christopher Niño',
    visitorEmail: 'c.nino.ati.da@gmail.com',
    visitorRole: 'HR Super Admin',
    isSuperAdmin: true,
    avatarUrl: 'https://ui-avatars.com/api/?name=Christopher+Nino&background=0d281e&color=dfb76c',
    startedAt: new Date(Date.now() - 42 * 60 * 1000).toISOString(), // 42 mins ago
    lastActiveAt: new Date(Date.now() - 14 * 60 * 1000).toISOString(), // 14 mins ago
    deviceInfo: 'Chrome 128 • Windows 11 (Desktop)',
    actionCount: 6,
    lastAction: 'Exported Organized Excel (.xlsx) for Multi-Year Matrix',
  },
  {
    id: 'session_demo_prev_02',
    visitorId: 'vis_officer_da_9012',
    visitorName: 'Hon. Herminia Ambrosio',
    visitorEmail: 'h.ambrosio.ati.da@gmail.com',
    visitorRole: 'HR Super Admin',
    isSuperAdmin: true,
    avatarUrl: 'https://ui-avatars.com/api/?name=Herminia+Ambrosio&background=0d281e&color=dfb76c',
    startedAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(), // 3 hours ago
    lastActiveAt: new Date(Date.now() - 2.5 * 3600 * 1000).toISOString(),
    deviceInfo: 'Safari 17 • macOS Sonoma',
    actionCount: 9,
    lastAction: 'Reviewed Technical L&D programs for Rice Commodity pillar',
  },
];

const INITIAL_DEMO_ACTIVITIES: VisitorActivity[] = [
  {
    id: 'act_demo_106',
    sessionId: 'session_demo_prev_01',
    visitorId: 'vis_officer_da_4182',
    visitorName: 'Engr. Christopher Niño',
    visitorRole: 'HR Super Admin',
    actionType: 'export',
    title: 'Exported Formatted Excel (.xlsx)',
    details: 'Exported DA_ATI_Organized_Spreadsheet with 148 training records and executive branding',
    path: 'Universal CSV Hub',
    timestamp: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
    metadata: { filename: 'DA_ATI_Organized_Matrix_2026.xlsx', recordsCount: 148 },
  },
  {
    id: 'act_demo_105',
    sessionId: 'session_demo_prev_01',
    visitorId: 'vis_officer_da_4182',
    visitorName: 'Engr. Christopher Niño',
    visitorRole: 'HR Super Admin',
    actionType: 'hub_edit',
    title: 'Modified Spreadsheet Cell in Hub',
    details: 'Edited cell in row 4: Updated training hours for Rice Specialist Course',
    path: 'Universal CSV Hub',
    timestamp: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
  },
  {
    id: 'act_demo_104',
    sessionId: 'session_demo_prev_01',
    visitorId: 'vis_officer_da_4182',
    visitorName: 'Engr. Christopher Niño',
    visitorRole: 'HR Super Admin',
    actionType: 'csv_import',
    title: 'Ingested Universal Excel Workbook',
    details: 'Uploaded DA-ATI Multi-Year Training Matrix with 3 sheets (2024-2026)',
    path: 'Universal CSV Hub',
    timestamp: new Date(Date.now() - 23 * 60 * 1000).toISOString(),
  },
  {
    id: 'act_demo_103',
    sessionId: 'session_demo_prev_01',
    visitorId: 'vis_officer_da_4182',
    visitorName: 'Engr. Christopher Niño',
    visitorRole: 'HR Super Admin',
    actionType: 'page_view',
    title: 'Navigated to Universal CSV Hub',
    details: 'Accessed isolated ingestion studio for data preview and in-place editing',
    path: 'Universal CSV Hub',
    timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'act_demo_102',
    sessionId: 'session_demo_prev_01',
    visitorId: 'vis_officer_da_4182',
    visitorName: 'Engr. Christopher Niño',
    visitorRole: 'HR Super Admin',
    actionType: 'search_filter',
    title: 'Filtered Personnel by Commodity',
    details: 'Filtered training records for Livestock and Poultry sector across Year 2025',
    path: 'Dashboard',
    timestamp: new Date(Date.now() - 34 * 60 * 1000).toISOString(),
  },
  {
    id: 'act_demo_101',
    sessionId: 'session_demo_prev_01',
    visitorId: 'vis_officer_da_4182',
    visitorName: 'Engr. Christopher Niño',
    visitorRole: 'HR Super Admin',
    actionType: 'auth',
    title: 'Authenticated Session Initiated',
    details: 'Logged in as HR Super Admin via Department of Agriculture verification',
    path: 'Authentication',
    timestamp: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
  },
  {
    id: 'act_demo_099',
    sessionId: 'session_demo_prev_02',
    visitorId: 'vis_officer_da_9012',
    visitorName: 'Hon. Herminia Ambrosio',
    visitorRole: 'HR Super Admin',
    actionType: 'record_update',
    title: 'Verified Completion Status',
    details: 'Marked 12 participant certifications as Completed for Organic Agriculture training',
    path: 'Names Directory',
    timestamp: new Date(Date.now() - 2.5 * 3600 * 1000).toISOString(),
  },
  {
    id: 'act_demo_098',
    sessionId: 'session_demo_prev_02',
    visitorId: 'vis_officer_da_9012',
    visitorName: 'Hon. Herminia Ambrosio',
    visitorRole: 'HR Super Admin',
    actionType: 'page_view',
    title: 'Inspected Commodity Categories',
    details: 'Reviewed 6 national banner commodity programs and duration distribution',
    path: 'Categories',
    timestamp: new Date(Date.now() - 2.8 * 3600 * 1000).toISOString(),
  },
];

// Helper to get or create persistent visitor ID
export function getPersistentVisitorId(): string {
  try {
    let vid = localStorage.getItem(LOCAL_STORAGE_VISITOR_ID);
    if (!vid) {
      vid = 'vis_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
      localStorage.setItem(LOCAL_STORAGE_VISITOR_ID, vid);
    }
    return vid;
  } catch {
    return 'vis_session_' + Date.now();
  }
}

// Detect simple device summary
function getDeviceSummary(): string {
  if (typeof window === 'undefined') return 'Desktop Web';
  const ua = navigator.userAgent;
  let browser = 'Web Browser';
  if (ua.includes('Chrome')) browser = 'Chrome';
  else if (ua.includes('Safari')) browser = 'Safari';
  else if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Edge')) browser = 'Edge';

  let os = 'Desktop';
  if (ua.includes('Win')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

  return `${browser} on ${os}`;
}

// Global cached state
let currentSession: VisitorSession | null = null;
let lastVisitor: VisitorSession | null = null;
let cachedSessions: VisitorSession[] = [];
let cachedActivities: VisitorActivity[] = [];
const subscribers = new Set<(snapshot: VisitorAuditSnapshot) => void>();

function notifySubscribers() {
  const snapshot: VisitorAuditSnapshot = {
    lastVisitor,
    currentSession,
    allSessions: [...cachedSessions],
    recentActivities: [...cachedActivities],
  };
  subscribers.forEach((cb) => {
    try {
      cb(snapshot);
    } catch (e) {
      console.warn('Visitor subscriber error:', e);
    }
  });
}

// Initialize local cache from storage
function loadLocalCache() {
  try {
    const sessStr = localStorage.getItem(LOCAL_STORAGE_SESSIONS_BACKUP);
    if (sessStr) {
      cachedSessions = JSON.parse(sessStr);
    } else {
      cachedSessions = [...INITIAL_DEMO_SESSIONS];
    }

    const actStr = localStorage.getItem(LOCAL_STORAGE_ACTIVITIES_BACKUP);
    if (actStr) {
      cachedActivities = JSON.parse(actStr);
    } else {
      cachedActivities = [...INITIAL_DEMO_ACTIVITIES];
    }
  } catch {
    cachedSessions = [...INITIAL_DEMO_SESSIONS];
    cachedActivities = [...INITIAL_DEMO_ACTIVITIES];
  }
}
loadLocalCache();

/**
 * Initialize current visitor session on app load or user auth switch
 */
export async function initVisitorSession(currentUser: AuthUser | null): Promise<VisitorSession> {
  const visitorId = currentUser ? currentUser.id : getPersistentVisitorId();
  const visitorName = currentUser
    ? currentUser.name
    : `Guest Visitor (${visitorId.slice(-4).toUpperCase()})`;
  const visitorEmail = currentUser?.email || 'visitor@ati.da.gov.ph';
  const visitorRole = currentUser ? currentUser.role : 'Public Visitor';
  const isSuperAdmin = Boolean(currentUser?.isSuperAdmin);
  const avatarUrl =
    currentUser?.avatarUrl ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(visitorName)}&background=0d281e&color=dfb76c`;

  // Determine session ID
  let sessionId = localStorage.getItem(LOCAL_STORAGE_SESSION_ID);
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    localStorage.setItem(LOCAL_STORAGE_SESSION_ID, sessionId);
  }

  const now = new Date().toISOString();

  // Create or refresh session object
  const session: VisitorSession = {
    id: sessionId,
    visitorId,
    visitorName,
    visitorEmail,
    visitorRole,
    isSuperAdmin,
    avatarUrl,
    startedAt: currentSession?.startedAt || now,
    lastActiveAt: now,
    deviceInfo: getDeviceSummary(),
    actionCount: (currentSession?.actionCount || 0) + 1,
    lastAction: currentSession?.lastAction || 'Arrived at L&D Monitoring Portal',
  };

  currentSession = session;

  // Determine who the LAST visitor was (the previous distinct session)
  const previousSessions = cachedSessions.filter((s) => s.id !== sessionId);
  if (previousSessions.length > 0) {
    // Sort by last active descending
    previousSessions.sort(
      (a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime()
    );
    lastVisitor = previousSessions[0];
  } else {
    lastVisitor = INITIAL_DEMO_SESSIONS[0];
  }

  // Update cached sessions list
  const existingIdx = cachedSessions.findIndex((s) => s.id === sessionId);
  if (existingIdx >= 0) {
    cachedSessions[existingIdx] = session;
  } else {
    cachedSessions = [session, ...cachedSessions];
  }

  // Save to local storage
  try {
    localStorage.setItem(LOCAL_STORAGE_SESSIONS_BACKUP, JSON.stringify(cachedSessions.slice(0, 50)));
  } catch (e) {
    console.warn('Local session save warning:', e);
  }

  // Sync to Firestore in background
  syncSessionToFirestore(session).catch((e) => console.warn('Firestore session sync:', e));

  notifySubscribers();
  return session;
}

/**
 * Sync session document to Firestore
 */
async function syncSessionToFirestore(session: VisitorSession) {
  try {
    const docRef = doc(db, COLLECTION_SESSIONS, session.id);
    await setDoc(docRef, session, { merge: true });
  } catch (err) {
    // Graceful offline fallback
    console.warn('Firestore visitor session write:', err);
  }
}

/**
 * Log a specific visitor activity event
 */
export async function logVisitorActivity(event: {
  actionType: VisitorActionType;
  title: string;
  details: string;
  path?: string;
  metadata?: Record<string, any>;
}): Promise<VisitorActivity> {
  const visitorId = currentSession?.visitorId || getPersistentVisitorId();
  const sessionId = currentSession?.id || 'session_current';
  const visitorName = currentSession?.visitorName || 'Guest Visitor';
  const visitorRole = currentSession?.visitorRole || 'Authorized Viewer';

  const now = new Date().toISOString();
  const activityId = `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

  const activity: VisitorActivity = {
    id: activityId,
    sessionId,
    visitorId,
    visitorName,
    visitorRole,
    actionType: event.actionType,
    title: event.title,
    details: event.details,
    path: event.path || 'Portal',
    timestamp: now,
    metadata: event.metadata,
  };

  // Update current session
  if (currentSession) {
    currentSession.lastActiveAt = now;
    currentSession.actionCount = (currentSession.actionCount || 0) + 1;
    currentSession.lastAction = event.title;
    syncSessionToFirestore(currentSession).catch(() => {});
  }

  // Prepend to cached activities
  cachedActivities = [activity, ...cachedActivities.slice(0, 199)];

  // Save to localStorage
  try {
    localStorage.setItem(LOCAL_STORAGE_ACTIVITIES_BACKUP, JSON.stringify(cachedActivities.slice(0, 100)));
  } catch (e) {
    console.warn('Local activity save warning:', e);
  }

  // Sync to Firestore
  try {
    const actRef = doc(db, COLLECTION_ACTIVITIES, activity.id);
    await setDoc(actRef, activity);
  } catch (err) {
    console.warn('Firestore activity sync:', err);
  }

  notifySubscribers();
  return activity;
}

/**
 * Fetch and listen to live visitor audit history
 */
export function subscribeToVisitorAudit(callback: (snapshot: VisitorAuditSnapshot) => void): () => void {
  subscribers.add(callback);

  // Immediately send current cached snapshot
  callback({
    lastVisitor: lastVisitor || INITIAL_DEMO_SESSIONS[0],
    currentSession,
    allSessions: [...cachedSessions],
    recentActivities: [...cachedActivities],
  });

  // Attach Firestore live listener
  let unsubscribeSessions: (() => void) | null = null;
  let unsubscribeActivities: (() => void) | null = null;

  try {
    const qSessions = query(collection(db, COLLECTION_SESSIONS), orderBy('lastActiveAt', 'desc'), limit(30));
    unsubscribeSessions = onSnapshot(
      qSessions,
      (snapshot) => {
        if (!snapshot.empty) {
          const sessions: VisitorSession[] = [];
          snapshot.forEach((d) => sessions.push(d.data() as VisitorSession));
          cachedSessions = sessions;

          // Compute last visitor
          const prev = sessions.filter((s) => s.id !== currentSession?.id);
          if (prev.length > 0) {
            lastVisitor = prev[0];
          }
          notifySubscribers();
        }
      },
      (err) => console.warn('Firestore sessions listener:', err)
    );

    const qActivities = query(collection(db, COLLECTION_ACTIVITIES), orderBy('timestamp', 'desc'), limit(100));
    unsubscribeActivities = onSnapshot(
      qActivities,
      (snapshot) => {
        if (!snapshot.empty) {
          const acts: VisitorActivity[] = [];
          snapshot.forEach((d) => acts.push(d.data() as VisitorActivity));
          cachedActivities = acts;
          notifySubscribers();
        }
      },
      (err) => console.warn('Firestore activities listener:', err)
    );
  } catch (err) {
    console.warn('Firestore listener setup:', err);
  }

  return () => {
    subscribers.delete(callback);
    if (unsubscribeSessions) unsubscribeSessions();
    if (unsubscribeActivities) unsubscribeActivities();
  };
}

/**
 * Clear/reset visitor activity history (for Super Admin audit reset)
 */
export function resetVisitorHistory(): void {
  cachedActivities = [...INITIAL_DEMO_ACTIVITIES];
  cachedSessions = [...INITIAL_DEMO_SESSIONS];
  lastVisitor = INITIAL_DEMO_SESSIONS[0];
  try {
    localStorage.removeItem(LOCAL_STORAGE_ACTIVITIES_BACKUP);
    localStorage.removeItem(LOCAL_STORAGE_SESSIONS_BACKUP);
  } catch {}
  notifySubscribers();
}
