import { useEffect, useState } from 'react';

const INSTALLED_STORAGE_KEY = 'efootball_app_installed';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface NavigatorWithRelatedApps extends Navigator {
  standalone?: boolean;
  getInstalledRelatedApps?: () => Promise<Array<{ platform?: string; url?: string; id?: string }>>;
}

function detectStandaloneOrApk(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as NavigatorWithRelatedApps;
  const isStandaloneDisplay =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches;
  const isAppleStandalone = nav.standalone === true;
  const isAndroidTwaApk = document.referrer.startsWith('android-app://');
  let persistedInstalled = false;
  try {
    persistedInstalled = localStorage.getItem(INSTALLED_STORAGE_KEY) === '1';
  } catch {
    persistedInstalled = false;
  }
  return isStandaloneDisplay || isAppleStandalone || isAndroidTwaApk || persistedInstalled;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandaloneOrApk());

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  const isAndroid = /Android/i.test(ua);

  useEffect(() => {
    const markPersistedInstalled = () => {
      try {
        localStorage.setItem(INSTALLED_STORAGE_KEY, '1');
      } catch {
        // ignore storage errors
      }
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    if (detectStandaloneOrApk()) {
      setIsInstalled(true);
      return;
    }

    // Check installed related apps on Android Chrome when available
    const nav = window.navigator as NavigatorWithRelatedApps;
    if (typeof nav.getInstalledRelatedApps === 'function') {
      nav
        .getInstalledRelatedApps()
        .then(apps => {
          if (Array.isArray(apps) && apps.length > 0) {
            markPersistedInstalled();
          }
        })
        .catch(() => {
          // ignore
        });
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      if (!detectStandaloneOrApk()) {
        setDeferredPrompt(e as BeforeInstallPromptEvent);
      }
    };

    const onAppInstalled = () => {
      markPersistedInstalled();
    };

    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        markPersistedInstalled();
      }
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    standaloneQuery.addEventListener('change', onDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      standaloneQuery.removeEventListener('change', onDisplayModeChange);
    };
  }, []);

  const install = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      try {
        localStorage.setItem(INSTALLED_STORAGE_KEY, '1');
      } catch {
        // ignore
      }
      setIsInstalled(true);
      return 'accepted';
    }
    return 'dismissed';
  };

  const markAsInstalled = () => {
    try {
      localStorage.setItem(INSTALLED_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    setIsInstalled(true);
    setDeferredPrompt(null);
  };

  return {
    isInstallable: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    isIOS,
    isAndroid,
    install,
    markAsInstalled,
  };
}
