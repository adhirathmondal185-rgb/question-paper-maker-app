import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  auth,
  googleProvider,
  trackAnalyticsEvent,
  getRuntimePlatform,
  reportClientCrash,
} from '../services/firebase';
import {
  ensureUserDocuments,
  fetchGlobalAppConfig,
  syncPaperToCloud,
  syncQuestionToCloud,
  syncSchoolProfileToCloud,
  type AppGlobalConfig,
} from '../services/firebaseSyncService';
import {
  getAppLanguage,
  getQuestions,
  getSavedPapers,
  getSchoolProfile,
} from '../services/storageService';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isCloudAdmin: boolean;
  syncStatus: SyncStatus;
  authError: string | null;
  globalConfig: AppGlobalConfig | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  syncLocalDataToCloud: () => Promise<{ papersCount: number; questionsCount: number }>;
  refreshGlobalConfig: () => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [authError, setAuthError] = useState<string | null>(null);
  const [globalConfig, setGlobalConfig] = useState<AppGlobalConfig | null>(null);

  const refreshGlobalConfig = useCallback(async () => {
    if (!auth.currentUser) return;
    const cfg = await fetchGlobalAppConfig();
    if (cfg) setGlobalConfig(cfg);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser && firebaseUser.emailVerified) {
        setSyncStatus('syncing');
        try {
          const { isAdmin } = await ensureUserDocuments(
            firebaseUser,
            getAppLanguage(),
            getSchoolProfile()
          );
          setIsCloudAdmin(isAdmin);
          const cfg = await fetchGlobalAppConfig();
          if (cfg) setGlobalConfig(cfg);
          setSyncStatus('synced');
        } catch (err) {
          console.error('Firebase user bootstrap error:', err);
          setSyncStatus('error');
        }
      } else {
        setIsCloudAdmin(false);
        setSyncStatus('idle');
      }
      setAuthReady(true);
    });

    // Global runtime crash listener feeding diagnostics
    const onWindowError = (event: ErrorEvent) => {
      reportClientCrash(event.message || 'Unhandled error', event.error?.stack, window.location.pathname);
    };
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const msg = event.reason instanceof Error ? event.reason.message : String(event.reason);
      const stack = event.reason instanceof Error ? event.reason.stack : undefined;
      reportClientCrash(msg, stack, window.location.pathname);
    };

    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    return () => {
      unsub();
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      trackAnalyticsEvent('login', {
        method: 'google',
        platform: getRuntimePlatform(),
      });
      if (result.user) {
        setSyncStatus('syncing');
      }
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      setAuthError(err?.message || 'Sign-in failed. Please try again.');
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      setIsCloudAdmin(false);
      setSyncStatus('idle');
    } catch (err: any) {
      setAuthError(err?.message || 'Sign-out failed.');
    }
  }, []);

  const syncLocalDataToCloud = useCallback(async () => {
    const activeUser = auth.currentUser;
    if (!activeUser || !activeUser.emailVerified) {
      return { papersCount: 0, questionsCount: 0 };
    }
    setSyncStatus('syncing');
    try {
      const localProfile = getSchoolProfile();
      await syncSchoolProfileToCloud(activeUser.uid, activeUser.email || '', localProfile);

      const localPapers = getSavedPapers().slice(0, 25);
      for (const paper of localPapers) {
        await syncPaperToCloud(activeUser.uid, paper);
      }

      // Sync custom/user questions (cap at 50 per manual sync for Firestore quota safety)
      const localQuestions = getQuestions().slice(0, 50);
      for (const q of localQuestions) {
        await syncQuestionToCloud(activeUser.uid, q);
      }

      setSyncStatus('synced');
      return { papersCount: localPapers.length, questionsCount: localQuestions.length };
    } catch (err) {
      console.error('Manual cloud sync error:', err);
      setSyncStatus('error');
      throw err;
    }
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isCloudAdmin,
        syncStatus,
        authError,
        globalConfig,
        signInWithGoogle,
        signOutUser,
        syncLocalDataToCloud,
        refreshGlobalConfig,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used within FirebaseProvider');
  }
  return ctx;
}
