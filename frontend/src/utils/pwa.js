// PWA registration utility
export function register() {
  if ('serviceWorker' in navigator && window.workbox !== undefined) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .catch((err) => console.error('Service worker registration failed:', err));
    });
  }
}

