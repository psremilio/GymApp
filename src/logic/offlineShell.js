import { Platform } from 'react-native';

// Registriert den Service Worker (public/sw.js) nur im Web-Produktions-Build.
// Automatisierte Browser (navigator.webdriver) bleiben ohne SW, damit Netzwerk-Mocks greifen;
// ?sw=force erzwingt die Registrierung fuer den Offline-Test.
export const shouldRegisterServiceWorker = ({ isDev, hasServiceWorker, protocol, hostname, webdriver, search = '' }) => {
  if (!hasServiceWorker || isDev) return false;
  const secure = protocol === 'https:' || hostname === 'localhost' || hostname === '127.0.0.1';
  if (!secure) return false;
  if (webdriver && !/[?&]sw=force\b/.test(search)) return false;
  return true;
};

export const registerOfflineShell = () => {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof navigator === 'undefined') return;
  const register = shouldRegisterServiceWorker({
    isDev: typeof __DEV__ !== 'undefined' && __DEV__,
    hasServiceWorker: 'serviceWorker' in navigator,
    protocol: window.location.protocol,
    hostname: window.location.hostname,
    webdriver: Boolean(navigator.webdriver),
    search: window.location.search,
  });
  if (!register) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ohne Service Worker laeuft die App normal weiter (nur ohne Offline-Start).
    });
  });
};
