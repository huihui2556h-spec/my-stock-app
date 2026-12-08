import { WatchlistItem } from '../types';
import { getStockMetadata } from './stockService';
import { auth, saveCloudWatchlistItem, deleteCloudWatchlistItem } from './firebase';

const WATCHLIST_STORAGE_KEY = 'taiwan_stock_user_watchlist_v2';
export const WATCHLIST_EVENT_NAME = 'taiwan_stock_watchlist_updated';

// Empty default watchlist per user requirement (請不要幫我預設自選股)
export const DEFAULT_WATCHLIST: WatchlistItem[] = [];

/**
 * Clean stock code: uppercase, strip whitespace and .TW/.TWO suffix
 */
export function sanitizeStockId(stockId: string): string {
  return stockId.trim().toUpperCase().replace(/\.(TW|TWO)$/, '');
}

/**
 * Get current user watchlist from localStorage (defaults to empty list)
 */
export function getWatchlist(): WatchlistItem[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch (err) {
    console.error('Failed to parse watchlist from localStorage:', err);
    return [];
  }
}

/**
 * Save user watchlist to localStorage and notify all listeners
 */
export function saveWatchlist(items: WatchlistItem[]): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(WATCHLIST_EVENT_NAME, { detail: items }));
  } catch (err) {
    console.error('Failed to save watchlist to localStorage:', err);
  }
}

/**
 * Check if a stock is in the user's watchlist
 */
export function isStockInWatchlist(stockId: string): boolean {
  const cleanId = sanitizeStockId(stockId);
  const list = getWatchlist();
  return list.some(item => sanitizeStockId(item.stockId) === cleanId);
}

/**
 * Add a stock to the watchlist (syncs with Firestore if signed in)
 */
export function addToWatchlist(stockId: string, customName?: string, customSector?: string): WatchlistItem[] {
  const cleanId = sanitizeStockId(stockId);
  if (!cleanId) return getWatchlist();

  const current = getWatchlist();
  if (current.some(item => sanitizeStockId(item.stockId) === cleanId)) {
    return current;
  }

  const meta = getStockMetadata(cleanId);
  const newItem: WatchlistItem = {
    stockId: cleanId,
    name: customName || meta.name.replace(' 走勢圖', ''),
    symbol: meta.symbol,
    sector: customSector || meta.sector,
    addedAt: new Date().toISOString().split('T')[0]
  };

  const updated = [newItem, ...current];
  saveWatchlist(updated);

  // Sync to Firestore if authenticated
  if (auth.currentUser) {
    saveCloudWatchlistItem(auth.currentUser.uid, newItem).catch(err => {
      console.warn('Could not sync added item to Firestore:', err);
    });
  }

  return updated;
}

/**
 * Remove a stock from the watchlist (syncs with Firestore if signed in)
 */
export function removeFromWatchlist(stockId: string): WatchlistItem[] {
  const cleanId = sanitizeStockId(stockId);
  const current = getWatchlist();
  const updated = current.filter(item => sanitizeStockId(item.stockId) !== cleanId);
  saveWatchlist(updated);

  // Sync deletion to Firestore if authenticated
  if (auth.currentUser) {
    deleteCloudWatchlistItem(auth.currentUser.uid, cleanId).catch(err => {
      console.warn('Could not sync removal to Firestore:', err);
    });
  }

  return updated;
}

/**
 * Toggle stock in/out of watchlist
 */
export function toggleWatchlist(stockId: string, customName?: string, customSector?: string): { inWatchlist: boolean; list: WatchlistItem[] } {
  const cleanId = sanitizeStockId(stockId);
  const inList = isStockInWatchlist(cleanId);

  if (inList) {
    const list = removeFromWatchlist(cleanId);
    return { inWatchlist: false, list };
  } else {
    const list = addToWatchlist(cleanId, customName, customSector);
    return { inWatchlist: true, list };
  }
}

/**
 * Update holding information (cost price, shares, target price) for a watchlist stock
 */
export function updateWatchlistItemHolding(stockId: string, holding: {
  costPrice?: number;
  shares?: number;
  targetPrice?: number;
  notes?: string;
}): WatchlistItem[] {
  const cleanId = sanitizeStockId(stockId);
  const current = getWatchlist();
  let modifiedItem: WatchlistItem | null = null;

  const updated = current.map(item => {
    if (sanitizeStockId(item.stockId) === cleanId) {
      const u: WatchlistItem = {
        ...item,
        costPrice: holding.costPrice !== undefined ? holding.costPrice : item.costPrice,
        shares: holding.shares !== undefined ? holding.shares : item.shares,
        targetPrice: holding.targetPrice !== undefined ? holding.targetPrice : item.targetPrice,
        notes: holding.notes !== undefined ? holding.notes : item.notes
      };
      modifiedItem = u;
      return u;
    }
    return item;
  });

  saveWatchlist(updated);

  // Sync updated item to Firestore if authenticated
  if (auth.currentUser && modifiedItem) {
    saveCloudWatchlistItem(auth.currentUser.uid, modifiedItem).catch(err => {
      console.warn('Could not sync holding update to Firestore:', err);
    });
  }

  return updated;
}

/**
 * Subscribe to watchlist updates across the app
 */
export function subscribeWatchlist(callback: (list: WatchlistItem[]) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleCustomEvent = (event: Event) => {
    const ce = event as CustomEvent<WatchlistItem[]>;
    if (ce.detail) {
      callback(ce.detail);
    } else {
      callback(getWatchlist());
    }
  };

  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key === WATCHLIST_STORAGE_KEY) {
      callback(getWatchlist());
    }
  };

  window.addEventListener(WATCHLIST_EVENT_NAME, handleCustomEvent);
  window.addEventListener('storage', handleStorageEvent);

  return () => {
    window.removeEventListener(WATCHLIST_EVENT_NAME, handleCustomEvent);
    window.removeEventListener('storage', handleStorageEvent);
  };
}
