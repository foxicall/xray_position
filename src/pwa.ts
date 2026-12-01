export interface PwaState {
  ready: boolean;
  canInstall: boolean;
  installed: boolean;
  online: boolean;
}

export interface PackProgress {
  cached: number;
  total: number;
}

type PromptResult = { outcome: 'accepted' | 'dismissed' };

interface InstallPrompt extends Event {
  prompt(): Promise<PromptResult | void>;
  userChoice?: Promise<PromptResult>;
}

const listeners = new Set<(state: PwaState) => void>();
let eventsBound = false;
let registrationTask: Promise<ServiceWorkerRegistration | null> | undefined;
let ready = false;
let installPrompt: InstallPrompt | undefined;
let installedDuringSession = false;

export function pwaState(): PwaState {
  const standalone = window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return {
    ready,
    canInstall: Boolean(installPrompt) && !installedDuringSession && !standalone,
    installed: standalone || installedDuringSession,
    online: navigator.onLine,
  };
}

function notify() {
  const state = pwaState();
  listeners.forEach((listener) => listener(state));
}

export function onPwaStateChange(listener: (state: PwaState) => void): () => void {
  listeners.add(listener);
  listener(pwaState());
  return () => { listeners.delete(listener); };
}

function bindEvents() {
  if (eventsBound) return;
  eventsBound = true;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event as InstallPrompt;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    installedDuringSession = true;
    installPrompt = undefined;
    notify();
  });
  window.addEventListener('online', notify);
  window.addEventListener('offline', notify);
  window.matchMedia('(display-mode: standalone)').addEventListener?.('change', notify);
}

function trackActivation(registration: ServiceWorkerRegistration) {
  const update = () => {
    const active = registration.active?.state === 'activated';
    if (active === ready) return;
    ready = active;
    notify();
  };
  const watchWorkers = () => {
    registration.installing?.addEventListener('statechange', update);
    registration.active?.addEventListener('statechange', update);
    update();
  };
  registration.addEventListener('updatefound', watchWorkers);
  watchWorkers();
}

export function registerPwa(): Promise<ServiceWorkerRegistration | null> {
  bindEvents();
  if (registrationTask) return registrationTask;
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return Promise.resolve(null);

  const base = new URL(import.meta.env.BASE_URL, document.baseURI);
  registrationTask = navigator.serviceWorker.register(new URL('sw.js', base), { updateViaCache: 'none' })
    .then((registration) => {
      trackActivation(registration);
      return registration;
    }).catch(() => {
      registrationTask = undefined;
      return null;
    });

  return registrationTask;
}

export async function installApp(): Promise<boolean> {
  const prompt = installPrompt;
  if (!prompt) return false;

  installPrompt = undefined;
  try {
    const result = (await prompt.prompt()) || (await prompt.userChoice);
    installedDuringSession ||= result?.outcome === 'accepted';
    return installedDuringSession;
  } catch {
    return false;
  } finally {
    notify();
  }
}

type PackCommand = 'pack-status' | 'pack-save';
type WorkerReply = ({ type: 'progress' | 'done' } & PackProgress) | { type: 'error'; message: string };

async function offlinePack(command: PackCommand, urls: string[], onProgress?: (value: PackProgress) => void): Promise<PackProgress> {
  let assets: string[];
  try {
    assets = [...new Set(urls.map((url) => new URL(url, document.baseURI).href))];
  } catch {
    throw new Error('離線素材清單有誤。');
  }
  if (assets.length === 0) return { cached: 0, total: 0 };
  const registration = await registerPwa();
  const worker = registration?.active;
  if (!worker) throw new Error('離線功能正在初始化，請稍後重試。');

  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timeoutMessage = '連線逾時，請確認網路後重試。';
    const timeoutMs = 30_000;
    let timeout = window.setTimeout(() => finish(new Error(timeoutMessage)), timeoutMs);

    function finish(error: Error | null, progress?: PackProgress) {
      window.clearTimeout(timeout);
      channel.port1.close();
      if (progress) resolve(progress);
      else reject(error);
    }

    channel.port1.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
      if (data.type === 'error') {
        finish(new Error(data.message));
        return;
      }
      const progress = { cached: data.cached, total: data.total };
      if (data.type === 'done') {
        finish(null, progress);
        return;
      }
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => finish(new Error(timeoutMessage)), timeoutMs);
      onProgress?.(progress);
    };

    try {
      worker.postMessage({ type: command, urls: assets }, [channel.port2]);
    } catch {
      channel.port2.close();
      finish(new Error('離線功能暫時無法連線。'));
    }
  });
}

export function offlinePackStatus(urls: string[]): Promise<PackProgress> {
  return offlinePack('pack-status', urls);
}

export function saveOfflinePack(urls: string[], onProgress?: (value: PackProgress) => void): Promise<PackProgress> {
  return offlinePack('pack-save', urls, onProgress);
}
