import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Network } from '@capacitor/network';
import { Share } from '@capacitor/share';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { PushNotifications, type Token, type PushNotificationSchema } from '@capacitor/push-notifications';

export interface NativeShellCallbacks {
  onBackButton: () => boolean; // Return true if handled in-app, false to minimize/exit
  onNetworkChange: (connected: boolean) => void;
  onPushToken?: (token: string) => void;
  onPushNotification?: (notification: { title?: string; body?: string }) => void;
}

export function isAndroidNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function isNativeMobile(): boolean {
  return Capacitor.isNativePlatform();
}

/**
 * Initializes native Android shell capabilities:
 * - Oxford Navy StatusBar (#0F2942)
 * - Smooth SplashScreen dismissal
 * - Hardware Back Button interception (zero accidental exit/reload)
 * - Real-time Network Connectivity listener (Native + Web fallback)
 * - Firebase Cloud Messaging Push Notification registration (Android)
 */
export function initNativeAndroidShell(callbacks: NativeShellCallbacks): () => void {
  const cleanups: (() => void)[] = [];

  // 1. Web & Native Network monitoring
  const handleOnline = () => callbacks.onNetworkChange(true);
  const handleOffline = () => callbacks.onNetworkChange(false);
  if (typeof window !== 'undefined') {
    callbacks.onNetworkChange(navigator.onLine);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    cleanups.push(() => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    });
  }

  Network.getStatus()
    .then((status) => callbacks.onNetworkChange(status.connected))
    .catch(() => {});

  Network.addListener('networkStatusChange', (status) => {
    callbacks.onNetworkChange(status.connected);
  })
    .then((listener) => {
      cleanups.push(() => {
        listener.remove().catch(() => {});
      });
    })
    .catch(() => {});

  // 2. Native-only Android shell configuration
  if (isNativeMobile()) {
    // Style Android status bar to match Oxford Navy header
    StatusBar.setBackgroundColor({ color: '#0F2942' }).catch(() => {});
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});

    // Hide native splash screen cleanly once React renders
    setTimeout(() => {
      SplashScreen.hide({ fadeOutDuration: 300 }).catch(() => {});
    }, 250);

    // Hardware Back Button support
    CapApp.addListener('backButton', () => {
      const handled = callbacks.onBackButton();
      if (!handled) {
        CapApp.minimizeApp().catch(() => {
          CapApp.exitApp().catch(() => {});
        });
      }
    })
      .then((listener) => {
        cleanups.push(() => {
          listener.remove().catch(() => {});
        });
      })
      .catch(() => {});

    // Firebase Cloud Messaging (FCM) Push Notifications on Android
    // Only invoke native PushNotifications.register() when google-services.json is bundled
    // (calling PushNotifications.register() without google-services.json throws a fatal native
    // IllegalStateException: Default FirebaseApp is not initialized on Android).
    const enableNativeFcm = import.meta.env.VITE_ENABLE_NATIVE_FCM === 'true';
    if (enableNativeFcm) {
      PushNotifications.checkPermissions()
        .then(async (perm) => {
          let status = perm.receive;
          if (status === 'prompt') {
            const req = await PushNotifications.requestPermissions();
            status = req.receive;
          }
          if (status === 'granted') {
            await PushNotifications.register();
          }
        })
        .catch(() => {});

      PushNotifications.addListener('registration', (token: Token) => {
        if (token.value && callbacks.onPushToken) {
          callbacks.onPushToken(token.value);
        }
      })
        .then((listener) => {
          cleanups.push(() => {
            listener.remove().catch(() => {});
          });
        })
        .catch(() => {});

      PushNotifications.addListener('pushNotificationReceived', (notification: PushNotificationSchema) => {
        if (callbacks.onPushNotification) {
          callbacks.onPushNotification({
            title: notification.title,
            body: notification.body,
          });
        }
      })
        .then((listener) => {
          cleanups.push(() => {
            listener.remove().catch(() => {});
          });
        })
        .catch(() => {});
    }
  }

  return () => {
    cleanups.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  };
}

/**
 * Native Camera / Gallery capture via Capacitor Camera plugin (falls back to null on web so HTML file input runs).
 */
export async function capturePhotoNative(
  mode: 'camera' | 'gallery'
): Promise<{ dataUrl: string; mimeType: string } | null> {
  if (!isNativeMobile()) return null;
  try {
    const photo = await Camera.getPhoto({
      quality: 88,
      allowEditing: false,
      resultType: CameraResultType.Base64,
      source: mode === 'camera' ? CameraSource.Camera : CameraSource.Photos,
      correctOrientation: true,
    });
    if (!photo.base64String) return null;
    const fmt = photo.format || 'jpeg';
    const mimeType = `image/${fmt === 'jpg' ? 'jpeg' : fmt}`;
    return {
      dataUrl: `data:${mimeType};base64,${photo.base64String}`,
      mimeType,
    };
  } catch (err) {
    console.warn('Capacitor Camera cancelled or unavailable:', err);
    return null;
  }
}

/**
 * Native Android Share Sheet (falls back to Web Share API / clipboard on browser).
 */
export async function shareContentNative(payload: {
  title: string;
  text: string;
  url?: string;
}): Promise<boolean> {
  try {
    if (isNativeMobile()) {
      await Share.share({
        title: payload.title,
        text: payload.text,
        url: payload.url,
        dialogTitle: payload.title,
      });
      return true;
    }
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share(payload);
      return true;
    }
  } catch (err) {
    console.warn('Share cancelled or failed:', err);
  }
  return false;
}

/**
 * Saves a base64 PDF directly to Android Documents/Cache and invokes native Android Share/Print sheet.
 */
export async function saveAndSharePdfNative(
  filename: string,
  pdfBase64: string
): Promise<{ saved: boolean; uri?: string }> {
  if (!isNativeMobile()) {
    return { saved: false };
  }
  try {
    const safeName = (filename.endsWith('.pdf') ? filename : `${filename}.pdf`).replace(
      /[/\\?%*:|"<>]/g,
      '_'
    );
    const cleanBase64 = pdfBase64.replace(/^data:[^;]+;base64,/, '');

    const result = await Filesystem.writeFile({
      path: safeName,
      data: cleanBase64,
      directory: Directory.Cache,
    });

    await Share.share({
      title: safeName,
      text: 'Question Paper PDF',
      url: result.uri,
      dialogTitle: 'Share or Print Question Paper PDF',
    });

    return { saved: true, uri: result.uri };
  } catch (err) {
    console.error('Native PDF save/share failed:', err);
    return { saved: false };
  }
}
