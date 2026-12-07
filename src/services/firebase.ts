import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics, isSupported as isAnalyticsSupported, logEvent, type Analytics } from 'firebase/analytics';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { Capacitor } from '@capacitor/core';
import firebaseConfig from '../../firebase-applet-config.json';

export const APP_VERSION = '2.0.0';
export const BOOTSTRAPPED_ADMIN_EMAIL = 'im6291436@gmail.com';

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// CRITICAL: Connect to the exact provisioned Firestore database ID
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Optional Firebase App Check (activates automatically when a reCAPTCHA v3 site key is configured)
if (typeof window !== 'undefined') {
  const siteKey =
    (import.meta.env?.VITE_FIREBASE_RECAPTCHA_SITE_KEY as string | undefined) ||
    firebaseConfig.recaptchaSiteKey ||
    '';
  if (siteKey && siteKey.trim().length > 10) {
    try {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(siteKey.trim()),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (err) {
      console.warn('Firebase App Check init skipped:', err);
    }
  }
}

// Optional Firebase Analytics (gracefully guarded for Android WebView & SSR)
let analyticsInstance: Analytics | null = null;
if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
  isAnalyticsSupported()
    .then((supported) => {
      if (supported) {
        analyticsInstance = getAnalytics(app);
      }
    })
    .catch(() => {});
}

export function trackAnalyticsEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): void {
  try {
    if (analyticsInstance) {
      logEvent(analyticsInstance, eventName, params);
    }
  } catch {
    // Analytics must never interrupt user actions
  }
}

// Mandatory startup connection verification against Firestore server
async function testConnection(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isBootstrappedAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase());
}

export function getRuntimePlatform(): 'web' | 'android' {
  return Capacitor.getPlatform() === 'android' ? 'android' : 'web';
}

// Sanitize IDs to satisfy Firestore rule regex: ^[a-zA-Z0-9_\-]+$ (1..128 chars)
export function sanitizeFirestoreId(rawId: string, prefix = 'doc'): string {
  const cleaned = String(rawId || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);
  if (!cleaned) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }
  return cleaned;
}

// Client crash & runtime error logger (mirrors Crashlytics diagnostics in Firestore for signed-in verified users)
export async function reportClientCrash(
  message: string,
  stack?: string,
  screen = 'app'
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const logId = sanitizeFirestoreId(`err_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, 'err');
  const path = `crashLogs/${logId}`;
  try {
    await setDoc(doc(db, 'crashLogs', logId), {
      userId: user.uid,
      platform: getRuntimePlatform(),
      appVersion: APP_VERSION.slice(0, 40),
      message: String(message || 'Unknown error').slice(0, 1000),
      ...(stack ? { stack: String(stack).slice(0, 4000) } : {}),
      screen: String(screen || 'app').slice(0, 100),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    // Do not cause infinite error loops during crash reporting
    console.warn('Crash log write skipped:', path, err);
  }
}
