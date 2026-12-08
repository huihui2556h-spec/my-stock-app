import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  auth,
  loginWithGoogle,
  logoutUser,
  subscribeAuth,
  subscribeCloudWatchlist,
  syncLocalWatchlistToCloud,
  getCloudWatchlist
} from '../services/firebase';
import { WatchlistItem } from '../types';
import { getWatchlist, saveWatchlist } from '../services/watchlistService';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  login: async () => {},
  logout: async () => {}
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cloudUnsub: (() => void) | null = null;

    const authUnsub = subscribeAuth(async currentUser => {
      setUser(currentUser);
      setIsLoading(false);

      if (currentUser) {
        // User logged in:
        try {
          const localItems = getWatchlist();
          const cloudItems = await getCloudWatchlist(currentUser.uid);

          // If user had local items not in cloud, sync them up
          if (localItems.length > 0 && cloudItems.length === 0) {
            await syncLocalWatchlistToCloud(currentUser.uid, localItems);
          }

          // Subscribe to real-time updates from user's personal Firestore watchlist
          if (cloudUnsub) cloudUnsub();
          cloudUnsub = subscribeCloudWatchlist(currentUser.uid, items => {
            saveWatchlist(items);
          });
        } catch (err) {
          console.error('Failed to sync cloud watchlist on login:', err);
        }
      } else {
        // User logged out:
        if (cloudUnsub) {
          cloudUnsub();
          cloudUnsub = null;
        }
      }
    });

    return () => {
      authUnsub();
      if (cloudUnsub) cloudUnsub();
    };
  }, []);

  const login = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      throw err;
    }
  };

  const logout = async () => {
    try {
      await logoutUser();
      // Reset local watchlist to empty on logout to maintain privacy between accounts
      saveWatchlist([]);
    } catch (err) {
      console.error('Logout failed:', err);
      throw err;
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
