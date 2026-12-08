import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocFromServer,
  serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { WatchlistItem } from '../types';

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firestore with specific database ID (CRITICAL for multi-database instances)
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Initialize Firebase Authentication
export const auth = getAuth(app);

// Test connection on boot as mandated by Firebase integration guidelines
export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase connection check: client is offline');
    }
  }
}

// Immediately trigger connection test
testFirestoreConnection();

// Standardized Operation Types & Error Handler conforming to guidelines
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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// ============================================================================
// Authentication Helpers
// ============================================================================
const googleProvider = new GoogleAuthProvider();

export async function loginWithGoogle(): Promise<User> {
  try {
    const res = await signInWithPopup(auth, googleProvider);
    // Ensure user profile document exists
    if (res.user) {
      const userRef = doc(db, 'users', res.user.uid);
      await setDoc(
        userRef,
        {
          userId: res.user.uid,
          email: res.user.email || '',
          displayName: res.user.displayName || '用戶',
          photoURL: res.user.photoURL || '',
          updatedAt: new Date().toISOString()
        },
        { merge: true }
      );
    }
    return res.user;
  } catch (err) {
    console.error('Google Sign-in failed:', err);
    throw err;
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

// ============================================================================
// Cloud Watchlist Persistence (per user)
// ============================================================================
export async function getCloudWatchlist(userId: string): Promise<WatchlistItem[]> {
  const colPath = `users/${userId}/watchlist`;
  try {
    const snap = await getDocs(collection(db, 'users', userId, 'watchlist'));
    const items: WatchlistItem[] = [];
    snap.forEach(d => {
      const data = d.data() as WatchlistItem;
      items.push({
        stockId: data.stockId || d.id,
        name: data.name,
        symbol: data.symbol,
        sector: data.sector,
        addedAt: data.addedAt,
        costPrice: data.costPrice,
        shares: data.shares,
        targetPrice: data.targetPrice,
        notes: data.notes
      });
    });
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function saveCloudWatchlistItem(userId: string, item: WatchlistItem): Promise<void> {
  const docPath = `users/${userId}/watchlist/${item.stockId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'watchlist', item.stockId), {
      stockId: item.stockId,
      name: item.name,
      symbol: item.symbol,
      sector: item.sector || '台股標的',
      costPrice: item.costPrice || null,
      shares: item.shares || null,
      targetPrice: item.targetPrice || null,
      notes: item.notes || null,
      userId,
      addedAt: item.addedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

export async function deleteCloudWatchlistItem(userId: string, stockId: string): Promise<void> {
  const docPath = `users/${userId}/watchlist/${stockId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'watchlist', stockId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

export function subscribeCloudWatchlist(
  userId: string,
  onUpdate: (items: WatchlistItem[]) => void
): () => void {
  const colPath = `users/${userId}/watchlist`;
  return onSnapshot(
    collection(db, 'users', userId, 'watchlist'),
    snapshot => {
      const items: WatchlistItem[] = [];
      snapshot.forEach(d => {
        const data = d.data() as WatchlistItem;
        items.push({
          stockId: data.stockId || d.id,
          name: data.name,
          symbol: data.symbol,
          sector: data.sector,
          addedAt: data.addedAt,
          costPrice: data.costPrice ?? undefined,
          shares: data.shares ?? undefined,
          targetPrice: data.targetPrice ?? undefined,
          notes: data.notes ?? undefined
        });
      });
      onUpdate(items);
    },
    error => {
      handleFirestoreError(error, OperationType.GET, colPath);
    }
  );
}

// Sync local items into cloud upon user login
export async function syncLocalWatchlistToCloud(userId: string, localItems: WatchlistItem[]): Promise<void> {
  if (!localItems || localItems.length === 0) return;
  for (const item of localItems) {
    await saveCloudWatchlistItem(userId, item);
  }
}
