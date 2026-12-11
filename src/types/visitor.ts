export type VisitorActionType =
  | 'page_view'
  | 'csv_import'
  | 'hub_edit'
  | 'export'
  | 'record_create'
  | 'record_update'
  | 'record_delete'
  | 'search_filter'
  | 'auth'
  | 'year_management'
  | 'other';

export interface VisitorSession {
  id: string;
  visitorId: string;
  visitorName: string;
  visitorEmail: string;
  visitorRole: string;
  isSuperAdmin: boolean;
  avatarUrl: string;
  startedAt: string;
  lastActiveAt: string;
  deviceInfo: string;
  actionCount: number;
  lastAction: string;
}

export interface VisitorActivity {
  id: string;
  sessionId: string;
  visitorId: string;
  visitorName: string;
  visitorRole: string;
  actionType: VisitorActionType;
  title: string;
  details: string;
  path: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface VisitorAuditSnapshot {
  lastVisitor: VisitorSession | null;
  currentSession: VisitorSession | null;
  allSessions: VisitorSession[];
  recentActivities: VisitorActivity[];
}
