import { toast } from 'sonner';
import { API_BASE } from '../api/http';

const VERSION_CHECK_MS = 15 * 60_000;

/** True when the server has a newer build than the one this page is running. */
const newerBuildLive = async (): Promise<boolean> => {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return false;
    const { build } = (await res.json()) as { build?: string };
    return !!build && build !== __APP_BUILD__;
  } catch {
    return false;
  }
};

/**
 * A deploy that leaves sw.js unchanged never fires `updatefound`, so an app kept open (or resumed from the
 * background on a phone) would run the old screens for days. This asks the server which build is live
 * whenever the app comes back to the front, and offers a refresh when it differs.
 */
const watchForNewBuild = () => {
  let offered = false;
  const check = async () => {
    if (offered || document.visibilityState !== 'visible') return;
    if (!(await newerBuildLive())) return;
    offered = true;
    toast('A new version of KaryaOS is ready', {
      id: 'app-update',
      duration: Infinity,
      action: { label: 'Refresh', onClick: () => window.location.reload() },
    });
  };
  document.addEventListener('visibilitychange', () => void check());
  window.setInterval(() => void check(), VERSION_CHECK_MS);
  void check();
};

export const registerServiceWorker = () => {
  if (import.meta.env.PROD) window.addEventListener('load', watchForNewBuild);

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        void navigator.serviceWorker.ready.then((ready) => ready.active?.postMessage({ type: 'API_URL', url: API_BASE }));
        navigator.serviceWorker.addEventListener('message', (event) => {
          const data = event.data as { type?: string; url?: string } | undefined;
          if (data?.type === 'OPEN_URL' && data.url) window.location.assign(data.url);
        });
        const offerRefresh = (worker: ServiceWorker) => {
          toast('A new version of KaryaOS is ready', {
            id: 'app-update',
            duration: Infinity,
            action: { label: 'Refresh', onClick: () => worker.postMessage('SKIP_WAITING') },
          });
        };

        if (registration.waiting && navigator.serviceWorker.controller) offerRefresh(registration.waiting);

        registration.addEventListener('updatefound', () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) offerRefresh(worker);
          });
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void registration.update().catch(() => undefined);
        });
      })
      .catch(() => undefined);

    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    });
  });
};
