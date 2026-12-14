import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  setPersistence,
  browserLocalPersistence,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { TrainingRecord, AuthUser, Person, CategoryItem, VisitorLog, ActivityLog } from '../types';
import { getUserRoleInfo } from '../utils/auth';
import firebaseConfigJson from '../../firebase-applet-config.json';

export const firebaseConfig = {
  apiKey: firebaseConfigJson.apiKey,
  authDomain: firebaseConfigJson.authDomain,
  projectId: firebaseConfigJson.projectId,
  storageBucket: firebaseConfigJson.storageBucket,
  messagingSenderId: firebaseConfigJson.messagingSenderId,
  appId: firebaseConfigJson.appId,
  measurementId: firebaseConfigJson.measurementId,
  firestoreDatabaseId: firebaseConfigJson.firestoreDatabaseId,
};

// Initialize Firebase App singleton
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with specific database ID if configured
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// Initialize Firebase Auth
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

// Collection names
const COLLECTION_RECORDS = 'training_records';
const COLLECTION_PERSONS = 'persons';
const COLLECTION_USERS = 'users';
const COLLECTION_CATEGORIES = 'custom_categories';
const COLLECTION_VISITOR_LOGS = 'visitor_logs';
const COLLECTION_ACTIVITY_LOGS = 'activity_logs';
const COLLECTION_PORTAL_SETTINGS = 'portal_settings';
const DOC_MONITORING_YEARS = 'monitoring_years';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Firestore rejects any document field with value `undefined`.
 * Recursively strips `undefined` properties while keeping `null`, `false`, `0`, and `""`.
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    });
    return cleaned as T;
  }
  return value;
}

function sanitizeDocId(id: string): string {
  const cleaned = String(id || '').replace(/\//g, '-').trim();
  return cleaned || `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Validate connection to Firestore as required by Skill
 */
export async function testFirebaseConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('Firebase Firestore connection verified.');
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase Firestore client is offline or initializing.');
    } else {
      console.log('Firebase connection initialized:', error);
    }
    return false;
  }
}

// Automatically test connection on boot
testFirebaseConnection().catch(() => {});

/**
 * Subscribe in real time to all training records in Firestore
 */
export function subscribeToTrainingRecords(
  onData: (records: TrainingRecord[], isEmpty: boolean) => void,
  onError?: (err: FirestoreErrorInfo) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTION_RECORDS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const records: TrainingRecord[] = [];
      snapshot.forEach((d) => {
        records.push(d.data() as TrainingRecord);
      });
      onData(records, snapshot.empty);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.GET, COLLECTION_RECORDS);
      console.error('Firestore Error: ', JSON.stringify(info));
      onError?.(info);
    }
  );
}

/**
 * Subscribe in real time to all persons in Firestore
 */
export function subscribeToPersons(
  onData: (persons: Person[], isEmpty: boolean) => void,
  onError?: (err: FirestoreErrorInfo) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTION_PERSONS);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const persons: Person[] = [];
      snapshot.forEach((d) => {
        persons.push(d.data() as Person);
      });
      onData(persons, snapshot.empty);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.GET, COLLECTION_PERSONS);
      console.error('Firestore Error: ', JSON.stringify(info));
      onError?.(info);
    }
  );
}

/**
 * Subscribe in real time to all categories in Firestore
 */
export function subscribeToCategories(
  onData: (categories: CategoryItem[], isEmpty: boolean) => void,
  onError?: (err: FirestoreErrorInfo) => void
): Unsubscribe {
  const colRef = collection(db, COLLECTION_CATEGORIES);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const categories: CategoryItem[] = [];
      snapshot.forEach((d) => {
        categories.push(d.data() as CategoryItem);
      });
      onData(categories, snapshot.empty);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.GET, COLLECTION_CATEGORIES);
      console.error('Firestore Error: ', JSON.stringify(info));
      onError?.(info);
    }
  );
}

/**
 * Subscribe in real time to monitoring years settings in Firestore
 */
export function subscribeToMonitoringYears(
  onData: (settings: { customYears: string[]; removedYears: string[] } | null) => void,
  onError?: (err: FirestoreErrorInfo) => void
): Unsubscribe {
  const docRef = doc(db, COLLECTION_PORTAL_SETTINGS, DOC_MONITORING_YEARS);
  return onSnapshot(
    docRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const data = snapshot.data();
      onData({
        customYears: Array.isArray(data.customYears) ? data.customYears : [],
        removedYears: Array.isArray(data.removedYears) ? data.removedYears : [],
      });
    },
    (error) => {
      const info = buildFirestoreErrorInfo(
        error,
        OperationType.GET,
        `${COLLECTION_PORTAL_SETTINGS}/${DOC_MONITORING_YEARS}`
      );
      console.error('Firestore Error: ', JSON.stringify(info));
      onError?.(info);
    }
  );
}

/**
 * Save custom & removed monitoring years to Firestore
 */
export async function saveMonitoringYearsToFirestore(
  customYears: string[],
  removedYears: string[]
): Promise<void> {
  const path = `${COLLECTION_PORTAL_SETTINGS}/${DOC_MONITORING_YEARS}`;
  try {
    const docRef = doc(db, COLLECTION_PORTAL_SETTINGS, DOC_MONITORING_YEARS);
    await setDoc(docRef, {
      id: DOC_MONITORING_YEARS,
      customYears,
      removedYears,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Fetch all training records from Firestore
 */
export async function fetchTrainingRecordsFromFirestore(): Promise<TrainingRecord[] | null> {
  try {
    const colRef = collection(db, COLLECTION_RECORDS);
    const snapshot = await getDocs(colRef);
    if (snapshot.empty) {
      return null;
    }
    const records: TrainingRecord[] = [];
    snapshot.forEach((d) => {
      records.push(d.data() as TrainingRecord);
    });
    return records;
  } catch (err) {
    console.warn('Could not fetch records from Firestore, using local cache:', err);
    return null;
  }
}

/**
 * Save or update a single training record in Firestore
 */
export async function saveRecordToFirestore(record: TrainingRecord): Promise<void> {
  const docId = sanitizeDocId(record.id);
  const path = `${COLLECTION_RECORDS}/${docId}`;
  try {
    const docRef = doc(db, COLLECTION_RECORDS, docId);
    const payload = stripUndefined({
      ...record,
      id: docId,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(docRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Commit an array of batch operations in chunks of 400
 */
async function commitBatchedOperations(
  operations: Array<{ type: 'set' | 'delete'; path: string; data?: Record<string, unknown> }>,
  collectionName: string
): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
    const chunk = operations.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((op) => {
      const ref = doc(db, op.path);
      if (op.type === 'delete') {
        batch.delete(ref);
      } else if (op.data) {
        batch.set(ref, op.data);
      }
    });
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, collectionName);
    }
  }
}

/**
 * Sync batch of records to Firestore (upsert/merge)
 */
export async function syncAllRecordsToFirestore(records: TrainingRecord[]): Promise<void> {
  if (!records || records.length === 0) return;
  const now = new Date().toISOString();
  const ops = records.map((r) => {
    const docId = sanitizeDocId(r.id);
    return {
      type: 'set' as const,
      path: `${COLLECTION_RECORDS}/${docId}`,
      data: stripUndefined({
        ...r,
        id: docId,
        updatedAt: now,
      }) as Record<string, unknown>,
    };
  });
  await commitBatchedOperations(ops, COLLECTION_RECORDS);
}

/**
 * Replace ALL records in Firestore with the given dataset (deletes stale docs + writes new ones)
 */
export async function replaceAllRecordsInFirestore(records: TrainingRecord[]): Promise<void> {
  const colRef = collection(db, COLLECTION_RECORDS);
  let existingIds: string[] = [];
  try {
    const snapshot = await getDocs(colRef);
    existingIds = snapshot.docs.map((d) => d.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, COLLECTION_RECORDS);
  }

  const nextIds = new Set(records.map((r) => sanitizeDocId(r.id)));
  const now = new Date().toISOString();

  const deleteOps = existingIds
    .filter((id) => !nextIds.has(id))
    .map((id) => ({
      type: 'delete' as const,
      path: `${COLLECTION_RECORDS}/${id}`,
    }));

  const setOps = records.map((r) => {
    const docId = sanitizeDocId(r.id);
    return {
      type: 'set' as const,
      path: `${COLLECTION_RECORDS}/${docId}`,
      data: stripUndefined({
        ...r,
        id: docId,
        updatedAt: now,
      }) as Record<string, unknown>,
    };
  });

  await commitBatchedOperations([...deleteOps, ...setOps], COLLECTION_RECORDS);
}

/**
 * Delete a training record from Firestore
 */
export async function deleteRecordFromFirestore(recordId: string): Promise<void> {
  const docId = sanitizeDocId(recordId);
  const path = `${COLLECTION_RECORDS}/${docId}`;
  try {
    const docRef = doc(db, COLLECTION_RECORDS, docId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * Fetch all persons from Firestore
 */
export async function fetchPersonsFromFirestore(): Promise<Person[] | null> {
  try {
    const colRef = collection(db, COLLECTION_PERSONS);
    const snapshot = await getDocs(colRef);
    if (snapshot.empty) {
      return null;
    }
    const persons: Person[] = [];
    snapshot.forEach((d) => {
      persons.push(d.data() as Person);
    });
    return persons;
  } catch (err) {
    console.warn('Could not fetch persons from Firestore:', err);
    return null;
  }
}

/**
 * Save or update a single Person in Firestore
 */
export async function savePersonToFirestore(person: Person): Promise<void> {
  const docId = sanitizeDocId(person.id);
  const path = `${COLLECTION_PERSONS}/${docId}`;
  try {
    const docRef = doc(db, COLLECTION_PERSONS, docId);
    await setDoc(
      docRef,
      stripUndefined({ ...person, id: docId, updatedAt: new Date().toISOString() })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Sync batch of persons to Firestore
 */
export async function syncAllPersonsToFirestore(persons: Person[]): Promise<void> {
  if (!persons || persons.length === 0) return;
  const now = new Date().toISOString();
  const ops = persons.map((p) => {
    const docId = sanitizeDocId(p.id);
    return {
      type: 'set' as const,
      path: `${COLLECTION_PERSONS}/${docId}`,
      data: stripUndefined({ ...p, id: docId, updatedAt: now }) as Record<string, unknown>,
    };
  });
  await commitBatchedOperations(ops, COLLECTION_PERSONS);
}

/**
 * Replace ALL persons in Firestore with the given dataset
 */
export async function replaceAllPersonsInFirestore(persons: Person[]): Promise<void> {
  const colRef = collection(db, COLLECTION_PERSONS);
  let existingIds: string[] = [];
  try {
    const snapshot = await getDocs(colRef);
    existingIds = snapshot.docs.map((d) => d.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, COLLECTION_PERSONS);
  }

  const nextIds = new Set(persons.map((p) => sanitizeDocId(p.id)));
  const now = new Date().toISOString();

  const deleteOps = existingIds
    .filter((id) => !nextIds.has(id))
    .map((id) => ({
      type: 'delete' as const,
      path: `${COLLECTION_PERSONS}/${id}`,
    }));

  const setOps = persons.map((p) => {
    const docId = sanitizeDocId(p.id);
    return {
      type: 'set' as const,
      path: `${COLLECTION_PERSONS}/${docId}`,
      data: stripUndefined({ ...p, id: docId, updatedAt: now }) as Record<string, unknown>,
    };
  });

  await commitBatchedOperations([...deleteOps, ...setOps], COLLECTION_PERSONS);
}

/**
 * Delete a Person from Firestore
 */
export async function deletePersonFromFirestore(personId: string): Promise<void> {
  const docId = sanitizeDocId(personId);
  const path = `${COLLECTION_PERSONS}/${docId}`;
  try {
    const docRef = doc(db, COLLECTION_PERSONS, docId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * Save user profile to Firestore
 */
export async function saveUserProfileToFirestore(user: AuthUser): Promise<void> {
  try {
    const userDocRef = doc(db, COLLECTION_USERS, sanitizeDocId(user.id));
    await setDoc(
      userDocRef,
      stripUndefined({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl || '',
        lastLogin: new Date().toISOString(),
      }),
      { merge: true }
    );
  } catch (err) {
    console.warn('Failed to save user profile to Firestore:', err);
  }
}

function mapFirebaseUserToAuthUser(user: FirebaseUser): AuthUser {
  const email = user.email || '';
  const roleInfo = getUserRoleInfo(email);

  return {
    id: user.uid,
    name: user.displayName || (roleInfo.isSuperAdmin ? 'HR Super Admin' : 'Authorized Viewer'),
    email,
    avatarUrl:
      user.photoURL ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || 'Official')}&background=${roleInfo.isSuperAdmin ? '0d281e' : '1e3a5f'}&color=${roleInfo.isSuperAdmin ? 'dfb76c' : 'ffffff'}`,
    role: roleInfo.roleTitle,
    isSuperAdmin: roleInfo.isSuperAdmin,
    authProvider: 'google',
    signedInAt: new Date().toISOString(),
  };
}

function createGoogleProvider(loginHint?: string): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  const params: Record<string, string> = {
    prompt: 'select_account',
  };
  if (loginHint && loginHint.trim()) {
    params.login_hint = loginHint.trim();
  }
  provider.setCustomParameters(params);
  return provider;
}

export interface GoogleAuthAttemptResult {
  status: 'success' | 'redirecting';
  user?: AuthUser;
}

export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function formatGoogleAuthError(error: unknown): {
  code: string;
  message: string;
  canOpenNewTab: boolean;
  isUnauthorizedDomain: boolean;
} {
  const errObj = error as { code?: string; message?: string } | null;
  const code = errObj?.code || '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const inIframe = isRunningInIframe();

  switch (code) {
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: inIframe
          ? 'The Google Sign-In window closed before completing authentication. If your browser blocks embedded popups, open the app in a new tab to sign in.'
          : 'Sign-in window was closed before completing Google authentication. Please try again.',
        canOpenNewTab: inIframe,
        isUnauthorizedDomain: false,
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'A Google Sign-In prompt is already active. Please complete or close it and try again.',
        canOpenNewTab: false,
        isUnauthorizedDomain: false,
      };
    case 'auth/popup-blocked':
      return {
        code,
        message: inIframe
          ? 'Your browser blocked the Google Sign-In popup inside this preview frame. Please allow popups for this site or open the app in a new tab.'
          : 'Your browser blocked the Google Sign-In popup. Please allow popups for this site and try again.',
        canOpenNewTab: inIframe,
        isUnauthorizedDomain: false,
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message: `This domain ("${hostname || 'current host'}") is not listed under Authorized Domains in Firebase Authentication. Add it in Firebase Console → Authentication → Settings → Authorized domains.`,
        canOpenNewTab: false,
        isUnauthorizedDomain: true,
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message: 'Google Sign-In is currently disabled in Firebase Authentication. Enable the Google provider in Firebase Console → Authentication → Sign-in method.',
        canOpenNewTab: false,
        isUnauthorizedDomain: false,
      };
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return {
        code,
        message: 'Your browser or preview frame restricts web storage/third-party cookies required by Google Sign-In. Open the app in a new tab or enable cookies for this site.',
        canOpenNewTab: inIframe,
        isUnauthorizedDomain: false,
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Network error while connecting to Google Authentication. Check your internet connection and try again.',
        canOpenNewTab: false,
        isUnauthorizedDomain: false,
      };
    default:
      return {
        code,
        message: errObj?.message
          ? `Google Sign-In failed (${code || 'error'}): ${errObj.message}`
          : 'Could not complete Google Sign-In. Please try again or open the app in a new tab.',
        canOpenNewTab: inIframe,
        isUnauthorizedDomain: false,
      };
  }
}

let activeGoogleSignInPromise: Promise<GoogleAuthAttemptResult> | null = null;

/**
 * Sign in using Firebase Google Popup Auth, with automatic redirect fallback in top-level windows
 */
export async function signInWithGoogleAuth(loginHint?: string): Promise<GoogleAuthAttemptResult> {
  if (activeGoogleSignInPromise) {
    return activeGoogleSignInPromise;
  }

  activeGoogleSignInPromise = (async (): Promise<GoogleAuthAttemptResult> => {
    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      const provider = createGoogleProvider(loginHint);
      const result = await signInWithPopup(auth, provider);
      const authUser = mapFirebaseUserToAuthUser(result.user);
      saveUserProfileToFirestore(authUser).catch(() => {});
      return { status: 'success', user: authUser };
    } catch (err: any) {
      const code = err?.code || '';
      const shouldFallbackToRedirect =
        !isRunningInIframe() &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment' ||
          code === 'auth/web-storage-unsupported');

      if (shouldFallbackToRedirect) {
        const provider = createGoogleProvider(loginHint);
        await signInWithRedirect(auth, provider);
        return { status: 'redirecting' };
      }

      throw err;
    }
  })();

  try {
    return await activeGoogleSignInPromise;
  } finally {
    activeGoogleSignInPromise = null;
  }
}

/**
 * Legacy helper wrapper returning AuthUser directly via popup
 */
export async function signInWithGooglePopup(loginHint?: string): Promise<AuthUser> {
  const res = await signInWithGoogleAuth(loginHint);
  if (!res.user) {
    throw new Error('Redirecting to Google Sign-In...');
  }
  return res.user;
}

/**
 * Complete pending redirect login if the user returned from signInWithRedirect
 */
export async function checkGoogleRedirectResult(): Promise<AuthUser | null> {
  try {
    const result = await getRedirectResult(auth);
    if (!result || !result.user) return null;
    const authUser = mapFirebaseUserToAuthUser(result.user);
    saveUserProfileToFirestore(authUser).catch(() => {});
    return authUser;
  } catch (err) {
    console.warn('Google redirect sign-in check failed:', err);
    throw err;
  }
}

/**
 * Fetch all categories from Firestore
 */
export async function fetchCategoriesFromFirestore(): Promise<CategoryItem[] | null> {
  try {
    const colRef = collection(db, COLLECTION_CATEGORIES);
    const snapshot = await getDocs(colRef);
    if (snapshot.empty) {
      return null;
    }
    const categories: CategoryItem[] = [];
    snapshot.forEach((docItem) => {
      categories.push(docItem.data() as CategoryItem);
    });
    return categories;
  } catch (error) {
    console.warn('Failed to fetch categories from Firestore:', error);
    return null;
  }
}

/**
 * Save or update a category in Firestore
 */
export async function saveCategoryToFirestore(category: CategoryItem): Promise<void> {
  const docId = sanitizeDocId(category.id);
  const path = `${COLLECTION_CATEGORIES}/${docId}`;
  try {
    const docRef = doc(db, COLLECTION_CATEGORIES, docId);
    await setDoc(docRef, stripUndefined({ ...category, id: docId }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Batch sync categories to Firestore
 */
export async function syncAllCategoriesToFirestore(categories: CategoryItem[]): Promise<void> {
  if (!categories || categories.length === 0) return;
  const ops = categories.map((cat) => {
    const docId = sanitizeDocId(cat.id);
    return {
      type: 'set' as const,
      path: `${COLLECTION_CATEGORIES}/${docId}`,
      data: stripUndefined({ ...cat, id: docId }) as Record<string, unknown>,
    };
  });
  await commitBatchedOperations(ops, COLLECTION_CATEGORIES);
}

/**
 * Delete a category from Firestore
 */
export async function deleteCategoryFromFirestore(categoryId: string): Promise<void> {
  const docId = sanitizeDocId(categoryId);
  const path = `${COLLECTION_CATEGORIES}/${docId}`;
  try {
    const docRef = doc(db, COLLECTION_CATEGORIES, docId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Sign out from Firebase Auth
 */
export async function signOutFromFirebase(): Promise<void> {
  await signOut(auth);
}

/**
 * Listen to Firebase Auth state
 */
export function onAuthStateChange(callback: (user: AuthUser | null) => void): () => void {
  return onAuthStateChanged(auth, (firebaseUser: FirebaseUser | null) => {
    if (firebaseUser) {
      callback(mapFirebaseUserToAuthUser(firebaseUser));
    } else {
      callback(null);
    }
  });
}

/**
 * Fetch visitor session logs from Firestore
 */
export async function fetchVisitorLogsFromFirestore(): Promise<VisitorLog[] | null> {
  try {
    const colRef = collection(db, COLLECTION_VISITOR_LOGS);
    const snapshot = await getDocs(colRef);
    if (snapshot.empty) return null;
    const logs: VisitorLog[] = [];
    snapshot.forEach((d) => {
      logs.push(d.data() as VisitorLog);
    });
    return logs.sort((a, b) => new Date(b.visitedAt).getTime() - new Date(a.visitedAt).getTime());
  } catch (err) {
    console.warn('Could not fetch visitor logs from Firestore:', err);
    return null;
  }
}

/**
 * Save a visitor session log to Firestore
 */
export async function saveVisitorLogToFirestore(log: VisitorLog): Promise<void> {
  try {
    const docRef = doc(db, COLLECTION_VISITOR_LOGS, sanitizeDocId(log.id));
    await setDoc(docRef, stripUndefined(log), { merge: true });
  } catch (err) {
    console.warn(`Failed to sync visitor log ${log.id} to Firestore:`, err);
  }
}

/**
 * Fetch activity logs from Firestore
 */
export async function fetchActivityLogsFromFirestore(): Promise<ActivityLog[] | null> {
  try {
    const colRef = collection(db, COLLECTION_ACTIVITY_LOGS);
    const snapshot = await getDocs(colRef);
    if (snapshot.empty) return null;
    const activities: ActivityLog[] = [];
    snapshot.forEach((d) => {
      activities.push(d.data() as ActivityLog);
    });
    return activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (err) {
    console.warn('Could not fetch activity logs from Firestore:', err);
    return null;
  }
}

/**
 * Save an activity log to Firestore
 */
export async function saveActivityLogToFirestore(activity: ActivityLog): Promise<void> {
  try {
    const docRef = doc(db, COLLECTION_ACTIVITY_LOGS, sanitizeDocId(activity.id));
    await setDoc(docRef, stripUndefined(activity), { merge: true });
  } catch (err) {
    console.warn(`Failed to sync activity log ${activity.id} to Firestore:`, err);
  }
}

/**
 * Delete an activity log from Firestore (Super Admin only)
 */
export async function deleteActivityLogFromFirestore(activityId: string): Promise<void> {
  try {
    const docRef = doc(db, COLLECTION_ACTIVITY_LOGS, sanitizeDocId(activityId));
    await deleteDoc(docRef);
  } catch (err) {
    console.warn(`Failed to delete activity log ${activityId} from Firestore:`, err);
  }
}
